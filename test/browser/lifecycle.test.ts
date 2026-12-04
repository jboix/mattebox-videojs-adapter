import '@videojs/html/video/player';
import { mattebox } from 'mattebox';
import dual from 'mattebox/presets/dual';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { createMatteboxAdapter, MatteboxAdapter } from '../../src/index.js';
import {
  bareVideo,
  counting,
  defineOnce,
  mount,
  ready,
  record,
  STREAMS,
  sleep,
  unmountAll,
  until,
} from './helpers.js';

const Adapter = createMatteboxAdapter({ stages: () => dual.stages() });
const adapters: MatteboxAdapter[] = [];

function adapter(): MatteboxAdapter {
  const created = new Adapter();
  adapters.push(created);
  return created;
}

/** Whether another engine can take the element now. An element an engine holds refuses. */
async function isFree(video: HTMLVideoElement): Promise<boolean> {
  const other = mattebox({ stages: [] });
  try {
    await other.attach(video);
    return true;
  } catch {
    return false;
  } finally {
    await other.detach();
  }
}

const hasData = (video: HTMLVideoElement): Promise<boolean> =>
  until(() => video.readyState >= 2, 'the video to have data');

beforeAll(defineOnce);
afterEach(async () => {
  for (const each of adapters.splice(0)) each.destroy();
  await unmountAll();
});

it('loads once when the source changes twice in one task', async () => {
  const video = bareVideo();
  const media = adapter();
  media.attach(video);
  await until(() => media.engine !== null, 'the adapter to build its engine');
  await sleep(100);
  const loads = record(media, ['loadstart']);
  media.src = STREAMS.short;
  media.source = { src: STREAMS.hls };
  await hasData(video);
  await sleep(200);
  expect(loads).toEqual(['loadstart']);
  expect(media.videoRenditions.length).toBe(3);
});

it('builds no engine before the attach, and loads a src set before it', async () => {
  const video = bareVideo();
  const media = adapter();
  media.src = STREAMS.hls;
  expect(media.engine).toBeNull();
  media.attach(video);
  await hasData(video);
  expect(media.videoRenditions.length).toBe(3);
});

it('leaves the element free after a detach during a pending attach', async () => {
  const video = bareVideo();
  const media = adapter();
  media.src = STREAMS.hls;
  media.attach(video);
  media.detach();
  await sleep(300);
  expect(video.readyState).toBe(0);
  expect(await isFree(video)).toBe(true);
});

it('plays on the last element after attach, detach and attach to another', async () => {
  const first = bareVideo();
  const second = bareVideo();
  const media = adapter();
  media.src = STREAMS.hls;
  media.attach(first);
  media.detach();
  media.attach(second);
  await hasData(second);
  expect(first.readyState).toBe(0);
  expect(await isFree(first)).toBe(true);
});

it('frees the element one microtask after the detach', async () => {
  const video = bareVideo();
  const media = adapter();
  media.src = STREAMS.hls;
  media.attach(video);
  await hasData(video);
  const engine = media.engine;

  media.detach();
  // The lists empty inside the detach. The engine lets go one microtask later.
  expect(media.videoRenditions.length).toBe(0);
  expect(media.audioTracks.length).toBe(0);
  await Promise.resolve();
  expect(await isFree(video)).toBe(true);
  // A detach keeps the engine for the next attach.
  expect(media.engine).toBe(engine);
});

it('keeps the element and its source when it is detached and attached in one task', async () => {
  const video = bareVideo();
  const media = adapter();
  const manifest = counting(STREAMS.hls);
  media.src = manifest.url;
  media.attach(video);
  await hasData(video);
  const engine = media.engine;
  const loads = record(media, ['emptied', 'loadstart']);
  const emptied = record(video, ['emptied']);

  media.detach();
  media.attach(video);
  await sleep(300);
  expect(loads).toEqual([]);
  expect(emptied).toEqual([]);
  expect(video.readyState).toBeGreaterThanOrEqual(2);
  expect(await manifest.calls()).toBe(1);
  expect(media.engine).toBe(engine);
  // The lists are read again from the engine that kept playing.
  expect(media.videoRenditions.length).toBe(3);
  expect(media.audioTracks.length).toBe(2);
});

it('hands the element to another adapter in the task of the detach', async () => {
  const video = bareVideo();
  const first = adapter();
  first.src = STREAMS.hls;
  first.attach(video);
  await hasData(video);

  // The source is set first, so the second adapter runs before the first one lets go.
  const second = adapter();
  second.src = STREAMS.short;
  first.detach();
  second.attach(video);
  await until(() => second.videoRenditions.length === 2, 'the lists of the second adapter');
  await hasData(video);
  expect(second.error).toBeNull();
  expect(first.error).toBeNull();
  expect(first.videoRenditions.length).toBe(0);
  second.detach();
  await Promise.resolve();
  expect(await isFree(video)).toBe(true);
});

it('plays again on the same element after a detach', async () => {
  const video = bareVideo();
  const media = adapter();
  media.src = STREAMS.hls;
  media.attach(video);
  await hasData(video);
  const engine = media.engine;
  media.detach();
  await sleep(100);
  media.attach(video);
  await hasData(video);
  expect(media.engine).toBe(engine);
  expect(media.videoRenditions.length).toBe(3);
});

it('drops the engine and releases the element on destroy', async () => {
  const video = bareVideo();
  const media = adapter();
  media.src = STREAMS.hls;
  media.attach(video);
  await hasData(video);

  media.destroy();
  expect(media.engine).toBeNull();
  await until(() => video.readyState === 0, 'the element to empty');
  expect(await isFree(video)).toBe(true);
});

it('reports an error when the adapter class has no stages', async () => {
  const video = bareVideo();
  const media = new MatteboxAdapter();
  adapters.push(media);
  media.src = STREAMS.hls;
  media.attach(video);
  const error = await until(() => media.error, 'an error on the adapter');
  expect(error.message).toContain('createMatteboxAdapter');
  expect(media.engine).toBeNull();
});

it('destroys the adapter when the element leaves the page', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  const { media, video } = page;
  media.remove();
  await until(() => media.engine === null, 'the engine to be dropped');
  await until(() => video.readyState === 0, 'the inner video to empty');
  expect(page.state.videoRenditionList.length).toBe(0);
});

it('keeps playing when the element moves in the page within one task', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  const { media } = page;
  const engine = page.engine;
  const parent = media.parentElement as HTMLElement;
  media.remove();
  parent.append(media);
  await sleep(500);
  expect(media.engine).toBe(engine);
  await ready(page);
  expect(page.state.videoRenditionList.length).toBe(3);
});
