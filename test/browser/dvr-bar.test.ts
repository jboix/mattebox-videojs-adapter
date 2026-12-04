import '@videojs/html/live-video/player';
import '@videojs/html/live-video/skin';
import '@mattebox/videojs/html/hls';
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { mountDvr } from '../../examples/dvr.js';
import type { MatteboxVideoElement } from '../../src/html/index.js';
import { flavor, STREAMS, track, unmountAll, until } from './helpers.js';

afterEach(unmountAll);

async function mount(src: string) {
  const host = track(document.createElement('div'));
  host.innerHTML =
    '<live-video-player><live-video-skin><mattebox-video muted playsinline></mattebox-video></live-video-skin></live-video-player><section></section>';
  document.body.append(host);
  const media = host.querySelector('mattebox-video') as MatteboxVideoElement;
  const controls = host.querySelector('section') as HTMLElement;
  const cleanup = mountDvr(media, controls);
  media.src = src;
  await until(() => media.readyState >= 2, 'the video to load');
  const slider = controls.querySelector('input') as HTMLInputElement;
  return { media, controls, slider, cleanup };
}

it('keeps controls outside the live skin and follows broadcast dates', async () => {
  const { media, controls, slider, cleanup } = await mount(
    `/live/${flavor}/master.m3u8?t0=${Date.now() - 31000}&event=1`,
  );
  await until(() => !!media.wallClockTime && !slider.hidden, 'the clock and slider');
  const clock = controls.querySelector('time');
  expect(clock?.textContent).toBe(media.wallClockTime?.toLocaleTimeString());
  const pdt = media.engine?.pdt;
  if (!pdt) throw new Error('Missing date stage');
  pdt.toWallClock = () => 0;
  media.dispatchEvent(new Event('timeupdate'));
  expect(media.wallClockTime?.getTime()).toBe(0);
  expect(clock?.textContent).toBe(new Date(0).toLocaleTimeString());
  pdt.toWallClock = () => null;
  media.dispatchEvent(new Event('timeupdate'));
  expect(media.wallClockTime).toBeNull();
  expect(clock?.textContent).toBe('');
  cleanup();
  expect(controls.childElementCount).toBe(0);
});

it('hides controls for on-demand content', async () => {
  const { controls } = await mount(STREAMS.hls);
  expect(controls.querySelector('div')?.hidden).toBe(true);
});

it('tracks a sliding window and returns to the playback edge', async () => {
  const { media, controls, slider } = await mount(STREAMS.live());
  await media.play();
  await until(() => Number(slider.min) > 0 && !slider.hidden, 'the oldest segment to expire');
  expect(Number(slider.max)).toBeCloseTo(media.liveEdgeStart, 1);
  slider.focus();
  await userEvent.keyboard('{Home}');
  await until(
    () => Math.abs(media.currentTime - Number(slider.min)) < 1,
    'the start of the window',
  );
  controls.querySelector('button')?.click();
  await until(() => Math.abs(media.currentTime - media.liveEdgeStart) < 1, 'the live edge');
});
