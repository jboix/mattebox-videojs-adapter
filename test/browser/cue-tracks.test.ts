import '@videojs/html/video/player';
import dual from 'mattebox/presets/dual';
import chapters from 'mattebox/stages/chapters';
import thumbnails from 'mattebox/stages/thumbnails';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineMatteboxVideo } from '../../src/html/index.js';
import { flavor, mount, type Page, STREAMS, unmountAll, until } from './helpers.js';

const TAG = 'mattebox-extras';
/** `master.m3u8` with three chapters, and an image track of twelve tiles of four seconds. */
const EXTRAS = `/streams/${flavor}/master-extras.m3u8`;

interface Cue {
  startTime: number;
  endTime: number;
  text: string;
}

/** The fields of the Video.js player store these tests read. */
interface CueState {
  chaptersCues: Cue[];
  thumbnailsTrack: { cues: Cue[] } | null;
}

const cues = (page: Page): CueState => page.state as unknown as CueState;

beforeAll(() => {
  defineMatteboxVideo({
    tag: TAG,
    stages: () => dual.stages({ stages: [chapters(), thumbnails()] }),
  });
});
afterEach(unmountAll);

it('gives Video.js the chapters of the manifest', async () => {
  const page = mount(`src="${EXTRAS}"`, { tag: TAG });
  await until(() => cues(page).chaptersCues.length === 3, 'three chapters');
  // The last chapter has no duration in the document. It ends with the stream.
  await until(() => cues(page).chaptersCues[2]?.endTime === page.video.duration, 'the last end');
  expect(cues(page).chaptersCues.map((cue) => [cue.startTime, cue.endTime, cue.text])).toEqual([
    [0, 16, 'Opening'],
    [16, 32, 'Middle'],
    [32, page.video.duration, 'Ending'],
  ]);
});

it('gives Video.js the scrub images of the manifest', async () => {
  const page = mount(`src="${EXTRAS}"`, { tag: TAG });
  await until(() => cues(page).thumbnailsTrack?.cues.length === 12, 'twelve scrub images');
  const tiles = cues(page).thumbnailsTrack?.cues ?? [];
  const sheet = (number: number): string =>
    new URL(`/streams/${flavor}/thumbs-${number}.jpg`, location.href).href;
  expect([tiles[0]?.startTime, tiles[0]?.endTime]).toEqual([0, 4]);
  expect(tiles[0]?.text).toBe(`${sheet(1)}#xywh=0,0,160,90`);
  // The fourth tile starts the second row of a sheet of three columns.
  expect(tiles[3]?.text).toBe(`${sheet(1)}#xywh=0,90,160,90`);
  expect(tiles[6]?.text).toBe(`${sheet(2)}#xywh=0,0,160,90`);
  expect(tiles[11]?.endTime).toBe(48);
});

it('lists neither track for the next stream when it has no chapters and no images', async () => {
  const page = mount(`src="${EXTRAS}"`, { tag: TAG });
  await until(() => cues(page).chaptersCues.length === 3, 'three chapters');
  await until(() => cues(page).thumbnailsTrack !== null, 'the scrub images');

  page.media.src = STREAMS.hls;
  await until(() => cues(page).chaptersCues.length === 0, 'no chapters');
  await until(() => cues(page).thumbnailsTrack === null, 'no scrub images');
  const kinds = [...page.media.textTracks].map((track) => track.kind);
  expect(kinds).not.toContain('chapters');
  expect(kinds).not.toContain('metadata');
});

it('leaves a chapters track of the page before the one of the manifest', async () => {
  const file = `data:text/vtt,${encodeURIComponent('WEBVTT\n\n00:00.000 --> 00:10.000\nFrom the page\n')}`;
  const page = mount(`src="${EXTRAS}"`, {
    tag: TAG,
    children: `<track kind="chapters" src="${file}" default>`,
  });
  await until(
    () => [...page.media.textTracks].filter((track) => track.kind === 'chapters').length === 2,
    'both chapters tracks',
  );
  // Video.js reads the first chapters track.
  await until(
    () => cues(page).chaptersCues[0]?.text === 'From the page',
    'the chapter of the page',
  );
  expect(cues(page).chaptersCues).toHaveLength(1);
});
