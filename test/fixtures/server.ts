// The stream server as a Vite plugin, for the browser tests and the demo.
// It serves the committed streams under `/streams/`, a live playlist over the
// same segments under `/live/`, and a ClearKey license server under
// `/license/`. The tests and the media share one origin, so nothing needs CORS.
// A stream URL with `id=` is counted, and `/streams/calls?id=` answers the count. Of a
// live stream, the multivariant playlist is counted: the media playlists reload by design.
// The count includes a request the browser makes itself, which a page cannot see.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const STREAMS = fileURLToPath(new URL('./streams', import.meta.url));

const MIME: Record<string, string> = {
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.mpd': 'application/dash+xml',
  '.vtt': 'text/vtt',
  '.m4s': 'video/iso.segment',
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
};

// The live playlist: seconds per segment, segments in the window, segments in
// the stream, and the distance of the live edge from the end. The hold-back
// puts the edge inside a segment: WebKit on Linux can stall on a start at a
// segment boundary.
const LIVE = { duration: 2, window: 6, total: 24, holdBack: 7 };

/** The one key of the license server, as a base64url key id and key. */
export const CLEARKEY = { kid: 'nrQFDeRLSAKTLifXUIPiZg', key: 'ABEiM0RVZneImaq7zN3u_w' };

function text(res: ServerResponse, type: string, body: string): void {
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function codecs(flavor: string): string {
  const master = readFileSync(join(STREAMS, flavor, 'master.m3u8'), 'utf8');
  return /CODECS="([^"]+)"/.exec(master)?.[1] ?? '';
}

function liveMaster(flavor: string, query: string): string {
  return [
    '#EXTM3U',
    '#EXT-X-VERSION:7',
    `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud",NAME="English",LANGUAGE="en",DEFAULT=YES,AUTOSELECT=YES,URI="/live/${flavor}/aud-en.m3u8?${query}"`,
    `#EXT-X-STREAM-INF:BANDWIDTH=150000,RESOLUTION=320x180,CODECS="${codecs(flavor)}",AUDIO="aud"`,
    `/live/${flavor}/low.m3u8?${query}`,
  ].join('\n');
}

// A sliding window over the on-demand segments, anchored at the `t0` the page
// passes, so each load is a new stream. `event=1` keeps every segment from
// the start and declares the playlist an EVENT.
function liveMedia(flavor: string, rendition: string, t0: number, event: boolean): string {
  const elapsed = (Date.now() - t0) / 1000;
  const newest = Math.max(0, Math.min(LIVE.total - 1, Math.floor(elapsed / LIVE.duration)));
  const oldest = event ? 0 : Math.max(0, newest - LIVE.window + 1);
  const ended = elapsed > LIVE.total * LIVE.duration + 4;
  const lines = [
    '#EXTM3U',
    '#EXT-X-VERSION:7',
    `#EXT-X-TARGETDURATION:${LIVE.duration}`,
    `#EXT-X-MEDIA-SEQUENCE:${oldest}`,
    `#EXT-X-SERVER-CONTROL:HOLD-BACK=${LIVE.holdBack}.0`,
    ...(event ? ['#EXT-X-PLAYLIST-TYPE:EVENT'] : []),
    `#EXT-X-PROGRAM-DATE-TIME:${new Date(t0 + oldest * LIVE.duration * 1000).toISOString()}`,
    `#EXT-X-MAP:URI="/streams/${flavor}/init-${rendition}.mp4"`,
  ];
  for (let sequence = oldest; sequence <= newest; sequence += 1) {
    lines.push(`#EXTINF:${LIVE.duration}.000,`);
    lines.push(`/streams/${flavor}/seg-${rendition}-${String(sequence).padStart(3, '0')}.m4s`);
  }
  if (ended) lines.push('#EXT-X-ENDLIST');
  return lines.join('\n');
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/** How many license requests each `id` made, so a test reads only its own. */
const licenseCalls = new Map<string, number>();

// Answers the ClearKey license request of the browser's key system (W3C EME
// §9.1.3) with the key, and counts the requests per `id`.
async function license(url: URL, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const id = url.searchParams.get('id') ?? '';
  if (url.pathname === '/license/calls') {
    text(res, 'application/json', JSON.stringify({ calls: licenseCalls.get(id) ?? 0 }));
    return;
  }
  licenseCalls.set(id, (licenseCalls.get(id) ?? 0) + 1);
  const kids = (JSON.parse(await readBody(req)) as { kids?: string[] }).kids ?? [];
  const keys = kids
    .filter((kid) => kid === CLEARKEY.kid)
    .map((kid) => ({ kty: 'oct', kid, k: CLEARKEY.key }));
  text(res, 'application/json', JSON.stringify({ keys, type: 'temporary' }));
}

/** How many requests each `id` made for a stream file, so a test reads only its own. */
const streamCalls = new Map<string, number>();

function handle(req: IncomingMessage, res: ServerResponse, next: () => void): void {
  const url = new URL(req.url ?? '/', 'http://localhost');

  const live = /^\/live\/(h264|vp9)\/(master|low|aud-en)\.m3u8$/.exec(url.pathname);
  if (live !== null) {
    const [, flavor = '', name = ''] = live;
    const t0 = Number(url.searchParams.get('t0'));
    const event = url.searchParams.get('event') === '1';
    const id = url.searchParams.get('id');
    // One request for the multivariant playlist is one start of the stream.
    if (name === 'master' && id !== null) streamCalls.set(id, (streamCalls.get(id) ?? 0) + 1);
    const body =
      name === 'master'
        ? liveMaster(flavor, url.searchParams.toString())
        : liveMedia(flavor, name, t0, event);
    text(res, MIME['.m3u8'] ?? '', body);
    return;
  }

  if (url.pathname.startsWith('/license/')) {
    void license(url, req, res);
    return;
  }

  if (url.pathname.startsWith('/streams/')) {
    const id = url.searchParams.get('id');
    if (url.pathname === '/streams/calls') {
      text(res, 'application/json', JSON.stringify({ calls: streamCalls.get(id ?? '') ?? 0 }));
      return;
    }
    if (id !== null) {
      streamCalls.set(id, (streamCalls.get(id) ?? 0) + 1);
      // A counted file is never answered from the cache of the browser.
      res.setHeader('Cache-Control', 'no-store');
    }
    const file = normalize(join(STREAMS, url.pathname.slice('/streams/'.length)));
    if (!file.startsWith(STREAMS) || !existsSync(file) || !statSync(file).isFile()) {
      res.statusCode = 404;
      res.end('not found');
      return;
    }
    res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream');
    res.setHeader('Content-Length', statSync(file).size);
    createReadStream(file).pipe(res);
    return;
  }

  next();
}

export function fixtureServer(): Plugin {
  return {
    name: 'fixture-server',
    configureServer(server) {
      server.middlewares.use(handle);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle);
    },
  };
}
