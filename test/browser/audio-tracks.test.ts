import '@videojs/html/video/player';
import '@videojs/html/video/skin';
import '@videojs/html/i18n/locales/de/register';
import { afterEach, beforeAll, expect, it } from 'vitest';

import {
  defineOnce,
  mount,
  ready,
  STREAMS,
  sleep,
  TAG,
  track,
  unmountAll,
  until,
} from './helpers.js';

beforeAll(defineOnce);
afterEach(unmountAll);

const enabled = (page: ReturnType<typeof mount>): string | null =>
  page.state.audioTrackList.find((track) => track.enabled)?.id ?? null;

it('lists the audio tracks with their name and language, the playing one enabled', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  expect(
    page.state.audioTrackList.map((track) => [
      track.id,
      track.label,
      track.language,
      track.enabled,
    ]),
  ).toEqual([
    ['aud:English', 'English', 'en', true],
    ['aud:French', 'French', 'fr', false],
  ]);
});

it('selects in the engine the track the player selects, and playback goes on', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await page.state.play();
  page.state.selectAudioTrack('aud:French');
  await until(
    () => page.engine.tracks.audio.active?.id === 'aud:French',
    'the engine to play the French track',
  );
  const before = page.video.currentTime;
  await until(() => page.video.currentTime > before + 1, 'playback to go on after the switch');
  expect(enabled(page)).toBe('aud:French');
});

it('shows a track selected on the engine as the enabled track', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  page.engine.tracks.audio.select('aud:French');
  await until(() => enabled(page) === 'aud:French', 'the store to enable the French track');
  page.engine.tracks.audio.select('aud:English');
  await until(() => enabled(page) === 'aud:English', 'the store to enable the English track');
});

it('labels a track without a name with the name of its language', async () => {
  const page = mount(`src="${STREAMS.dash}"`);
  await ready(page);
  await sleep(100);
  const english = new Intl.DisplayNames(undefined, { type: 'language' }).of('en');
  const french = new Intl.DisplayNames(undefined, { type: 'language' }).of('fr');
  expect(page.state.audioTrackList.map((track) => [track.label, track.language])).toEqual([
    [english, 'en'],
    [french, 'fr'],
  ]);
});

it('gives a track without a name and a language an empty label and an empty kind', async () => {
  const page = mount(`src="${STREAMS.unnamed}"`);
  await ready(page);
  await sleep(100);
  const english = new Intl.DisplayNames(undefined, { type: 'language' }).of('en');
  expect(page.state.audioTrackList.map((each) => [each.label, each.language, each.kind])).toEqual([
    [english, 'en', 'main'],
    ['', '', ''],
  ]);
});

it('lets the menu of Video.js write its own word for that track, in the language of the player', async () => {
  const host = track(document.createElement('div'));
  host.innerHTML = `<video-player><media-i18n lang="de"><video-skin style="display:block">
    <${TAG} src="${STREAMS.unnamed}" muted playsinline></${TAG}>
  </video-skin></media-i18n></video-player>`;
  document.body.append(host);
  const group = await until(
    () =>
      host.querySelector('video-skin')?.shadowRoot?.querySelector('media-audio-track-radio-group'),
    'the audio menu of the skin',
  );
  const items = (): string[] =>
    [...group.querySelectorAll('media-menu-radio-item')].map((item) => item.textContent.trim());
  await until(() => items().length === 2, 'two entries in the audio menu');
  const english = new Intl.DisplayNames(undefined, { type: 'language' }).of('en');
  // `Audiospur` is the German text of Video.js for an audio track.
  expect(items()).toEqual([english, 'Audiospur']);
});

it('reports an audio description as kind descriptions', async () => {
  const page = mount(`src="${STREAMS.accessibility}"`);
  await ready(page);
  expect(page.state.audioTrackList.map((track) => [track.label, track.kind])).toEqual([
    ['English', 'main'],
    ['English (AD)', 'descriptions'],
    ['French', 'alternative'],
  ]);
});
