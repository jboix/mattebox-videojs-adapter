import '@videojs/html/video/player';
import dual from 'mattebox/presets/dual';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { createMatteboxAdapter } from '../../src/index.js';
import {
  bareVideo,
  counting,
  defineOnce,
  mount,
  type Page,
  ready,
  record,
  STREAMS,
  sleep,
  unmountAll,
  until,
} from './helpers.js';

const HLS = 'application/vnd.apple.mpegurl';
const absolute = (url: string): string => new URL(url, document.baseURI).href;

function source(src: string, type?: string): HTMLSourceElement {
  const child = document.createElement('source');
  child.src = src;
  if (type !== undefined) child.type = type;
  return child;
}

/** The engine met no `<source>` and the page reports no error. */
function expectClean(page: Page): void {
  expect(page.video.querySelector('source')).toBeNull();
  expect(page.media.error).toBeNull();
  expect(page.state.error).toBeNull();
}

beforeAll(defineOnce);
afterEach(unmountAll);

it('plays the first source child the engine can play', async () => {
  const page = mount('', {
    children: `<source src="/streams/none/video.mp4" type="video/mp4">
      <source src="${STREAMS.hls}" type="${HLS}">
      <source src="${STREAMS.short}" type="${HLS}">`,
  });
  await ready(page);
  expect(page.state.videoRenditionList.length).toBe(3);
  expect(page.media.src).toBe('');
  expect(page.media.source).toBeNull();
  expect(page.media.currentSrc).toBe(absolute(STREAMS.hls));
  expectClean(page);
});

it('loads a source child without a type once, and the browser requests nothing itself', async () => {
  const manifest = counting(STREAMS.hls);
  const page = mount('', { children: `<source src="${manifest.url}">` });
  await ready(page);
  await sleep(300);
  expect(await manifest.calls()).toBe(1);
  expectClean(page);
});

it('plays a source child added after the element, and the browser requests nothing itself', async () => {
  const manifest = counting(STREAMS.hls);
  const page = mount('');
  await sleep(200);
  page.media.append(source(manifest.url));
  await ready(page);
  await sleep(300);
  expect(page.state.videoRenditionList.length).toBe(3);
  expect(await manifest.calls()).toBe(1);
  expectClean(page);
});

it('prefers the src attribute, and plays the source child when the attribute goes', async () => {
  const page = mount(`src="${STREAMS.short}"`, {
    children: `<source src="${STREAMS.hls}" type="${HLS}">`,
  });
  await ready(page);
  expect(page.state.videoRenditionList.length).toBe(2);
  expect(page.media.currentSrc).toBe(absolute(STREAMS.short));
  expectClean(page);

  page.media.removeAttribute('src');
  await until(() => page.state.videoRenditionList.length === 3, 'the lists of the source child');
  expect(page.media.currentSrc).toBe(absolute(STREAMS.hls));
  expectClean(page);
});

it('prefers the source property to the source children', async () => {
  const page = mount('', { children: `<source src="${STREAMS.hls}" type="${HLS}">` });
  page.media.source = { src: STREAMS.short };
  await ready(page);
  await sleep(200);
  expect(page.state.videoRenditionList.length).toBe(2);
  expectClean(page);
});

it('starts a source child at the start position of a source that has no URL', async () => {
  const page = mount('', { children: `<source src="${STREAMS.hls}" type="${HLS}">` });
  page.media.source = { start: 21 };
  await ready(page);
  expect(page.video.currentTime).toBeGreaterThanOrEqual(20.5);
  expect(page.media.currentSrc).toBe(absolute(STREAMS.hls));
  expectClean(page);
});

it('keeps its choice when the children change, and chooses again at load()', async () => {
  const page = mount('', { children: `<source src="${STREAMS.hls}" type="${HLS}">` });
  await ready(page);
  const loads = record(page.media.adapter, ['loadstart']);
  const child = page.media.querySelector('source') as HTMLSourceElement;

  child.src = STREAMS.short;
  page.media.prepend(source('/streams/none/video.mp4', 'video/mp4'));
  await sleep(300);
  expect(loads).toEqual([]);
  expect(page.state.videoRenditionList.length).toBe(3);
  expectClean(page);

  page.media.load();
  await until(() => page.state.videoRenditionList.length === 2, 'the lists of the changed child');
  expect(page.media.currentSrc).toBe(absolute(STREAMS.short));
  expectClean(page);

  for (const each of page.media.querySelectorAll('source')) each.remove();
  await sleep(300);
  expect(page.state.videoRenditionList.length).toBe(2);
  page.media.load();
  await until(() => page.state.videoRenditionList.length === 0, 'the lists to empty');
  expect(page.media.currentSrc).toBe('');
  expectClean(page);
});

it('loads nothing and reports no error when the engine can play no source child', async () => {
  const manifest = counting('/streams/none/video.mp4');
  const page = mount('', { children: `<source src="${manifest.url}" type="video/mp4">` });
  await sleep(500);
  expect(page.video.readyState).toBe(0);
  expect(page.media.currentSrc).toBe('');
  expect(await manifest.calls()).toBe(0);
  expectClean(page);
});

it('plays the first playable entry of sourceChildren on a bare adapter', async () => {
  const Adapter = createMatteboxAdapter({ stages: () => dual.stages() });
  const media = new Adapter();
  const video = bareVideo();
  media.sourceChildren = [
    { type: HLS },
    { src: '/streams/none/video.mp4', type: 'video/mp4' },
    { src: STREAMS.short },
  ];
  expect(media.sourceChildren.length).toBe(3);
  media.attach(video);
  await until(() => video.readyState >= 2, 'the video to have data');
  expect(media.videoRenditions.length).toBe(2);
  expect(media.currentSrc).toBe(absolute(STREAMS.short));
  expect(media.error).toBeNull();
  media.destroy();
});
