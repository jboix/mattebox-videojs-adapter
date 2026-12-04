import '@videojs/html/video/player';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineOnce, mount, ready, record, STREAMS, sleep, unmountAll, until } from './helpers.js';

beforeAll(defineOnce);
afterEach(unmountAll);

const LOAD_EVENTS = ['sourcechange', 'emptied', 'loadstart'];

it('loads a new src in the same engine and rebuilds the lists', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await until(() => page.state.textTrackList.length === 3, 'three subtitle tracks in the store');
  const engine = page.engine;
  const events = record(page.media, LOAD_EVENTS);

  page.media.src = STREAMS.short;
  await until(
    () => page.video.readyState >= 2 && page.state.textTrackList.length === 1,
    'the lists of the second source',
  );
  expect(page.engine).toBe(engine);
  expect(events).toEqual(['sourcechange', 'emptied', 'loadstart']);
  expect(page.state.videoRenditionList.length).toBe(2);
  expect(page.state.audioTrackList.length).toBe(1);

  await page.state.play();
  await until(() => page.state.currentTime > 1, 'the second source to play');
});

it('loads a new src attribute', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  page.media.setAttribute('src', STREAMS.short);
  await until(() => page.state.videoRenditionList.length === 2, 'the lists of the second source');
  expect(page.media.src).toBe(STREAMS.short);
  // The engine feeds the inner video through Media Source. It gets no `src` attribute.
  expect(page.video.getAttribute('src')?.startsWith('blob:') ?? true).toBe(true);
});

it('announces one load when src and source are set in the task of the attach', async () => {
  const page = mount('');
  const events = record(page.media, LOAD_EVENTS);
  page.media.src = STREAMS.short;
  page.media.source = { src: STREAMS.hls };
  await ready(page);
  await sleep(200);
  expect(events.filter((type) => type === 'loadstart')).toEqual(['loadstart']);
  expect(page.state.videoRenditionList.length).toBe(3);
});

it('starts at the position the source names', async () => {
  const page = mount('');
  page.media.source = { src: STREAMS.hls, start: 21 };
  await ready(page);
  expect(page.video.currentTime).toBeGreaterThanOrEqual(20.5);
  expect(page.video.currentTime).toBeLessThan(24);
});

it('builds a new engine for new engine options, and keeps it for equal ones', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  const first = page.engine;

  page.media.source = {
    src: STREAMS.hls,
    engine: { mattebox: { config: { bufferGoalSeconds: 8 } } },
  };
  await until(
    () => page.media.engine !== null && page.media.engine !== first && page.video.readyState >= 2,
    'a second engine to load the source',
  );
  const second = page.engine;
  expect(second.stats.snapshot().scheduling.bufferGoal).toBe(8);
  expect(page.state.videoRenditionList.length).toBe(3);

  // An equal options object in a new source is the same engine.
  page.media.source = {
    src: STREAMS.short,
    engine: { mattebox: { config: { bufferGoalSeconds: 8 } } },
  };
  await until(() => page.state.videoRenditionList.length === 2, 'the lists of the second source');
  expect(page.engine).toBe(second);
});

it('keeps the other fields of source when src is set', async () => {
  const page = mount('');
  page.media.source = { src: STREAMS.hls, start: 21 };
  page.media.src = STREAMS.short;
  expect(page.media.source).toEqual({ src: STREAMS.short, start: 21 });
  expect(page.media.src).toBe(STREAMS.short);
  await ready(page);
  expect(page.video.currentTime).toBeGreaterThanOrEqual(20.5);
});

it('unloads when src is cleared', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  page.media.src = '';
  await until(() => page.state.videoRenditionList.length === 0, 'the rendition list to empty');
  expect(page.media.source).toBeNull();
  expect(page.state.audioTrackList.length).toBe(0);
  expect(page.engine.stats.snapshot().presentation).toBeNull();
});

it('loads the current source again on load()', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await page.state.play();
  await until(() => page.video.currentTime > 1, 'playback to pass 1 s');
  const events = record(page.media, LOAD_EVENTS);
  page.media.load();
  await until(() => events.includes('loadstart'), 'a loadstart');
  await until(
    () => page.video.readyState >= 2 && page.video.currentTime < 1,
    'the source to load again from the start',
  );
  expect(events).toEqual(['emptied', 'loadstart']);
});
