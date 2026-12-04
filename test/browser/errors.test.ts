import '@videojs/html/video/player';
import '@videojs/html/video/skin';
import { MediaError } from '@videojs/media';
import { afterEach, beforeAll, expect, it } from 'vitest';

import {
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

beforeAll(defineOnce);
afterEach(unmountAll);

/** The error dialog of the skin, when it is open. */
function dialog(page: Page): HTMLElement | null {
  const skin = page.player.querySelector('video-skin');
  const found = skin?.shadowRoot?.querySelector<HTMLElement>('media-error-dialog');
  if (!found) return null;
  const open = [found, ...found.querySelectorAll<HTMLElement>('*')].some(
    (node) => node.getBoundingClientRect().width > 0,
  );
  return open ? found : null;
}

it('reports a fatal engine error as a MediaError on an error event', async () => {
  const page = mount(`src="${STREAMS.hls}"`, { skin: 'video-skin' });
  await ready(page);
  const events = record(page.media, ['error']);

  page.media.src = STREAMS.missing;
  const error = await until(() => page.media.error, 'an error on the element', 40_000);
  expect(error).toBeInstanceOf(MediaError);
  expect(error.code).toBe(MediaError.MEDIA_ERR_NETWORK);
  expect(error.context).toBe('NETWORK_HTTP_STATUS');
  expect((error.data as { category?: string }).category).toBe('network');
  expect(events).toEqual(['error']);

  await until(() => page.state.error?.code === 2, 'the error in the player store');
  await until(() => dialog(page), 'the error dialog of the skin');
});

it('clears the error when a new source is set', async () => {
  const page = mount(`src="${STREAMS.missing}"`, { skin: 'video-skin' });
  await until(() => page.state.error?.code === 2, 'the error in the player store', 40_000);
  await until(() => dialog(page), 'the error dialog of the skin');

  page.media.src = STREAMS.hls;
  await until(
    () => page.media.error === null && page.state.error === null && page.video.readyState >= 2,
    'the error to clear and the source to load',
  );
  await until(() => dialog(page) === null, 'the error dialog to close');
});

it('keeps an error the engine raises inside load(), and empties the lists', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  expect(page.state.videoRenditionList.length).toBe(3);

  page.media.source = { src: '/streams/none/file.xyz', type: 'video/x-unknown' };
  await until(() => page.state.error?.code === 4, 'the error in the player store');
  // The element fires its own `emptied` one task later. The error must outlive it.
  await sleep(1500);
  expect(page.media.error?.code).toBe(MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED);
  expect(page.state.error?.code).toBe(4);
  expect(page.state.videoRenditionList.length).toBe(0);
  expect(page.state.audioTrackList.length).toBe(0);
  expect(page.state.textTrackList.length).toBe(0);
});
