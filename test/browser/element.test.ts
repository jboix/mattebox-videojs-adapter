import '@videojs/html/video/player';
import { getMediaEngineName } from '@videojs/media/dom';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineOnce, mount, ready, STREAMS, unmountAll, until } from './helpers.js';

beforeAll(defineOnce);
afterEach(unmountAll);

it('registers with the player around it and plays through the store', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await page.state.play();
  await until(() => page.state.currentTime > 1, 'the store time to pass 1 s');
  expect(page.state.paused).toBe(false);
  expect(page.state.duration).toBeCloseTo(48, 0);
});

it('plays a DASH manifest', async () => {
  const page = mount(`src="${STREAMS.dash}"`);
  await ready(page);
  await page.state.play();
  await until(() => page.state.currentTime > 1, 'the store time to pass 1 s');
  expect(page.state.videoRenditionList.map((rendition) => rendition.height)).toEqual([
    180, 270, 360,
  ]);
});

it('reports the engine name and exposes the engine', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  expect(getMediaEngineName(page.media)).toBe('mattebox');
  expect(typeof page.media.engine?.quality.pin).toBe('function');
  expect(page.media.engine).toBe(page.media.adapter.engine);
});
