// The streams of the chooser: public test streams by what they exercise in the
// engine, and the streams of this repository's tests, which need no network.
// The public ones are those of the Mattebox player's demo, less what this page has no control for.
import type { MatteboxSource } from '@mattebox/videojs';

/** License servers by key system, as `source.drm` takes them. */
export type Drm = NonNullable<MatteboxSource['drm']>;

/** The headings of the chooser, in the order it lists them. */
export const GROUPS = [
  'Films',
  'Seeking and previews',
  'Tracks and chapters',
  'Live',
  'Low latency',
  'DRM',
  'Formats',
  'Local',
] as const;

export type Group = (typeof GROUPS)[number];

/** One line per group on what its streams exercise. */
export const GROUP_HINTS: Readonly<Record<Group, string>> = {
  Films: 'HLS and DASH, on demand',
  'Seeking and previews': 'I-frames, and images for the time slider',
  'Tracks and chapters': 'audio languages, described audio, subtitles, chapters and qualities',
  Live: 'sliding windows and windows that keep their past',
  'Low latency': 'needs a preset with ll in its name, or full, to play near the edge',
  DRM: 'needs a preset with drm in its name, or full',
  Formats: 'MPEG-TS, which needs a preset with ts in its name or full, stitched breaks and periods',
  Local: 'the streams of the tests, served by the demo server',
};

export interface StreamEntry {
  readonly group: Group;
  readonly label: string;
  readonly url: string;
  /** What the stream carries, after the tags `tagsOf` derives. */
  readonly tags?: readonly string[];
  /** License servers, passed as `source.drm`. */
  readonly drm?: Drm;
  /** Stages the stream needs beyond its protocol. The page names the ones the engine lacks. */
  readonly needs?: readonly string[];
  readonly note?: string;
}

/** Whether a URL names a DASH manifest. Every other stream of the list is HLS. */
export function isDash(url: string): boolean {
  return /\.mpd(\?|$)/i.test(url);
}

/** The tags a stream shows: its protocol, the tags of the entry, then what its fields imply. */
export function tagsOf(entry: StreamEntry): string[] {
  return [
    isDash(entry.url) ? 'DASH' : 'HLS',
    ...(entry.tags ?? []),
    ...(entry.drm !== undefined ? ['DRM'] : []),
  ];
}

// Chromium without proprietary codecs decodes no H.264, so each local stream exists in two encodings.
const flavor =
  typeof MediaSource !== 'undefined' &&
  MediaSource.isTypeSupported('video/mp4; codecs="avc1.42c01e"')
    ? 'h264'
    : 'vp9';

/**
 * The URL to load for a listed URL. A local live playlist is a window over
 * the on-demand segments, anchored at the time the page passes. A new time
 * at each load starts the stream again.
 */
export function playable(url: string): string {
  if (!url.startsWith('/live/') || url.includes('t0=')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}t0=${Date.now() - 12_000}`;
}

const WIDEVINE_PROXY = 'https://cwip-shaka-proxy.appspot.com/no_auth';
const LIVESIM = 'https://livesim2.dashif.org/livesim2';
const APPLE = 'https://devstreaming-cdn.apple.com/videos/streaming/examples';
const BITMOVIN = 'https://bitdash-a.akamaihd.net/content/MI201109210084_1';

const ALL: readonly StreamEntry[] = [
  {
    group: 'Local',
    label: 'HLS, three renditions, two audio languages, three subtitle languages',
    url: `/streams/${flavor}/master.m3u8`,
    tags: [flavor],
  },
  {
    group: 'Local',
    label: 'DASH, the same media',
    url: `/streams/${flavor}/manifest.mpd`,
    tags: [flavor],
  },
  {
    group: 'Local',
    label: 'HLS, described audio, SDH and forced subtitles',
    url: `/streams/${flavor}/master-accessibility.m3u8`,
    tags: [flavor, 'audio description', 'SDH', 'forced subtitles'],
  },
  {
    group: 'Local',
    label: 'HLS, live, a sliding window of 12 seconds',
    url: `/live/${flavor}/master.m3u8`,
    tags: [flavor, 'live'],
    note: 'The stream ends after 48 seconds. Choose it again to start it again.',
  },
  {
    group: 'Local',
    label: 'HLS, live, an EVENT playlist that keeps its past',
    url: `/live/${flavor}/master.m3u8?event=1`,
    tags: [flavor, 'live', 'DVR'],
    note: 'Select Live clock and DVR to seek through the available history. The stream ends after 48 seconds. Choose it again to start it again.',
  },
  {
    group: 'Local',
    label: 'A stream that fails',
    url: '/streams/none/master.m3u8',
    tags: ['HTTP 404'],
  },
  {
    group: 'Films',
    label: 'Unified Streaming · Tears of Steel',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
  },
  {
    group: 'Films',
    label: 'DASH-IF · Big Buck Bunny',
    url: 'https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd',
  },
  {
    group: 'Films',
    label: 'Google · Sintel',
    url: 'https://storage.googleapis.com/shaka-demo-assets/sintel/dash.mpd',
    tags: ['subtitles'],
  },
  {
    group: 'Films',
    label: 'SRG SSR · RTS (fr)',
    url: 'https://rts-vod-amd.akamaized.net/ww/14683290/5bb14625-55e0-328c-bb9d-d5be774abd88/master.m3u8',
  },
  {
    group: 'Films',
    label: 'Bitmovin · Art of Motion',
    url: `${BITMOVIN}/m3u8s/f08e80da-bf1d-4e3d-8899-f0f6155f6efa.m3u8`,
  },
  {
    group: 'Films',
    label: 'Bitmovin · Art of Motion',
    url: `${BITMOVIN}/mpds/f08e80da-bf1d-4e3d-8899-f0f6155f6efa.mpd`,
  },
  {
    group: 'Seeking and previews',
    label: 'Apple · advanced example, fMP4',
    url: `${APPLE}/img_bipbop_adv_example_fmp4/master.m3u8`,
    tags: ['alternate audio', 'subtitles', 'I-frame playlists'],
  },
  {
    group: 'Seeking and previews',
    label: 'DASH-IF livesim · test picture with a trick-mode AdaptationSet',
    url: 'https://livesim2.dashif.org/vod/testpic_2s/Manifest_trickmode.mpd',
    tags: ['trick-mode AdaptationSet'],
  },
  {
    group: 'Seeking and previews',
    label: 'DASH-IF · Big Buck Bunny, images in the manifest',
    url: 'https://dash.akamaized.net/akamai/bbb_30fps/bbb_with_tiled_thumbnails.mpd',
    tags: ['thumbnails'],
    needs: ['thumbnails'],
    note: 'Point at the time slider to see the images.',
  },
  {
    group: 'Tracks and chapters',
    label: 'Apple · advanced example, chapters in the manifest',
    url: '/manifests/apple-chapters.m3u8',
    tags: ['chapters', 'alternate audio', 'subtitles'],
    needs: ['chapters'],
    note: 'The demo serves this playlist. It adds a chapters file to the Apple example.',
  },
  {
    group: 'Tracks and chapters',
    label: 'Apple · advanced example, forced subtitles and accessible tracks',
    url: '/manifests/apple-accessibility.m3u8',
    tags: ['audio description', 'SDH', 'forced subtitles', 'original audio'],
    note: 'The demo serves this playlist. It adds described audio, SDH and forced subtitle entries that reuse the playlists of the Apple example.',
  },
  {
    group: 'Tracks and chapters',
    label: 'Apple · advanced example, every mark of the quality menu',
    url: '/manifests/apple-marks.m3u8',
    tags: ['HD', '4K', '8K', 'HDR', 'Dolby Vision'],
    note: 'The demo serves this playlist. It lists the Apple example under sizes and frame rates it does not have, so the picture does not match the menu.',
  },
  {
    group: 'Live',
    label: 'SRG SSR · RTS Info',
    url: 'https://rtsinfo-d.akamaized.net/out/v1/lsvs/rts-info/cmaf/hls-master.m3u8?dw=7201',
    tags: ['live', 'DVR'],
  },
  {
    group: 'Live',
    label: 'SRG SSR · Couleur 3, audio',
    url: 'https://stxt5-audiostreaming.akamaized.net/hls/live/20002179/couleur3/master.m3u8',
    tags: ['live', 'DVR', 'audio only'],
  },
  {
    group: 'Live',
    label: 'DASH-IF livesim · test picture',
    url: `${LIVESIM}/testpic_2s/Manifest.mpd`,
    tags: ['live'],
  },
  {
    group: 'Live',
    label: 'DASH-IF livesim · test picture with images in the manifest',
    url: `${LIVESIM}/testpic_2s/Manifest_thumbs.mpd`,
    tags: ['live', 'thumbnails'],
    needs: ['thumbnails'],
  },
  {
    group: 'Live',
    label: 'DASH-IF livesim · test picture with a trick-mode AdaptationSet',
    url: `${LIVESIM}/testpic_2s/Manifest_trickmode.mpd`,
    tags: ['live', 'trick-mode AdaptationSet'],
  },
  {
    group: 'Low latency',
    label: 'Mux · low-latency HLS, Big Buck Bunny and a timer',
    url: 'https://stream.mux.com/v69RSHhFelSm4701snP22dYz2jICy4E4FUyk02rW4gxRM.m3u8',
    tags: ['live', 'LL-HLS', 'parts'],
  },
  {
    group: 'Low latency',
    label: 'DASH-IF livesim2 · low-latency DASH, 1 s chunks',
    url: `${LIVESIM}/chunkdur_1/ato_7/testpic4_8s/Manifest300.mpd`,
    tags: ['live', 'LL-DASH', 'chunked'],
  },
  {
    group: 'DRM',
    label: 'Google · Angel One, Widevine',
    url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-widevine/dash.mpd',
    tags: ['Widevine'],
    drm: { 'com.widevine.alpha': { licenseUrl: WIDEVINE_PROXY } },
    needs: ['eme-core'],
  },
  {
    group: 'DRM',
    label: 'Google · Sintel, Widevine',
    url: 'https://storage.googleapis.com/shaka-demo-assets/sintel-widevine/dash.mpd',
    tags: ['Widevine'],
    drm: { 'com.widevine.alpha': { licenseUrl: WIDEVINE_PROXY } },
    needs: ['eme-core'],
    note: 'The manifest declares Widevine and PlayReady. The license server of the entry answers Widevine.',
  },
  {
    group: 'DRM',
    label: 'Google · Angel One, ClearKey',
    url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-clearkey/dash.mpd',
    tags: ['ClearKey'],
    // The server answers with the key its URL names. ClearKey protects nothing: it tests the license path.
    drm: {
      'org.w3.clearkey': {
        licenseUrl:
          'https://cwip-shaka-proxy.appspot.com/clearkey?_u3wDe7erb7v8Lqt8A3QDQ=ABEiM0RVZneImaq7zN3u_w',
      },
    },
    needs: ['eme-core'],
    note: 'Every browser with EME has ClearKey, so this stream plays where Widevine does not.',
  },
  {
    group: 'Formats',
    label: 'Apple · bipbop basic',
    url: `${APPLE}/bipbop_4x3/bipbop_4x3_variant.m3u8`,
    tags: ['TS', 'CEA-608'],
    needs: ['ts-transmux'],
  },
  {
    group: 'Formats',
    label: 'Apple · advanced example, TS',
    url: `${APPLE}/img_bipbop_adv_example_ts/master.m3u8`,
    tags: ['TS', 'alternate audio', 'subtitles', 'I-frame playlists'],
    needs: ['ts-transmux'],
  },
  {
    group: 'Formats',
    label: 'Apple · bipbop 16x9',
    url: `${APPLE}/bipbop_16x9/bipbop_16x9_variant.m3u8`,
    tags: ['TS', 'CEA-608', 'I-frame playlists'],
    needs: ['ts-transmux'],
  },
  {
    group: 'Formats',
    label: 'Mux · stitched ads, 4 discontinuities',
    url: 'https://test-streams.mux.dev/dai-discontinuity-deltatre/manifest.m3u8',
    tags: ['discontinuities'],
  },
  {
    group: 'Formats',
    label: 'DASH-IF · multi-period, test case 5a',
    url: 'https://dash.akamaized.net/dash264/TestCases/5a/nomor/1.mpd',
    tags: ['multi-period'],
  },
];

/**
 * The streams a build lists. The published demo is a static site, built with
 * the Vite mode `pages`: it has the stream files and no server that writes
 * the local live playlists.
 */
export function streamsOf(mode: string): readonly StreamEntry[] {
  return mode === 'pages' ? ALL.filter((entry) => !entry.url.startsWith('/live/')) : ALL;
}

export const STREAMS = streamsOf(import.meta.env.MODE);
