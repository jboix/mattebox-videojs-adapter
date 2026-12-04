// Video renditions: the engine's offer as `videoRenditions`, and a pick as a pin.
import type { MediaVideoRenditionCapability, MediaVideoTrackCapability } from '@videojs/media';
import type { Mattebox, Rendition } from 'mattebox';

import type { Bridge } from './bridge.js';
import { deepEqual, listen } from './utils.js';

type Host = MediaVideoTrackCapability & MediaVideoRenditionCapability;

// The engine has no event for a pin, a release or a change of the playing
// rendition, so the flags are read again on these element events.
const CLOCK = ['timeupdate', 'resize', 'seeked', 'playing'] as const;

/**
 * Orders renditions from the lowest bitrate to the highest, as the quality
 * menu of Video.js lists them for its own engines. Equal bitrates go from
 * the smallest picture to the largest.
 */
export function sortRenditions<T extends Pick<Rendition, 'bitrate' | 'width' | 'height'>>(
  renditions: readonly T[],
): T[] {
  const area = (rendition: T): number => (rendition.width ?? 0) * (rendition.height ?? 0);
  return [...renditions].sort((a, b) => a.bitrate - b.bitrate || area(a) - area(b));
}

export function bridgeRenditions(host: Host, engine: Mattebox, element: HTMLMediaElement): Bridge {
  /** The ids of the renditions in the list. */
  let listed: string[] = [];

  function clear(): void {
    for (const track of [...host.videoTracks]) host.removeVideoTrack(track);
  }

  function flags(): void {
    const { pinned } = engine.quality;
    // `playing` is what the viewer sees. `active` is what the engine appends, known earlier.
    const playing = (engine.quality.playing ?? engine.quality.active)?.id;
    for (const rendition of host.videoRenditions) {
      rendition.selected = rendition.id === pinned;
      rendition.active = rendition.id === playing;
    }
  }

  function list(): void {
    // `selectable` is what the engine tells a quality menu to offer.
    const offer = sortRenditions(engine.quality.selectable);
    const ids = offer.map((rendition) => rendition.id);
    if (!deepEqual(ids, listed)) {
      listed = ids;
      clear();
      if (offer.length > 0) {
        // Renditions belong to a video track. Selecting it puts them in `videoRenditions`.
        const track = host.addVideoTrack('main');
        track.selected = true;
        for (const { id, width, height, codecs, bitrate, frameRate } of offer) {
          track.addRendition('', width, height, codecs ?? undefined, bitrate, frameRate).id = id;
        }
      }
    }
    flags();
  }

  // The quality menu sets `selectedIndex`: -1 for automatic, else the pick.
  function pick(): void {
    const id = host.videoRenditions[host.videoRenditions.selectedIndex]?.id ?? null;
    if (id === engine.quality.pinned) return;
    if (id === null) engine.quality.auto();
    else engine.quality.pin(id);
    flags();
  }

  const offs = [
    engine.on('tracks:changed', list),
    engine.on('tracks:selected', list),
    engine.on('quality:pin-unsatisfiable', flags),
    engine.on('quality:constraints-unsatisfiable', list),
    listen(element, CLOCK, flags),
    listen(host.videoRenditions, ['change'], pick),
  ];
  list();

  return {
    sync: list,
    dispose() {
      for (const off of offs) off();
      clear();
    },
  };
}
