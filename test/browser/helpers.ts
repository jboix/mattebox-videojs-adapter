// Shared by the browser tests: the streams this browser decodes, a wait, and the page mount.
import type { MediaError } from '@videojs/media';
import type { Mattebox } from 'mattebox';
import dual from 'mattebox/presets/dual';

import { defineMatteboxVideo, type MatteboxVideoElement } from '../../src/html/index.js';

/** The codec flavor this browser's Media Source decodes. Playwright's Chromium has no H.264. */
export const flavor: 'h264' | 'vp9' = MediaSource.isTypeSupported('video/mp4; codecs="avc1.42c01e"')
  ? 'h264'
  : 'vp9';

/** True where the browser has Encrypted Media Extensions. Playwright's WebKit on Linux has none. */
export const hasEme = 'requestMediaKeySystemAccess' in navigator;

export const STREAMS = {
  /** Three renditions, English and French audio, English, French and German subtitles. 48 s. */
  hls: `/streams/${flavor}/master.m3u8`,
  /** Two renditions with the highest first, English audio, English subtitles. */
  short: `/streams/${flavor}/master-short.m3u8`,
  /** Plain, SDH and forced subtitles, and an audio description. */
  accessibility: `/streams/${flavor}/master-accessibility.m3u8`,
  /** The same media as DASH. The audio tracks have a language and no label. */
  dash: `/streams/${flavor}/manifest.mpd`,
  /** The same as DASH with an English audio track and one that has no language and no label. */
  unnamed: `/streams/${flavor}/manifest-unnamed.mpd`,
  /** Answers 404. */
  missing: '/streams/none/master.m3u8',
  /** A sliding window of 12 s, six segments in at load time. */
  live: () => `/live/${flavor}/master.m3u8?t0=${Date.now() - 12_000}`,
  /** The same as an EVENT playlist, which keeps every segment. */
  liveEvent: () => `/live/${flavor}/master.m3u8?t0=${Date.now() - 12_000}&event=1`,
};

let counted = 0;

/** A URL of `stream` that the stream server counts, and the number of requests made for it so far. */
export function counting(stream: string): { url: string; calls(): Promise<number> } {
  counted += 1;
  const id = `${Date.now()}-${counted}`;
  return {
    url: `${stream}${stream.includes('?') ? '&' : '?'}id=${id}`,
    async calls() {
      const response = await fetch(`/streams/calls?id=${id}`);
      return ((await response.json()) as { calls: number }).calls;
    },
  };
}

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Polls `read` until it returns a truthy value. Fails with `what` and the last value. */
export async function until<T>(
  read: () => T,
  what: string,
  timeout = 20_000,
): Promise<NonNullable<T>> {
  const end = Date.now() + timeout;
  let last: T = read();
  while (!last && Date.now() < end) {
    await sleep(50);
    last = read();
  }
  if (!last) throw new Error(`Timed out after ${timeout} ms waiting for: ${what}`);
  return last as NonNullable<T>;
}

/** The fields of the Video.js player store the tests read and call. */
export interface PlayerState {
  paused: boolean;
  currentTime: number;
  duration: number;
  error: MediaError | null;
  streamType?: string;
  liveEdgeStart: number;
  targetLiveWindow: number;
  videoRenditionList: Array<{ id: string; height?: number; bitrate?: number; selected: boolean }>;
  activeVideoRendition: { id: string } | null;
  audioTrackList: Array<{
    id: string;
    kind: string;
    label: string;
    language: string;
    enabled: boolean;
  }>;
  textTrackList: Array<{ id: string; kind: string; label: string; language: string; mode: string }>;
  play(): Promise<void>;
  seek(time: number): Promise<number>;
  selectVideoRendition(id: string): void;
  selectAudioTrack(id: string): void;
  selectSubtitlesTrack(id: string | null): void;
}

export interface Page {
  readonly player: HTMLElement;
  readonly media: MatteboxVideoElement;
  readonly video: HTMLVideoElement;
  /** The current state of the Video.js player store. */
  readonly state: PlayerState;
  /** The engine of the element, read at each use: new engine options replace it. */
  readonly engine: Mattebox;
}

/** The tag every test file registers once, with the engine's `dual` preset. */
export const TAG = 'mattebox-video';

export function defineOnce(): void {
  defineMatteboxVideo({ stages: () => dual.stages() });
}

const mounted = new Set<Element>();

/**
 * Mounts `<mattebox-video>` inside a Video.js player element. `attributes` go
 * on the media element and `children` inside it. `skin` wraps it in a skin element.
 */
export function mount(
  attributes: string,
  {
    player = 'video-player',
    skin = '',
    tag = TAG,
    children = '',
  }: { player?: string; skin?: string; tag?: string; children?: string } = {},
): Page {
  const host = document.createElement('div');
  host.style.width = '640px';
  const media = `<${tag} ${attributes} muted playsinline>${children}</${tag}>`;
  const inner = skin === '' ? media : `<${skin} style="display:block">${media}</${skin}>`;
  host.innerHTML = `<${player} style="display:block;aspect-ratio:16/9">${inner}</${player}>`;
  document.body.append(host);
  mounted.add(host);
  const playerElement = host.firstElementChild as HTMLElement & { store: { state: PlayerState } };
  const mediaElement = host.querySelector(tag) as MatteboxVideoElement;
  return {
    player: playerElement,
    media: mediaElement,
    get video() {
      return mediaElement.shadowRoot?.querySelector('video') as HTMLVideoElement;
    },
    get state() {
      return playerElement.store.state;
    },
    get engine() {
      const { engine } = mediaElement;
      if (engine === null) throw new Error('The element has no engine yet.');
      return engine;
    },
  };
}

/** Removes what `mount` and `track` added, and waits for the engines to let go. */
export async function unmountAll(): Promise<void> {
  for (const node of mounted) node.remove();
  mounted.clear();
  await sleep(50);
}

/** Registers a node for removal after the test. */
export function track<T extends Element>(node: T): T {
  mounted.add(node);
  return node;
}

/** A bare `<video>` in the page, removed after the test. */
export function bareVideo(): HTMLVideoElement {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.style.width = '160px';
  document.body.append(video);
  return track(video);
}

/** Waits until the element has decoded the current position. */
export async function ready(page: Pick<Page, 'video'>): Promise<void> {
  try {
    await until(() => page.video.readyState >= 2, 'the video to have data at its position');
  } catch (error) {
    const { video } = page;
    const ranges = Array.from({ length: video.buffered.length }, (_, index) => [
      video.buffered.start(index),
      video.buffered.end(index),
    ]);
    throw new Error(
      `${(error as Error).message} (readyState ${video.readyState}, currentTime ${video.currentTime}, buffered ${JSON.stringify(ranges)}, error ${video.error?.message ?? 'none'})`,
    );
  }
}

/** Records the events of the given types that `target` dispatches from now on. */
export function record(target: EventTarget, types: readonly string[]): string[] {
  const seen: string[] = [];
  for (const type of types) target.addEventListener(type, () => seen.push(type));
  return seen;
}
