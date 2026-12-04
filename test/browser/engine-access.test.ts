import '@videojs/html/video/player';
import hls from 'mattebox/presets/hls';
import transcript from 'mattebox/stages/transcript';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineMatteboxVideo } from '../../src/html/index.js';
import { defineOnce, mount, ready, STREAMS, unmountAll, until } from './helpers.js';

const WITH_TRANSCRIPT = 'mattebox-video-transcript';

beforeAll(() => {
  defineOnce();
  defineMatteboxVideo({
    stages: () => hls.stages({ stages: [transcript()] }),
    tag: WITH_TRANSCRIPT,
  });
});
afterEach(unmountAll);

it('has no engine before the first load, and one at loadstart', async () => {
  const page = mount('');
  expect(page.media.engine).toBeNull();
  let atLoadStart: unknown = null;
  page.media.addEventListener('loadstart', () => {
    atLoadStart = page.media.engine;
  });
  page.media.src = STREAMS.hls;
  await ready(page);
  expect(atLoadStart).toBe(page.media.engine);
  expect(atLoadStart).not.toBeNull();
});

it('reaches a stage you add to a preset through the engine of the element', async () => {
  const page = mount(`src="${STREAMS.hls}"`, { tag: WITH_TRANSCRIPT });
  await ready(page);
  const api = page.engine.transcript;
  expect(api?.tracks).toEqual(['subs:English', 'subs:Français', 'subs:Deutsch']);
  const cues = await api?.cues('subs:English', { start: 0, end: 4 });
  expect(cues?.map((cue) => cue.text)).toEqual(['cue 0', 'cue 1']);
});

it('keeps automatic quality under a constraint set on the engine', async () => {
  const page = mount(`src="${STREAMS.hls}"`);
  await ready(page);
  await page.state.play();
  page.engine.quality.constrain('page', { maxHeight: 180 });
  await until(
    () => page.state.activeVideoRendition?.id === 'v-150000' && page.video.videoHeight === 180,
    'the 180p rendition to play and show as active',
    40_000,
  );
  // A cap hides no entry of the menu, and it is not a pick.
  expect(page.state.videoRenditionList.length).toBe(3);
  expect(page.state.videoRenditionList.some((rendition) => rendition.selected)).toBe(false);
});
