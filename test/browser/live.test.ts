import '@videojs/html/video/player';
import '@videojs/html/live-video/player';
import { createPlayer, streamTypeFeature } from '@videojs/html';
import { liveVideoFeatures } from '@videojs/html/live-video';
import { afterEach, beforeAll, expect, it } from 'vitest';

import {
  defineOnce,
  mount,
  type Page,
  ready,
  record,
  STREAMS,
  unmountAll,
  until,
} from './helpers.js';

// The live preset of Video.js has no stream type in its store. This player adds it.
const STREAM_TYPE_PLAYER = 'test-stream-type-player';

beforeAll(() => {
  defineOnce();
  const { PlayerElement } = createPlayer({ features: [...liveVideoFeatures, streamTypeFeature] });
  customElements.define(STREAM_TYPE_PLAYER, PlayerElement);
});
afterEach(unmountAll);

async function playLive(page: Page): Promise<void> {
  await ready(page);
  await page.state.play();
  await until(
    () => !page.video.paused && page.video.currentTime > 0 && page.video.seekable.length > 0,
    'the live stream to play',
  );
}

it('reports a live stream with a sliding window, and the edge of the engine', async () => {
  const page = mount('', { player: 'live-video-player' });
  const events = record(page.media, ['streamtypechange', 'targetlivewindowchange']);
  page.media.src = STREAMS.live();
  await playLive(page);
  expect(page.media.streamType).toBe('live');
  expect(page.media.targetLiveWindow).toBe(0);
  expect(events).toContain('streamtypechange');
  expect(events).toContain('targetlivewindowchange');

  const edge = page.engine.live?.edge;
  expect(typeof edge).toBe('number');
  expect(page.media.liveEdgeStart).toBe(page.engine.live?.edge);
  await until(
    () => Math.abs(page.state.liveEdgeStart - (page.engine.live?.edge ?? Number.NaN)) < 2.5,
    'the live edge in the player store',
  );
  expect(page.state.targetLiveWindow).toBe(0);
});

it('sends a seek past the live edge to the edge of the engine, and playback goes on', async () => {
  const page = mount('', { player: 'live-video-player' });
  page.media.src = STREAMS.live();
  await playLive(page);

  await page.state.seek(page.video.seekable.start(0) + 1);
  await until(() => !page.video.seeking && page.video.readyState >= 3, 'the seek back to finish');
  const edge = page.engine.live?.edge ?? Number.NaN;
  expect(page.video.currentTime).toBeLessThan(edge - 2);

  // The live button of Video.js seeks to the end of `seekable`.
  const end = page.video.seekable.end(page.video.seekable.length - 1);
  expect(end).toBeGreaterThan(edge);
  page.media.currentTime = end;
  await until(() => !page.video.seeking && page.video.readyState >= 3, 'the seek to finish');
  const landed = page.video.currentTime;
  expect(Math.abs(landed - (page.engine.live?.edge ?? Number.NaN))).toBeLessThan(3);
  expect(landed).toBeLessThan(end - 1);
  await until(() => page.video.currentTime > landed + 1, 'playback to go on at the edge');
});

it('leaves a seek inside the live window where the page put it', async () => {
  const page = mount('', { player: 'live-video-player' });
  page.media.src = STREAMS.live();
  await playLive(page);
  const target = page.video.seekable.start(0) + 1;
  page.media.currentTime = target;
  await until(() => !page.video.seeking, 'the seek to finish');
  expect(Math.abs(page.video.currentTime - target)).toBeLessThan(1.5);
});

it('reports a live stream that keeps its past with an infinite window', async () => {
  const page = mount('', { player: STREAM_TYPE_PLAYER });
  page.media.src = STREAMS.liveEvent();
  await playLive(page);
  // The window grows at the first playlist refresh, one segment later.
  await until(
    () => page.state.targetLiveWindow === Number.POSITIVE_INFINITY,
    'an infinite live window in the player store',
  );
  expect(page.state.streamType).toBe('live');
});

it('reports no stream type for an HLS stream before the engine knows it', async () => {
  const live = mount('', { player: STREAM_TYPE_PLAYER });
  const liveTypes: string[] = [];
  live.media.addEventListener('streamtypechange', () => liveTypes.push(live.media.streamType));
  live.media.src = STREAMS.live();
  await until(() => live.media.streamType === 'live', 'the live stream type');
  // The multivariant playlist comes first and does not say that the stream is live.
  expect(liveTypes).toEqual(['live']);

  const onDemand = mount('', { player: STREAM_TYPE_PLAYER });
  const onDemandTypes: string[] = [];
  onDemand.media.addEventListener('streamtypechange', () =>
    onDemandTypes.push(onDemand.media.streamType),
  );
  onDemand.media.src = STREAMS.hls;
  await ready(onDemand);
  expect(onDemandTypes).toEqual(['on-demand']);
});

it('gives the player store the end of a live window that moves', async () => {
  const page = mount('', { player: 'video-player' });
  page.media.src = STREAMS.live();
  await playLive(page);
  const end = (): number => page.video.seekable.end(page.video.seekable.length - 1);
  const first = end();
  await until(() => end() >= first + 4, 'the live window to move');
  // WebKit fires no `progress` here, and the store reads the end at that event.
  await until(() => page.state.duration >= first + 4, 'the end of the window in the store');
});

it('reports an on-demand stream as on-demand, with no live window', async () => {
  const page = mount(`src="${STREAMS.hls}"`, { player: STREAM_TYPE_PLAYER });
  await ready(page);
  await until(() => page.state.streamType === 'on-demand', 'on-demand in the player store');
  expect(page.media.targetLiveWindow).toBeNaN();
  expect(page.media.liveEdgeStart).toBeNaN();
});

it('reports the stream type the page sets until the page sets unknown', async () => {
  const page = mount(`src="${STREAMS.hls}"`, { player: STREAM_TYPE_PLAYER });
  await ready(page);
  await until(() => page.media.streamType === 'on-demand', 'the detected stream type');
  const events = record(page.media, ['streamtypechange']);
  page.media.streamType = 'live';
  expect(page.media.streamType).toBe('live');
  page.media.streamType = 'unknown';
  expect(page.media.streamType).toBe('on-demand');
  expect(events).toEqual(['streamtypechange', 'streamtypechange']);
});

it('returns to an unknown stream type when the source is cleared', async () => {
  const page = mount(`src="${STREAMS.hls}"`, { player: STREAM_TYPE_PLAYER });
  await ready(page);
  await until(() => page.media.streamType === 'on-demand', 'the detected stream type');
  page.media.src = '';
  await until(() => page.media.streamType === 'unknown', 'an unknown stream type');
});
