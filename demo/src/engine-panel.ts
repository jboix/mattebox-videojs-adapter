// The engine panel: what the engine reports through `engine` of the element
// in HTML, and of the adapter in React.
import type { MatteboxAdapter } from '@mattebox/videojs';
import { getMediaEngineName } from '@videojs/media/dom';
import type { Mattebox, MatteboxError, Rendition, Track } from 'mattebox';
// The type imports declare `engine.live` and `engine.drm`.
import type { LiveApi } from 'mattebox/protocols/hls-live';
import type { DrmApi } from 'mattebox/stages/eme-core';

import { keySystems } from './key-systems.js';
import type { Composition } from './presets.js';

export interface EnginePanel {
  /** The element or the adapter to read, or null while the page has none. */
  attach(media: MatteboxAdapter | null): void;
  /** Notes an engine error, so the panel can show one that is not fatal. Null forgets it. */
  note(error: MatteboxError | null): void;
  refresh(): void;
}

function bitrate(bitsPerSecond: number): string {
  if (!Number.isFinite(bitsPerSecond) || bitsPerSecond <= 0) return 'unknown';
  return bitsPerSecond >= 1_000_000
    ? `${(bitsPerSecond / 1_000_000).toFixed(2)} Mbit/s`
    : `${Math.round(bitsPerSecond / 1000)} kbit/s`;
}

function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  const pad = (value: number): string => String(value).padStart(2, '0');
  const hours = Math.floor(whole / 3600);
  const rest = `${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`;
  return hours > 0 ? `${hours}:${rest}` : rest;
}

function rendition(playing: Rendition | null): string {
  if (playing === null) return 'none';
  const size =
    playing.width !== undefined && playing.height !== undefined
      ? `${playing.width}×${playing.height}`
      : 'no picture size';
  return [size, bitrate(playing.bitrate), playing.codecs ?? ''].filter(Boolean).join(', ');
}

function trackName(track: Track): string {
  return track.name ?? track.lang ?? track.id;
}

/** The active track of a type and how many the engine can select, such as `English, 1 of 3`. */
function tracks(engine: Mattebox, type: 'audio' | 'text', none: string): string {
  const selectable = engine.tracks.available.filter(
    (track) => track.contentType === type && engine.tracks.selectable(track.id),
  );
  if (selectable.length === 0) return 'none in the stream';
  const active = engine.tracks.active(type);
  return `${active === null ? none : trackName(active)}, ${selectable.length} to choose from`;
}

/** Seconds of media after the playhead in the range that holds it. */
function bufferAhead(video: HTMLMediaElement | null): string {
  if (video === null) return 'no element';
  const { buffered, currentTime } = video;
  for (let index = 0; index < buffered.length; index += 1) {
    if (buffered.start(index) <= currentTime + 0.1 && currentTime <= buffered.end(index)) {
      return `${(buffered.end(index) - currentTime).toFixed(1)} s ahead`;
    }
  }
  return 'empty at the playhead';
}

function live(engine: Mattebox): string {
  const state = engine.stats.snapshot();
  if (state.presentation === null) return 'no stream';
  if (!state.presentation.isLive) return 'not live';
  const parts = ['live'];
  if (state.live !== null) {
    parts.push(`window ${(state.live.span.end - state.live.span.start).toFixed(0)} s`);
  }
  const api: LiveApi | undefined = engine.live;
  const latency = api?.latency ?? null;
  if (latency !== null) parts.push(`${latency.toFixed(1)} s behind`);
  if (api?.atEdge === true) parts.push('at the edge');
  return parts.join(', ');
}

function drm(engine: Mattebox): string {
  const api: DrmApi | undefined = engine.drm;
  if (api === undefined) return 'no eme-core stage';
  if (api.keySystem === null) return 'no key system in use';
  const keys = api.sessions.map((session) => session.status);
  return `${api.keySystem}, ${keys.length === 0 ? 'no key yet' : `keys: ${keys.join(', ')}`}`;
}

/** Builds the panel in `host`, a `<dl>`, for the engine of this page. */
export function enginePanel(host: HTMLElement, composition: Composition): EnginePanel {
  let media: MatteboxAdapter | null = null;
  let granted = 'probing';
  let lastError: MatteboxError | null = null;
  const values = new Map<string, HTMLElement>();

  function row(term: string): void {
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    values.set(term, dd);
    host.append(dt, dd);
  }

  function set(term: string, value: string, bad = false): void {
    const dd = values.get(term);
    if (dd === undefined) return;
    // Written only on a change, so a selection in the panel survives the refresh.
    if (dd.textContent !== value) dd.textContent = value;
    dd.classList.toggle('bad', bad);
  }

  for (const term of [
    'Engine',
    'Phase',
    'Stream',
    'Playing',
    'Quality',
    'Audio',
    'Subtitles',
    'Live',
    'Wall clock',
    'Buffer',
    'Throughput',
    'DRM',
    'Key systems',
    'Last error',
  ]) {
    row(term);
  }

  void keySystems().then((list) => {
    granted =
      list.length === 0
        ? 'none in this browser'
        : list.map((grant) => `${grant.name} ${grant.level}`.trim()).join(', ');
    refresh();
  });

  function error(): [string, boolean] {
    const fatal = media?.error ?? null;
    if (fatal !== null) {
      const context = typeof fatal.context === 'string' ? ` ${fatal.context}` : '';
      return [`code ${fatal.code}${context}: ${fatal.message}`, true];
    }
    if (lastError !== null) {
      return [`${lastError.category}: ${lastError.code}, not fatal`, false];
    }
    return ['none', false];
  }

  function refresh(): void {
    const engine = media?.engine ?? null;
    const name = media === null ? undefined : getMediaEngineName(media);
    const added = composition.added.length > 0 ? ` and ${composition.added.join(', ')}` : '';
    set(
      'Engine',
      `${name ?? 'none yet'}, ${composition.preset} preset${added}, ${composition.names.length} stages`,
    );
    set('Key systems', granted);
    const [message, fatal] = error();
    set('Last error', message, fatal);
    if (engine === null) {
      for (const term of [
        'Phase',
        'Stream',
        'Playing',
        'Quality',
        'Audio',
        'Subtitles',
        'Live',
        'Wall clock',
        'Buffer',
        'Throughput',
        'DRM',
      ]) {
        set(term, 'no engine yet');
      }
      return;
    }
    const state = engine.stats.snapshot();
    const { presentation } = state;
    set('Phase', state.lifecycle.phase, state.lifecycle.phase === 'error');
    set(
      'Stream',
      presentation === null
        ? 'none'
        : presentation.isLive
          ? 'live'
          : `on demand, ${clock(presentation.duration ?? 0)}`,
    );
    const { quality } = engine;
    set('Playing', rendition(quality.playing ?? quality.active));
    set(
      'Quality',
      quality.renditions.length === 0
        ? 'no rendition'
        : `${quality.pinned === null ? 'automatic' : 'pinned'}, ${quality.selectable.length} of ${quality.renditions.length} renditions offered`,
    );
    set('Audio', tracks(engine, 'audio', 'none active'));
    set('Subtitles', tracks(engine, 'text', 'off'));
    set('Live', live(engine));
    set(
      'Wall clock',
      media?.wallClockTime?.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'medium',
      }) ?? 'none in the stream',
    );
    set('Buffer', bufferAhead(engine.media));
    set('Throughput', bitrate(engine.stats.throughput));
    set('DRM', drm(engine));
  }

  refresh();
  return {
    attach(next) {
      media = next;
      refresh();
    },
    note(error) {
      lastError = error;
    },
    refresh,
  };
}
