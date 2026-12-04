import '@videojs/html/video/player';
import { HTMLVideoAdapter } from '@videojs/media/dom';
import hls from 'mattebox/presets/hls';
import { afterEach, expect, it } from 'vitest';

import { MatteboxAdapter } from '../../src/index.js';
import { ready, STREAMS, track, unmountAll, until } from './helpers.js';

afterEach(unmountAll);

// The tests of this file run in order: the first ones need a page with no element registered.

it('registers nothing when the adapter, HTML and React entries are imported', async () => {
  await import('../../src/index.js');
  await import('../../src/html/index.js');
  await import('../../src/react/index.js');
  expect(customElements.get('mattebox-video')).toBeUndefined();
});

it('leaves the video adapter of Video.js without the track lists', () => {
  expect('videoRenditions' in MatteboxAdapter.prototype).toBe(true);
  expect('videoRenditions' in HTMLVideoAdapter.prototype).toBe(false);
  expect('audioTracks' in HTMLVideoAdapter.prototype).toBe(false);
});

it('registers the tag you name, and returns the class', async () => {
  const { defineMatteboxVideo } = await import('../../src/html/index.js');
  const Element = defineMatteboxVideo({ stages: () => hls.stages(), tag: 'my-video' });
  expect(customElements.get('my-video')).toBe(Element);
  expect(customElements.get('mattebox-video')).toBeUndefined();
  // A second definition of the tag registers nothing and returns the first class.
  expect(defineMatteboxVideo({ stages: () => hls.stages(), tag: 'my-video' })).toBe(Element);
});

it('registers <mattebox-video> when a preset entry is imported, and the element plays', async () => {
  const { MatteboxVideoElement } = await import('../../src/html/presets/hls.js');
  expect(customElements.get('mattebox-video')).toBe(MatteboxVideoElement);

  const host = track(document.createElement('div'));
  host.innerHTML = `<video-player><mattebox-video src="${STREAMS.hls}" muted></mattebox-video></video-player>`;
  document.body.append(host);
  const media = host.querySelector('mattebox-video');
  expect(media).toBeInstanceOf(MatteboxVideoElement);
  const video = (): HTMLVideoElement | null => media?.shadowRoot?.querySelector('video') ?? null;
  await until(() => video(), 'the inner video');
  await ready({ video: video() as HTMLVideoElement });
  expect(media?.videoRenditions.length).toBe(3);
});

it('keeps the first registration when a second preset entry is imported', async () => {
  const first = customElements.get('mattebox-video');
  const { MatteboxVideoElement } = await import('../../src/html/presets/dash.js');
  expect(MatteboxVideoElement).toBe(first);
});

it('has one HTML entry and one React entry for each engine preset that plays', () => {
  const html = Object.keys(import.meta.glob('../../src/html/presets/*.ts'));
  const react = Object.keys(import.meta.glob('../../src/react/presets/*.ts'));
  const names = (paths: string[]): string[] =>
    paths.map((path) => path.replace(/^.*\/(.+)\.ts$/, '$1')).sort();
  const presets = [
    'dash',
    'dash-drm',
    'dash-ll',
    'dual',
    'dual-drm',
    'dual-ll',
    'dual-ts',
    'dual-ts-drm',
    'full',
    'hls',
    'hls-drm',
    'hls-ll',
    'hls-ts',
    'hls-ts-drm',
  ];
  expect(names(html)).toEqual(presets);
  expect(names(react)).toEqual(presets);
});
