import '@videojs/html/video/player';
import { MediaError } from '@videojs/media';
import hls from 'mattebox/presets/hls';
import hlsDrm from 'mattebox/presets/hls-drm';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineMatteboxVideo } from '../../src/html/index.js';
import { hasEme, mount, type Page, ready, STREAMS, sleep, unmountAll, until } from './helpers.js';

// The streams are not encrypted: ffmpeg does not encrypt CMAF for HLS. These
// tests drive the key exchange with a real `encrypted` event, as Media Source
// raises one for protected media, and stop at a usable key.
const KEY_ID = 'nrQFDeRLSAKTLifXUIPiZg';
const WITH_DRM = 'mattebox-video-drm';
const WITHOUT_DRM = 'mattebox-video-clear';

let run = 0;
/** A license server URL with a counter of its own, and the read of that counter. */
function licenseServer(): { url: string; calls: () => Promise<number> } {
  run += 1;
  const id = `${Date.now()}-${run}`;
  return {
    url: `/license/clearkey?id=${id}`,
    calls: async () => {
      const response = await fetch(`/license/calls?id=${id}`);
      return ((await response.json()) as { calls: number }).calls;
    },
  };
}

function raiseEncrypted(page: Page): void {
  const initData = new TextEncoder().encode(JSON.stringify({ kids: [KEY_ID] })).buffer;
  page.video.dispatchEvent(
    new MediaEncryptedEvent('encrypted', { initDataType: 'keyids', initData }),
  );
}

const usable = (page: Page): boolean =>
  page.engine.drm?.sessions.some(
    (session) => session.keyId === KEY_ID && session.status === 'usable',
  ) === true;

beforeAll(() => {
  defineMatteboxVideo({ stages: () => hlsDrm.stages(), tag: WITH_DRM });
  defineMatteboxVideo({ stages: () => hls.stages(), tag: WITHOUT_DRM });
});
afterEach(unmountAll);

it('fails with an encrypted-media error when the source has drm and the engine no DRM stage', async () => {
  const page = mount('', { tag: WITHOUT_DRM });
  page.media.source = {
    src: STREAMS.hls,
    drm: { 'com.widevine.alpha': { licenseUrl: '/license/none' } },
  };
  const error = await until(() => page.media.error, 'an error on the element');
  expect(error.code).toBe(MediaError.MEDIA_ERR_ENCRYPTED);
  expect(error.context).toBe('DRM_STAGE_MISSING');
  await until(() => page.state.error?.code === 5, 'the error in the player store');

  // A source without `drm` plays in the same engine.
  page.media.source = { src: STREAMS.hls };
  await ready(page);
  expect(page.media.error).toBeNull();
});

it('plays a clear stream when the source names license servers', async () => {
  const page = mount('', { tag: WITH_DRM });
  page.media.source = {
    src: STREAMS.hls,
    drm: { 'org.w3.clearkey': { licenseUrl: licenseServer().url } },
  };
  await ready(page);
  await page.state.play();
  await until(() => page.state.currentTime > 1, 'the store time to pass 1 s');
  expect(page.media.error).toBeNull();
});

it.skipIf(!hasEme)('requests the license from the server the source names', async () => {
  const server = licenseServer();
  const page = mount('', { tag: WITH_DRM });
  page.media.source = { src: STREAMS.hls, drm: { 'org.w3.clearkey': { licenseUrl: server.url } } };
  await ready(page);
  raiseEncrypted(page);
  await until(() => usable(page), 'a usable key session');
  expect(page.engine.drm?.keySystem).toBe('org.w3.clearkey');
  expect(await server.calls()).toBe(1);
});

it.skipIf(!hasEme)('uses new license servers without loading the source again', async () => {
  const first = licenseServer();
  const second = licenseServer();
  const page = mount('', { tag: WITH_DRM });
  page.media.source = { src: STREAMS.hls, drm: { 'org.w3.clearkey': { licenseUrl: first.url } } };
  await ready(page);
  let loads = 0;
  page.media.addEventListener('loadstart', () => {
    loads += 1;
  });
  page.media.source = { src: STREAMS.hls, drm: { 'org.w3.clearkey': { licenseUrl: second.url } } };
  await sleep(200);
  raiseEncrypted(page);
  await until(() => usable(page), 'a usable key session');
  expect(await first.calls()).toBe(0);
  expect(await second.calls()).toBe(1);
  expect(loads).toBe(0);
});

it.skipIf(!hasEme)('drops the license servers of a source when the next one has none', async () => {
  const server = licenseServer();
  const page = mount('', { tag: WITH_DRM });
  page.media.source = { src: STREAMS.hls, drm: { 'org.w3.clearkey': { licenseUrl: server.url } } };
  await ready(page);
  page.media.source = { src: STREAMS.short };
  await until(() => page.state.videoRenditionList.length === 2, 'the lists of the second source');
  await ready(page);
  raiseEncrypted(page);
  await sleep(1500);
  expect(await server.calls()).toBe(0);
  expect(usable(page)).toBe(false);
});
