// `createMatteboxAudio` in the audio player of Video.js for React.
import { AudioPlayer, usePlayer } from '@videojs/react/audio';
import dual from 'mattebox/presets/dual';
import { StrictMode, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { MatteboxAudioAdapter } from '../../src/adapter.js';
import { createMatteboxAudio } from '../../src/react/index.js';
import { flavor, type PlayerState, track, unmountAll, until } from './helpers.js';

const MatteboxAudio = createMatteboxAudio({ stages: () => dual.stages() });

/** A stream with one audio track and no video. */
const AUDIO = `/streams/${flavor}/master-audio.m3u8`;

interface App {
  media: MatteboxAudioAdapter | null;
  audio: HTMLAudioElement | null;
  store: { state: PlayerState } | null;
}

let root: Root | null = null;

afterEach(async () => {
  root?.unmount();
  root = null;
  await unmountAll();
});

/** Puts the player store where the test reads it. */
function Store({ app }: { app: App }) {
  const store = usePlayer();
  useEffect(() => {
    app.store = store as unknown as App['store'];
  }, [app, store]);
  return null;
}

it('renders an `<audio>` and plays it through the adapter, under StrictMode', async () => {
  const app: App = { media: null, audio: null, store: null };
  const host = track(document.createElement('div'));
  document.body.append(host);
  root = createRoot(host);
  root.render(
    <StrictMode>
      <AudioPlayer>
        <Store app={app} />
        <MatteboxAudio
          src={AUDIO}
          muted
          ref={(audio) => {
            app.audio = audio;
          }}
          mediaRef={(media) => {
            app.media = media;
          }}
        />
      </AudioPlayer>
    </StrictMode>,
  );
  await until(() => (app.store?.state.duration ?? 0) > 40, 'the duration in the player store');
  expect(app.audio?.localName).toBe('audio');
  expect(app.media).toBeInstanceOf(MatteboxAudioAdapter);
  // The engine feeds the element through Media Source, so the URL of the stream is not on it.
  expect(app.audio?.getAttribute('src') ?? '').not.toContain('master-audio');

  // Chromium starts no `<audio>` without a click, muted or not.
  await userEvent.click(document.body);
  await app.store?.state.play();
  await until(() => (app.audio?.currentTime ?? 0) > 0, 'playback');
});
