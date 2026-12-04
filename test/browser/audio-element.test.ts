// `<mattebox-audio>` in the audio player of Video.js.
import '@videojs/html/audio/player';
import dual from 'mattebox/presets/dual';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { MatteboxAudioAdapter } from '../../src/adapter.js';
import { defineMatteboxAudio, type MatteboxAudioElement } from '../../src/html/index.js';
import {
  counting,
  flavor,
  type PlayerState,
  STREAMS,
  sleep,
  track,
  unmountAll,
  until,
} from './helpers.js';

/** A stream with one audio track and no video. */
const AUDIO = `/streams/${flavor}/master-audio.m3u8`;

beforeAll(() => {
  defineMatteboxAudio({ stages: () => dual.stages() });
});
afterEach(unmountAll);

function mount(attributes: string): {
  media: MatteboxAudioElement;
  audio: HTMLAudioElement;
  state: PlayerState;
} {
  const host = track(document.createElement('div'));
  host.innerHTML = `<audio-player><mattebox-audio ${attributes} muted></mattebox-audio></audio-player>`;
  document.body.append(host);
  const player = host.firstElementChild as HTMLElement & { store: { state: PlayerState } };
  const media = host.querySelector('mattebox-audio') as MatteboxAudioElement;
  return {
    media,
    get audio() {
      return media.shadowRoot?.querySelector('audio') as HTMLAudioElement;
    },
    get state() {
      return player.store.state;
    },
  };
}

it('plays a stream without video in an `<audio>`, under the audio player of Video.js', async () => {
  const page = mount(`src="${AUDIO}"`);
  await until(() => page.state.duration > 40, 'the duration in the player store');
  expect(page.media.shadowRoot?.querySelector('video')).toBeNull();
  expect(page.media.adapter).toBeInstanceOf(MatteboxAudioAdapter);
  expect(page.media.engine?.media).toBe(page.audio);

  // Chromium starts no `<audio>` without a click, muted or not.
  await userEvent.click(document.body);
  await page.state.play();
  await until(() => page.audio.currentTime > 0, 'playback');
  expect(page.state.paused).toBe(false);
});

it('has the members of an audio media of Video.js, and none of a video', async () => {
  const page = mount(`src="${AUDIO}"`);
  await until(() => page.state.duration > 40, 'the duration in the player store');
  expect('videoWidth' in page.media).toBe(false);
  expect('requestPictureInPicture' in page.media).toBe(false);
  expect(page.media.currentSrc).toContain(AUDIO);
});

it('lists the audio tracks of a stream, and loads the next source', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  // The audio player of Video.js has no audio track feature, so the list is read on the media.
  const labels = (): string[] => [...page.media.audioTracks].map((each) => each.label);
  await until(() => labels().length === 2, 'two audio tracks');
  expect(labels()).toEqual(['English', 'French']);

  page.media.source = { src: AUDIO };
  await until(() => labels().length <= 1, 'the tracks of the next source');
  await until(() => page.audio.readyState >= 2, 'the audio to have data');
});

it('keeps the video of a stream at its smallest rendition', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  // The stream has 180, 270 and 360.
  const allowed = (): Array<number | undefined> =>
    (page.media.engine?.quality.allowed ?? []).map((rendition) => rendition.height);
  await until(() => allowed().length === 1, 'one allowed rendition');
  expect(allowed()).toEqual([180]);

  await userEvent.click(document.body);
  await page.state.play();
  await until(() => page.audio.currentTime > 0, 'playback');
});

it('requests nothing under preload="none" until play is asked for', async () => {
  const stream = counting(AUDIO);
  const page = mount(`src="${stream.url}" preload="none"`);
  await until(() => page.media.engine !== null, 'the engine');
  await sleep(600);
  expect(await stream.calls()).toBe(0);

  await userEvent.click(document.body);
  await page.state.play();
  await until(() => page.audio.currentTime > 0, 'playback');
  expect(await stream.calls()).toBe(1);
});

it('registers nothing twice under one tag', () => {
  const first = customElements.get('mattebox-audio');
  expect(defineMatteboxAudio({ stages: () => dual.stages() })).toBe(first);
});
