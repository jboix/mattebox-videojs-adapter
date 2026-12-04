// Live: `streamType`, `liveEdgeStart` and `targetLiveWindow` from the engine's live state.
import type { MediaStreamType } from '@videojs/media';
import type { Mattebox } from 'mattebox';
// The type import also declares `engine.live`.
import type { LiveApi } from 'mattebox/protocols/hls-live';

import type { Bridge } from './bridge.js';
import { listen } from './utils.js';

export interface LiveBridge extends Bridge {
  readonly streamType: MediaStreamType;
  readonly liveEdgeStart: number;
  readonly targetLiveWindow: number;
  /** Sends a seek past the live edge to the edge. Returns whether it took the seek. */
  seekPastEdge(time: number): boolean;
}

/** The live window of the engine at one moment, in presentation time. */
export interface WindowSpan {
  start: number;
  end: number;
}

/**
 * Whether a live window keeps its whole past, as an HLS EVENT playlist does.
 * The engine does not report the playlist type, so this compares the window
 * with the first one seen: the end moved and the start did not.
 */
export function keepsItsPast(first: WindowSpan, now: WindowSpan): boolean {
  return now.start === first.start && now.end > first.end;
}

const CLOCK = ['durationchange', 'loadedmetadata', 'progress', 'timeupdate'] as const;

export function bridgeLive(
  engine: Mattebox,
  element: HTMLMediaElement,
  emit: (type: 'streamtypechange' | 'targetlivewindowchange' | 'progress') => void,
): LiveBridge {
  let streamType: MediaStreamType = 'unknown';
  let targetLiveWindow = Number.NaN;
  let first: WindowSpan | null = null;
  let end = Number.NaN;
  const live = (): LiveApi | undefined => engine.live;

  function derive(): void {
    const { presentation, live: window } = engine.stats.snapshot();
    // An HLS multivariant playlist does not say whether the stream is live. Until the first
    // media playlist arrives, the engine reports a presentation that is not live and has no
    // duration. The type stays unknown until then, or until the element has its metadata.
    const undecided =
      presentation !== null &&
      !presentation.isLive &&
      presentation.duration === undefined &&
      element.readyState === 0;
    const type: MediaStreamType =
      presentation === null || undecided ? 'unknown' : presentation.isLive ? 'live' : 'on-demand';
    // Video.js reads 0 as a live stream without a seekable past, Infinity as
    // one that keeps it all, and NaN as not live.
    let target = Number.NaN;
    if (type === 'live') {
      target = 0;
      if (window !== null) {
        first ??= { start: window.span.start, end: window.span.end };
        if (keepsItsPast(first, window.span)) target = Number.POSITIVE_INFINITY;
      }
    } else {
      first = null;
    }
    if (type !== streamType) {
      streamType = type;
      emit('streamtypechange');
    }
    if (!Object.is(target, targetLiveWindow)) {
      targetLiveWindow = target;
      emit('targetlivewindowchange');
    }
  }

  // Video.js reads the end of a live stream at `progress`. WebKit fires none while a media
  // source plays, so the adapter sends one when the end moved at a `timeupdate`.
  function watchEnd(event: Event): void {
    const ranges = element.seekable;
    const now =
      streamType === 'live' && ranges.length > 0 ? ranges.end(ranges.length - 1) : Number.NaN;
    const moved = !Number.isNaN(end) && !Number.isNaN(now) && now !== end;
    end = now;
    if (moved && event.type === 'timeupdate') emit('progress');
  }

  const offs = [
    engine.on('presentation:changed', derive),
    engine.on('tracks:changed', derive),
    engine.on('lifecycle:loading', () => {
      first = null;
      // The event fires inside `load()`, before the kernel state shows the new load.
      queueMicrotask(derive);
    }),
    // The live window moves without an engine event, so it is read on these element events.
    listen(element, CLOCK, derive),
    listen(element, ['timeupdate', 'progress'], watchEnd),
  ];
  derive();

  return {
    get streamType() {
      return streamType;
    },
    get targetLiveWindow() {
      return targetLiveWindow;
    },
    // Where the engine itself plays: the end of the window less the hold-back.
    get liveEdgeStart() {
      // NaN until the element can seek, so Video.js does not seek to the edge too early.
      if (streamType !== 'live' || element.seekable.length === 0) return Number.NaN;
      return live()?.edge ?? Number.NaN;
    },
    seekPastEdge(time) {
      const edge = streamType === 'live' ? (live()?.edge ?? null) : null;
      if (edge === null || time <= edge) return false;
      live()?.seekToEdge();
      return true;
    },
    sync: derive,
    dispose() {
      for (const off of offs) off();
    },
  };
}
