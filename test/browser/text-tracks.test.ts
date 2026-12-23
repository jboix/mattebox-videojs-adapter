import '@videojs/html/video/player';
import type { Mattebox } from 'mattebox';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { createTextTrackView } from '../../src/text-tracks.js';
import {
  bareVideo,
  defineOnce,
  flavor,
  mount,
  type Page,
  ready,
  STREAMS,
  unmountAll,
  until,
} from './helpers.js';

beforeAll(defineOnce);
afterEach(unmountAll);

const listed = (page: Page): string[][] =>
  page.state.textTrackList.map((track) => [track.kind, track.label, track.language]);
const showing = (page: Page): string | null =>
  page.state.textTrackList.find((track) => track.mode === 'showing')?.id ?? null;
const engineText = (page: Page): string | null => page.engine.tracks.active('text')?.id ?? null;

it('lists the subtitles with the names and languages of the manifest, in its order', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await until(() => page.state.textTrackList.length === 3, 'three subtitle tracks in the store');
  expect(listed(page)).toEqual([
    ['subtitles', 'English', 'en'],
    ['subtitles', 'Français', 'fr'],
    ['subtitles', 'Deutsch', 'de'],
  ]);
  expect(page.state.textTrackList.map((track) => track.id)).toEqual([
    'subs:English',
    'subs:Français',
    'subs:Deutsch',
  ]);
});

it('selects in the engine the track the player selects, and its cues show', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await page.state.play();
  await until(() => page.state.textTrackList.length === 3, 'three subtitle tracks in the store');
  page.state.selectSubtitlesTrack('subs:Deutsch');
  await until(() => engineText(page) === 'subs:Deutsch', 'the engine to select the German track');
  const cue = await until(() => {
    const track = [...page.video.textTracks].find((each) => each.mode === 'showing');
    const active = track?.activeCues?.[0] as VTTCue | undefined;
    return active?.text;
  }, 'a cue on the showing native track');
  expect(cue).toMatch(/^cue \d+$/);
  expect(showing(page)).toBe('subs:Deutsch');
});

it('deselects in the engine when the player turns the subtitles off', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await until(() => page.state.textTrackList.length === 3, 'three subtitle tracks in the store');
  page.state.selectSubtitlesTrack('subs:English');
  await until(() => engineText(page) === 'subs:English', 'the engine to select the English track');
  page.state.selectSubtitlesTrack(null);
  await until(() => engineText(page) === null, 'the engine to deselect the text track');
  expect(showing(page)).toBeNull();
});

it('shows a track selected or deselected on the engine', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await until(() => page.state.textTrackList.length === 3, 'three subtitle tracks in the store');
  page.engine.tracks.select('subs:Français');
  await until(() => showing(page) === 'subs:Français', 'the store to show the French track');
  page.engine.tracks.deselect('text');
  await until(() => showing(page) === null, 'the store to show no track');
});

it('lists only the tracks of the new source after a source change', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await until(() => page.state.textTrackList.length === 3, 'three subtitle tracks in the store');
  page.media.src = STREAMS.short;
  await until(
    () => page.video.readyState >= 2 && page.state.textTrackList.length === 1,
    'one subtitle track in the store',
  );
  expect(listed(page)).toEqual([['subtitles', 'English', 'en']]);
  // The engine took the native tracks of the first source off the element.
  expect([...page.video.textTracks].map((track) => track.label)).toEqual(['mattebox:subs:English']);
});

it('leaves out forced tracks and reports a track for the hard of hearing as captions', async () => {
  const page = mount(`src="${STREAMS.accessibility}"`);
  await ready(page);
  await until(() => page.state.textTrackList.length > 0, 'subtitle tracks in the store');
  const forced = page.engine.tracks.available.filter((track) => track.forced === true);
  expect(forced.map((track) => track.name)).toEqual(['English forced', 'French forced']);
  expect(listed(page)).toEqual([
    ['subtitles', 'English', 'en'],
    ['captions', 'English (SDH)', 'en'],
  ]);
});

it('passes a track the engine did not create through unchanged', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  const own = page.video.addTextTrack('metadata', 'page data', 'en');
  await until(
    () => [...page.media.textTracks].some((track) => track.label === 'page data'),
    'the track of the page in the list',
  );
  expect([...page.media.textTracks].at(-1)).toBe(own);
});

it('lists a track element of the page after the subtitles of the stream', async () => {
  const storyboard = `/streams/${flavor}/seg-sub-000.vtt`;
  const page = mount(`src="${STREAMS.short}"`, {
    children: `<track kind="metadata" label="thumbnails" src="${storyboard}" default>`,
  });
  await ready(page);
  await until(() => page.media.textTracks.length === 2, 'two tracks in the list');
  expect([...page.media.textTracks].map((track) => [track.kind, track.label])).toEqual([
    ['subtitles', 'English'],
    ['metadata', 'thumbnails'],
  ]);
  // The store lists it too, which is where the time slider of Video.js finds a storyboard.
  expect(page.state.textTrackList.map((track) => track.label)).toContain('thumbnails');
  // The track loads its file: a `default` metadata track is hidden, not disabled.
  const storyboardTrack = [...page.media.textTracks].at(-1);
  await until(() => (storyboardTrack?.cues?.length ?? 0) > 0, 'the cues of the track element');
});

it('returns one list object, before and after a source change', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  const list = page.media.textTracks;
  await ready(page);
  page.media.src = STREAMS.short;
  await until(() => page.state.textTrackList.length === 1, 'one subtitle track in the store');
  expect(page.media.textTracks).toBe(list);
  expect(list.length).toBe(1);
  expect(list.getTrackById('subs:English')?.label).toBe('English');
  expect(list[0]?.language).toBe('en');
});

it('numbers two subtitle tracks that have no name and no language', () => {
  // No test stream has such tracks, so a stand-in gives the view the tracks
  // of the engine, and the video gets the native tracks the engine would add.
  const tracks = [
    { id: 'first', contentType: 'text' },
    { id: 'named', contentType: 'text', name: 'English', lang: 'en' },
    { id: 'second', contentType: 'text' },
  ];
  const engine = {
    tracks: { available: tracks, selectable: () => true },
    on: () => () => {},
  } as unknown as Mattebox;
  const video = bareVideo();
  for (const { id } of tracks) video.addTextTrack('subtitles', `mattebox:${id}`);
  const view = createTextTrackView();
  view.bind(engine, video);
  expect([...view.list].map((track) => [track.id, track.label])).toEqual([
    ['first', '1'],
    ['named', 'English'],
    ['second', '2'],
  ]);

  // One such track has an empty label, and the menu of Video.js writes its own word.
  tracks.pop();
  expect([...view.list].map((track) => track.label)).toEqual(['', 'English']);
  view.unbind();
});
