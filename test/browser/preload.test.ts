import '@videojs/html/video/player';
import { afterEach, beforeAll, expect, it } from 'vitest';

import {
  counting,
  defineOnce,
  mount,
  ready,
  STREAMS,
  sleep,
  unmountAll,
  until,
} from './helpers.js';

beforeAll(defineOnce);
afterEach(unmountAll);

it('requests nothing with preload="none" until the player starts playback', async () => {
  const stream = counting(STREAMS.hls);
  const page = mount(`src="${stream.url}" preload="none"`);
  await sleep(500);
  expect(await stream.calls()).toBe(0);
  expect(page.video.readyState).toBe(0);
  // The source is the current one, as on a `<video>` that waits.
  expect(page.media.currentSrc).toContain(stream.url);

  await page.state.play();
  await until(() => page.video.currentTime > 0, 'playback');
  expect(await stream.calls()).toBe(1);
});

it('fetches the manifest alone with preload="metadata", and uses it when playback starts', async () => {
  const stream = counting(STREAMS.hls);
  const page = mount(`src="${stream.url}" preload="metadata"`);
  await sleep(600);
  expect(await stream.calls()).toBe(1);
  await sleep(300);
  expect(page.video.readyState).toBe(0);
  expect(page.video.buffered.length).toBe(0);

  await page.state.play();
  await until(() => page.video.currentTime > 0, 'playback');
  // The load took the manifest that was fetched ahead.
  expect(await stream.calls()).toBe(1);
});

it('loads a source at once when the element has autoplay', async () => {
  const page = mount(`src="${STREAMS.hls}" preload="none" autoplay`);
  await ready(page);
});

it('loads a held source when preload changes to auto', async () => {
  const page = mount(`src="${STREAMS.hls}" preload="none"`);
  await sleep(300);
  expect(page.video.readyState).toBe(0);
  page.media.preload = 'auto';
  await ready(page);
});

it('holds the next source too while the element is paused', async () => {
  const first = counting(STREAMS.hls);
  const second = counting(STREAMS.short);
  const page = mount(`src="${first.url}" preload="none"`);
  await sleep(200);
  page.media.src = second.url;
  await sleep(400);
  expect(await first.calls()).toBe(0);
  expect(await second.calls()).toBe(0);
  await page.state.play();
  await until(() => page.video.currentTime > 0, 'playback');
  expect(await first.calls()).toBe(0);
  expect(await second.calls()).toBe(1);
});
