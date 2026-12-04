import '@videojs/html/video/player';
import { afterEach, beforeAll, expect, it } from 'vitest';

import {
  defineOnce,
  mount,
  type Page,
  ready,
  STREAMS,
  sleep,
  unmountAll,
  until,
} from './helpers.js';

beforeAll(defineOnce);
afterEach(unmountAll);

/** The heights automatic quality may choose. The stream has 180, 270 and 360. */
const allowed = (page: Page): Array<number | undefined> =>
  page.engine.quality.allowed.map((rendition) => rendition.height).sort();

/** Sets the CSS width of the player. Its height follows at 16:9. */
function resize(page: Page, width: number): void {
  (page.player.parentElement as HTMLElement).style.width = `${width}px`;
}

/** The player at a width in device pixels, so the tests hold at any pixel ratio. */
function mountAt(devicePixels: number, source: object): Page {
  const page = mount('');
  resize(page, devicePixels / devicePixelRatio);
  page.media.source = { src: STREAMS.hls, ...source };
  return page;
}

it('stops automatic quality at maxAutoResolution, and the menu keeps every rendition', async () => {
  const page = mountAt(640, { maxAutoResolution: '270p' });
  await ready(page);
  await until(() => allowed(page).length === 2, 'two allowed renditions');
  expect(allowed(page)).toEqual([180, 270]);
  expect(page.state.videoRenditionList.map((rendition) => rendition.height)).toEqual([
    180, 270, 360,
  ]);
});

it('applies a new maxAutoResolution without a load', async () => {
  const page = mountAt(640, {});
  await ready(page);
  const loads: string[] = [];
  page.media.addEventListener('loadstart', () => loads.push('loadstart'));
  page.media.source = { src: STREAMS.hls, maxAutoResolution: '270p' };
  await until(() => allowed(page).length === 2, 'two allowed renditions');
  page.media.source = { src: STREAMS.hls };
  await until(() => allowed(page).length === 3, 'three allowed renditions');
  expect(loads).toEqual([]);
});

it('keeps the cap of a small element at 720p or more by default', async () => {
  const page = mountAt(320, {});
  await ready(page);
  // The engine's own stage has capped the height at 180 by now, and the adapter has lifted that.
  await sleep(300);
  expect(allowed(page)).toEqual([180, 270, 360]);
});

it('caps to the size of the element down to minAutoResolution, and follows a resize', async () => {
  const page = mountAt(320, { minAutoResolution: '270p' });
  await ready(page);
  await until(() => allowed(page).length === 2, 'two allowed renditions');
  expect(allowed(page)).toEqual([180, 270]);
  resize(page, 640 / devicePixelRatio);
  await until(() => allowed(page).length === 3, 'three allowed renditions');
  resize(page, 320 / devicePixelRatio);
  await until(() => allowed(page).length === 2, 'two allowed renditions again');
});

it('does not cap to the size of the element when capRenditionToPlayerSize is false', async () => {
  const page = mountAt(320, { minAutoResolution: '270p', capRenditionToPlayerSize: false });
  await ready(page);
  await sleep(300);
  expect(allowed(page)).toEqual([180, 270, 360]);
  // The engine's stage writes its cap again at a resize. The adapter removes it again.
  resize(page, 300 / devicePixelRatio);
  await sleep(300);
  expect(allowed(page)).toEqual([180, 270, 360]);
});
