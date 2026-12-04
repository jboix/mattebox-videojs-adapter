// Chapters and scrub images of the manifest, as the text tracks Video.js reads them from.
//
// Video.js takes chapters from a `chapters` track and scrub images from a
// `metadata` track labelled `thumbnails`, whose cues name an image and a
// rectangle in it. The engine has both as lists, from its `chapters` and
// `thumbnails` stages. This module writes each list into a track of the element.
import type { Mattebox } from 'mattebox';
// The type import also declares `engine.chapters`.
import type { ChaptersApi } from 'mattebox/stages/chapters';
import type { ThumbnailsApi } from 'mattebox/stages/thumbnails';

import type { Bridge } from './bridge.js';
import { deepEqual, listen } from './utils.js';

/** One cue, as data. */
export interface CueData {
  start: number;
  end: number;
  text: string;
}

type Chapter = ChaptersApi['all'][number];
type Thumbnail = ThumbnailsApi['all'][number];

// The engine has no event for a change of its scrub images. An HLS image
// playlist arrives after the manifest, so the list is read again on these.
const ENGINE_EVENTS = ['tracks:changed', 'tracks:selected', 'chapters:changed'] as const;
const ELEMENT_EVENTS = ['loadedmetadata', 'durationchange', 'progress'] as const;

/** The tracks this module added. A track cannot be removed, so each one stays on its element. */
const owned = new WeakSet<TextTrack>();

/** Whether a track of this module has no cue. The text track view leaves such a track out. */
export function isEmptyCueTrack(track: TextTrack): boolean {
  return owned.has(track) && (track.cues?.length ?? 0) === 0;
}

/** The chapters as cues. A chapter without a title has an empty text. */
export function chapterCues(chapters: readonly Chapter[]): CueData[] {
  return chapters.map(({ start, end, title }) => ({ start, end, text: title }));
}

/** The scrub images as cues: the URL of the sheet, and the rectangle of the tile as a media fragment. */
export function thumbnailCues(tiles: readonly Thumbnail[]): CueData[] {
  return tiles.map(({ start, end, url, x, y, width, height }) => ({
    start,
    end,
    text: `${url}#xywh=${[x, y, width, height].map(Math.round).join(',')}`,
  }));
}

/**
 * Returns a function that makes the cues of one track of the element equal to
 * a list, and returns whether the track changed. The track is added at the
 * first cue. An earlier adapter of the same element may have added it already.
 */
function cueWriter(
  element: HTMLMediaElement,
  kind: TextTrackKind,
  label: string,
): (cues: CueData[]) => boolean {
  const mine = (track: TextTrack): boolean =>
    owned.has(track) && track.kind === kind && track.label === label;
  let track = [...element.textTracks].find(mine) ?? null;
  let written: CueData[] | null = null;

  return (cues) => {
    if (deepEqual(cues, written)) return false;
    written = cues;
    if (track === null) {
      if (cues.length === 0) return false;
      track = element.addTextTrack(kind, label);
      owned.add(track);
    }
    // A disabled track has no cue list to read.
    track.mode = 'hidden';
    for (const cue of [...(track.cues ?? [])]) track.removeCue(cue);
    for (const { start, end, text } of cues) {
      // A chapter that runs to the end of a stream of unknown length has no end yet.
      track.addCue(new VTTCue(start, Number.isFinite(end) ? end : Number.MAX_VALUE, text));
    }
    return true;
  };
}

/**
 * Keeps the two tracks at what the engine has. `changed` runs after a track
 * changed, so the text track view can tell Video.js.
 */
export function bridgeCueTracks(
  engine: Mattebox,
  element: HTMLMediaElement,
  changed: () => void,
): Bridge {
  const writeChapters = cueWriter(element, 'chapters', '');
  const writeThumbnails = cueWriter(element, 'metadata', 'thumbnails');
  // The engine's types declare no `engine.thumbnails`.
  const thumbnails = (): ThumbnailsApi | undefined =>
    (engine as { thumbnails?: ThumbnailsApi }).thumbnails;

  function write(chapters: CueData[], tiles: CueData[]): void {
    const wrote = [writeChapters(chapters), writeThumbnails(tiles)];
    if (wrote.includes(true)) changed();
  }

  function sync(): void {
    write(chapterCues(engine.chapters?.all ?? []), thumbnailCues(thumbnails()?.all ?? []));
  }

  const offs = [
    ...ENGINE_EVENTS.map((event) => engine.on(event, sync)),
    listen(element, ELEMENT_EVENTS, sync),
  ];
  sync();

  return {
    sync,
    dispose() {
      for (const off of offs) off();
      write([], []);
    },
  };
}
