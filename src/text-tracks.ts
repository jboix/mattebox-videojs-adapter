// Text tracks: the element's native tracks under the manifest's names and languages.
//
// The engine labels each native subtitle track `mattebox:<trackId>` and gives
// it no language, and a native track cannot be removed. This module presents
// the same native tracks to Video.js with the name, language and kind of the
// engine's track. It leaves out the tracks a captions menu must not list, and
// it passes every other track through (a `<track>` child, CC1, metadata).
//
// Nothing else in the package knows the engine's label format. If the engine
// names its native tracks itself one day, this module is the one to remove.
import { isSdh, type Mattebox, type Track } from 'mattebox';

import { isEmptyCueTrack } from './cue-tracks.js';
import { menuLabel } from './labels.js';
import { listen } from './utils.js';

const PREFIX = 'mattebox:';
const LIST_EVENTS = ['addtrack', 'removetrack', 'change'] as const;

export interface TextTrackView {
  /** Stands in for the element's `textTracks`. One object for the adapter's life, empty while unbound. */
  readonly list: TextTrackList;
  bind(engine: Mattebox, element: HTMLMediaElement): void;
  unbind(): void;
  /** Tells the listeners to read the list again. The engine has no event for an unload or a failed load. */
  sync(): void;
}

/** Reads a member of a native object. Its getters and methods need the native object as `this`. */
function read(target: object, key: string | symbol): unknown {
  const value = Reflect.get(target, key, target);
  return typeof value === 'function' ? value.bind(target) : value;
}

export function createTextTrackView(): TextTrackView {
  let engine: Mattebox | null = null;
  let native: TextTrackList | null = null;
  let offs: Array<() => void> = [];
  // One view per native track, so Video.js can compare tracks by identity.
  const views = new WeakMap<TextTrack, TextTrack>();

  function engineTracks(): Track[] {
    return engine?.tracks.available.filter((track) => track.contentType === 'text') ?? [];
  }

  /** The engine's tracks a captions menu lists. A forced track is never a menu entry. */
  function offered(): Track[] {
    return engineTracks().filter(
      (track) => track.forced !== true && engine?.tracks.selectable(track.id),
    );
  }

  function labelOf(id: string): string {
    const offer = offered();
    const track = offer.find((each) => each.id === id);
    return track === undefined ? '' : menuLabel(track, offer);
  }

  /** The id of the engine's track behind a native one, or null for a track the engine did not create. */
  function engineId(track: TextTrack): string | null {
    return track.label.startsWith(PREFIX) ? track.label.slice(PREFIX.length) : null;
  }

  function viewOf(track: TextTrack, id: string): TextTrack {
    let view = views.get(track);
    if (view === undefined) {
      const source = (): Track | undefined => engineTracks().find((each) => each.id === id);
      view = new Proxy(track, {
        get(target, key) {
          if (key === 'id') return id;
          if (key === 'label') return labelOf(id);
          if (key === 'language') return source()?.lang ?? '';
          if (key === 'kind') {
            const from = source();
            // Subtitles for the deaf and hard of hearing are captions to a menu.
            return from !== undefined && isSdh(from) ? 'captions' : target.kind;
          }
          return read(target, key);
        },
        set(target, key, value) {
          // `mode` is the one member Video.js writes. It goes to the native track.
          return Reflect.set(target, key, value, target);
        },
      });
      views.set(track, view);
    }
    return view;
  }

  function tracks(): TextTrack[] {
    if (native === null || engine === null) return [];
    const mine = new Map<string, TextTrack>();
    const others: TextTrack[] = [];
    for (const track of native) {
      const id = engineId(track);
      if (id !== null) mine.set(id, track);
      // A chapters or thumbnails track of the adapter stays on the element when it is empty.
      else if (!isEmptyCueTrack(track)) others.push(track);
    }
    const listed: TextTrack[] = [];
    // Manifest order. A native track left by an earlier source has no engine
    // track now, so it is not listed.
    for (const track of offered()) {
      const held = mine.get(track.id);
      if (held !== undefined) listed.push(viewOf(held, track.id));
    }
    return [...listed, ...others];
  }

  const target = new EventTarget();
  Object.defineProperties(target, {
    length: { get: () => tracks().length },
    getTrackById: { value: (id: string) => tracks().find((track) => track.id === id) ?? null },
    [Symbol.iterator]: { value: () => tracks()[Symbol.iterator]() },
  });
  const list = new Proxy(target, {
    get(held, key) {
      if (typeof key === 'string' && /^\d+$/.test(key)) return tracks()[Number(key)];
      // The members defined above are plain. The inherited ones need the real target as `this`.
      return Object.hasOwn(held, key) ? Reflect.get(held, key, held) : read(held, key);
    },
  }) as unknown as TextTrackList;

  const forward = (event: Event): void => {
    target.dispatchEvent(new Event(event.type));
  };
  // A new source renames and hides tracks, and the native list fires no event for that.
  const sync = (): void => {
    target.dispatchEvent(new Event('change'));
  };

  function unbind(): void {
    for (const off of offs) off();
    offs = [];
    native = null;
    engine = null;
    sync();
  }

  return {
    list,
    sync,
    unbind,
    bind(nextEngine, element) {
      unbind();
      engine = nextEngine;
      native = element.textTracks;
      offs = [listen(native, LIST_EVENTS, forward), engine.on('tracks:changed', sync)];
      sync();
    },
  };
}
