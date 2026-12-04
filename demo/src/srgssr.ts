// SRG SSR content through its integration layer: search a business unit, read
// the media composition of a URN, choose a resource, and add the Akamai token
// and the license servers the resource needs. The result is a source for the
// element. The engine never knows where a URL came from.
import type { MatteboxSource } from '@mattebox/videojs';

import type { Drm } from './catalogue.js';
import { keySystems } from './key-systems.js';

const IL = 'https://il.srgssr.ch/integrationlayer';
const TOKEN_SERVER = 'https://tp.srgssr.ch/akahd/token?acl=';

export const BUSINESS_UNITS = ['srf', 'rts', 'rsi', 'rtr', 'swi'] as const;
export type BusinessUnit = (typeof BUSINESS_UNITS)[number];

/** A programme the chooser lists: a search result, or one of `EXAMPLES`. */
export interface Programme {
  readonly urn: string;
  readonly title: string;
  /** What it is, such as `video, 26 min, 3.12.2026`. */
  readonly note: string;
}

/** Programmes to try before a search. The first one is encrypted. */
export const EXAMPLES: readonly Programme[] = [
  { urn: 'urn:rts:video:3608506', title: 'RTS 1', note: 'live, DVR, DRM' },
  { urn: 'urn:rts:video:1967124', title: 'RTS Info', note: 'live, DVR' },
  { urn: 'urn:rts:video:8841634', title: 'RTS Couleur 3 en direct', note: 'live' },
  {
    urn: 'urn:srf:video:c4927fcf-e1a0-0001-7edd-1ef01d441651',
    title: 'SRF 1 Live',
    note: 'live, DVR, DRM',
  },
];

type Vendor = 'WIDEVINE' | 'PLAYREADY' | 'FAIRPLAY';

interface DrmEntry {
  readonly type: Vendor;
  readonly licenseUrl: string;
  /** FairPlay only: the application certificate. */
  readonly certificateUrl?: string;
}

/** One playable resource of a chapter, as the integration layer describes it. */
interface Resource {
  readonly url: string;
  readonly streaming: string;
  readonly quality: string;
  readonly mimeType: string;
  readonly dvr?: boolean;
  readonly live?: boolean;
  readonly tokenType?: string;
  readonly drmList?: readonly DrmEntry[];
}

interface Chapter {
  readonly urn: string;
  readonly title: string;
  /** Why the chapter does not play, such as `GEOBLOCK` or `STARTDATE`. */
  readonly blockReason?: string;
  readonly resourceList?: readonly Resource[];
}

/** The key system of each vendor name of the integration layer. */
const KEY_SYSTEMS = {
  WIDEVINE: 'com.widevine.alpha',
  PLAYREADY: 'com.microsoft.playready',
  FAIRPLAY: 'com.apple.fps',
} as const satisfies Record<Vendor, keyof Drm>;

function duration(ms: number): string {
  if (!ms) return '';
  const minutes = Math.round(ms / 60_000);
  return minutes >= 60
    ? `${Math.floor(minutes / 60)} h ${minutes % 60} min`
    : `${Math.max(1, minutes)} min`;
}

async function json<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
  return (await response.json()) as T;
}

/** Searches the programmes of one business unit. */
export async function search(
  unit: BusinessUnit,
  query: string,
  signal: AbortSignal,
): Promise<Programme[]> {
  const params = new URLSearchParams({
    vector: 'srgplay',
    includeAggregations: 'false',
    includeSuggestions: 'false',
    sortBy: 'default',
    sortDir: 'desc',
    pageSize: '30',
    q: query,
  });
  const data = await json<{
    searchResultMediaList?: Array<{
      title: string;
      urn: string;
      mediaType: string;
      date?: string;
      duration?: number;
    }>;
  }>(`${IL}/2.0/${unit}/searchResultMediaList?${params}`, signal);
  return (data.searchResultMediaList ?? []).map((result) => ({
    urn: result.urn,
    title: result.title,
    note: [
      result.mediaType.toLowerCase(),
      duration(result.duration ?? 0),
      result.date ? new Date(result.date).toLocaleDateString() : '',
    ]
      .filter((part) => part !== '')
      .join(', '),
  }));
}

/** The Akamai ACL for a stream URL: its directory and everything below. */
function aclPath(url: URL): string {
  const path = url.pathname;
  return `${path.substring(0, path.lastIndexOf('/') + 1)}*`;
}

/** Adds the Akamai parameters the token server issues for the path of the stream. */
async function tokenize(streamUrl: string, signal: AbortSignal): Promise<string> {
  const url = new URL(streamUrl);
  const data = await json<{ token?: { authparams?: string } }>(
    `${TOKEN_SERVER}${encodeURIComponent(aclPath(url))}`,
    signal,
  );
  const params = new URLSearchParams(data.token?.authparams ?? '');
  for (const [key, value] of params) url.searchParams.set(key, value);
  return url.toString();
}

/** The license servers of a resource, as `source.drm` takes them. */
function drmOf(resource: Resource): Drm | undefined {
  const entries = resource.drmList ?? [];
  if (entries.length === 0) return undefined;
  const drm: Drm = {};
  for (const entry of entries) {
    drm[KEY_SYSTEMS[entry.type]] = {
      licenseUrl: entry.licenseUrl,
      ...(entry.certificateUrl !== undefined ? { serverCertificateUrl: entry.certificateUrl } : {}),
    };
  }
  return drm;
}

/** A URN as a source, and what the page says about it. */
export interface Resolved {
  readonly title: string;
  readonly source: MatteboxSource;
  /** The resource that was chosen, such as `DASH, HD, live, Widevine`. */
  readonly resource: string;
  /** Whether the resource is DASH, so the page can name a protocol stage the engine lacks. */
  readonly dash: boolean;
}

/**
 * Reads the media composition of a URN and returns its first resource the
 * page can play: HLS or DASH that the engine reads, and for an encrypted
 * resource a key system this browser grants.
 *
 * @param reads - Whether the engine on the page reads HLS, and DASH.
 */
export async function resolve(
  urn: string,
  reads: { readonly hls: boolean; readonly dash: boolean },
  signal: AbortSignal,
): Promise<Resolved> {
  const granted = await keySystems();
  const params = new URLSearchParams({ onlyChapters: 'true', vector: 'portalplay' });
  // The integration layer then lists the resources this browser can decrypt.
  const capabilities = granted
    .filter((grant) => grant.keySystem !== 'org.w3.clearkey')
    // It knows FairPlay under the name of its first version, and with the level `Supported`.
    .map(
      (grant) =>
        `${grant.keySystem === 'com.apple.fps' ? 'com.apple.fps.1_0' : grant.keySystem};${grant.level || 'Supported'}`,
    )
    .join(',');
  if (capabilities !== '') params.set('drmPlayerCapabilities', capabilities);
  const data = await json<{ chapterUrn: string; chapterList?: readonly Chapter[] }>(
    `${IL}/2.1/mediaComposition/byUrn/${encodeURIComponent(urn)}?${params}`,
    signal,
  );
  const chapter = data.chapterList?.find((candidate) => candidate.urn === data.chapterUrn);
  if (chapter === undefined) throw new Error('the media composition has no main chapter');
  if (chapter.blockReason !== undefined) {
    throw new Error(`the integration layer blocks it: ${chapter.blockReason}`);
  }
  const resources = chapter.resourceList ?? [];
  const adaptive = resources.filter(
    (resource) =>
      (resource.streaming === 'HLS' && reads.hls) || (resource.streaming === 'DASH' && reads.dash),
  );
  const decryptable = (resource: Resource): boolean =>
    (resource.drmList ?? []).length === 0 ||
    (resource.drmList ?? []).some((entry) =>
      granted.some((grant) => grant.keySystem === KEY_SYSTEMS[entry.type]),
    );
  const resource = adaptive.find(decryptable);
  if (resource === undefined) {
    if (resources.length === 0) throw new Error('it has no resource');
    if (adaptive.length === 0) {
      const formats = [...new Set(resources.map((entry) => entry.streaming))].join(', ');
      throw new Error(`the engine on the page reads none of its formats: ${formats}`);
    }
    throw new Error('every resource is encrypted for a key system this browser lacks');
  }
  const src = resource.tokenType === 'AKAMAI' ? await tokenize(resource.url, signal) : resource.url;
  const drm = drmOf(resource);
  return {
    title: chapter.title,
    source: { src, type: resource.mimeType, ...(drm !== undefined ? { drm } : {}) },
    resource: [
      resource.streaming,
      resource.quality,
      resource.live ? (resource.dvr ? 'live, DVR' : 'live') : '',
      resource.tokenType === 'AKAMAI' ? 'Akamai token' : '',
      (resource.drmList ?? []).map((entry) => entry.type.toLowerCase()).join(' and '),
    ]
      .filter((part) => part !== '')
      .join(', '),
    dash: resource.streaming === 'DASH',
  };
}
