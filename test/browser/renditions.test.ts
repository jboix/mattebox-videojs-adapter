import '@videojs/html/video/player';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineOnce, mount, ready, STREAMS, unmountAll, until } from './helpers.js';

beforeAll(defineOnce);
afterEach(unmountAll);

const selected = (page: ReturnType<typeof mount>): string | null =>
  page.state.videoRenditionList.find((rendition) => rendition.selected)?.id ?? null;

it('lists the renditions of the stream with their height and bitrate', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  expect(
    page.state.videoRenditionList.map((rendition) => [
      rendition.id,
      rendition.height,
      rendition.bitrate,
    ]),
  ).toEqual([
    ['v-150000', 180, 150_000],
    ['v-300000', 270, 300_000],
    ['v-600000', 360, 600_000],
  ]);
  // No rendition is selected while the engine chooses.
  expect(selected(page)).toBeNull();
});

it('lists the lowest bitrate first when the manifest lists the highest first', async () => {
  const page = mount(`src="${STREAMS.short}"`);
  await ready(page);
  expect(page.state.videoRenditionList.map((rendition) => rendition.height)).toEqual([180, 360]);
});

it('pins the rendition the player selects, and the active rendition follows playback', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await page.state.play();
  page.state.selectVideoRendition('v-150000');
  await until(() => page.engine.quality.pinned === 'v-150000', 'the engine to pin v-150000');
  expect(selected(page)).toBe('v-150000');
  await until(
    () =>
      page.engine.quality.playing?.id === 'v-150000' &&
      page.state.activeVideoRendition?.id === 'v-150000' &&
      page.video.videoHeight === 180,
    'the 180p rendition to play and show as active',
    40_000,
  );
});

it('releases the pin when the player selects automatic quality', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  page.state.selectVideoRendition('v-300000');
  await until(() => page.engine.quality.pinned === 'v-300000', 'the engine to pin v-300000');
  page.state.selectVideoRendition('auto');
  await until(() => page.engine.quality.pinned === null, 'the engine to release the pin');
  expect(selected(page)).toBeNull();
});

it('shows a pin made on the engine as the selected rendition', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await page.state.play();
  page.engine.quality.pin('v-300000');
  await until(() => selected(page) === 'v-300000', 'the store to show v-300000 as selected');
  page.engine.quality.auto();
  await until(() => selected(page) === null, 'the store to show no selected rendition');
});
