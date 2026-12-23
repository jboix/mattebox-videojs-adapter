import { usePlayer, VideoPlayer } from '@videojs/react/video';
import dual from 'mattebox/presets/dual';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';

import { createMatteboxVideo, type MatteboxAdapter } from '../../src/react/index.js';
import type { MatteboxSource } from '../../src/source.js';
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

const MatteboxVideo = createMatteboxVideo({ stages: () => dual.stages() });

interface Props {
  src?: string | undefined;
  source?: MatteboxSource | null;
  mounted?: boolean;
  /** The `<source>` children of the component. */
  sources?: Array<{ src: string; type?: string }>;
}

/** What a rendered app exposes to its test. */
interface App {
  media: MatteboxAdapter | null;
  video: HTMLVideoElement | null;
  store: { state: PlayerState };
  set(props: Props): void;
  /** Every adapter the component handed to `mediaRef`, in order. */
  adapters: MatteboxAdapter[];
  /** The `loadstart` events of those adapters, counted from their first hand-over. */
  loads: number;
  /** How often an engine took or left a video: it calls `load()` of the video each time. */
  resets: number;
}

const HLS = 'application/vnd.apple.mpegurl';

let root: Root | null = null;
/** The videos whose `load()` calls are counted. */
const counted = new WeakSet<HTMLVideoElement>();

/** Puts the player store where the test reads it. */
function Store({ app }: { app: App }) {
  const store = usePlayer();
  useEffect(() => {
    app.store = store as unknown as App['store'];
  }, [app, store]);
  return null;
}

function Page({ app, initial }: { app: App; initial: Props }) {
  const [props, set] = useState<Props>({ mounted: true, ...initial });
  app.set = (next) => set((before) => ({ ...before, ...next }));
  const { mounted, sources = [], ...media } = props;
  return (
    <VideoPlayer>
      <Store app={app} />
      {mounted ? (
        <MatteboxVideo
          {...media}
          ref={(video) => {
            app.video = video;
            // React hands the same video again after the second mount of StrictMode.
            if (video === null || counted.has(video)) return;
            counted.add(video);
            const load = video.load.bind(video);
            video.load = () => {
              app.resets += 1;
              load();
            };
          }}
          mediaRef={(adapter) => {
            app.media = adapter;
            if (adapter === null || app.adapters.includes(adapter)) return;
            app.adapters.push(adapter);
            adapter.addEventListener('loadstart', () => {
              app.loads += 1;
            });
          }}
          playsInline
          muted
        >
          {sources.map((source) => (
            <source key={source.src} {...source} />
          ))}
        </MatteboxVideo>
      ) : null}
    </VideoPlayer>
  );
}

function render(initial: Props, { strict = true }: { strict?: boolean } = {}): Promise<App> {
  const app = { media: null, video: null, adapters: [], loads: 0, resets: 0 } as unknown as App;
  const page = <Page app={app} initial={initial} />;
  const host = track(document.createElement('div'));
  host.style.width = '640px';
  document.body.append(host);
  root = createRoot(host);
  root.render(strict ? <StrictMode>{page}</StrictMode> : page);
  return until(() => (app.store && app.media && app.video ? app : null), 'the app to mount');
}

const ready = (app: App): Promise<boolean> =>
  until(() => (app.video?.readyState ?? 0) >= 2, 'the video to have data');

afterEach(async () => {
  root?.unmount();
  root = null;
  await unmountAll();
});

it('plays under StrictMode and fills the lists of the player store', async () => {
  const app = await render({ src: STREAMS.hls });
  await ready(app);
  await app.store.state.play();
  await until(() => app.store.state.currentTime > 1, 'the store time to pass 1 s');
  expect(app.store.state.duration).toBeCloseTo(48, 0);
  expect(app.store.state.videoRenditionList.length).toBe(3);
  expect(app.store.state.audioTrackList.length).toBe(2);
  await until(() => app.store.state.textTrackList.length === 3, 'three subtitle tracks');
  expect(app.store.state.textTrackList.map((each) => each.label)).toEqual([
    'English',
    'Français',
    'Deutsch',
  ]);
});

it('keeps one adapter and one engine through the second mount of StrictMode', async () => {
  const app = await render({ src: STREAMS.hls });
  const engine = await until(() => app.media?.engine, 'the engine');
  await ready(app);
  expect(app.adapters.length).toBe(1);
  expect(app.media?.engine).toBe(engine);
});

it('loads the source once under StrictMode', async () => {
  const manifest = counting(STREAMS.hls);
  const app = await render({ src: manifest.url });
  await ready(app);
  await sleep(300);
  expect(app.loads).toBe(1);
  expect(await manifest.calls()).toBe(1);
  // One attach of the engine. A detach and a second attach would make three.
  expect(app.resets).toBe(1);
});

it('loads the source once when it mounts', async () => {
  const app = await render({ src: STREAMS.hls }, { strict: false });
  await ready(app);
  await sleep(300);
  expect(app.loads).toBe(1);
});

it('hands the adapter to mediaRef and the video to ref', async () => {
  const app = await render({ src: STREAMS.hls });
  await ready(app);
  const media = app.media as MatteboxAdapter;
  expect((media.constructor as typeof MatteboxAdapter).engineName).toBe('mattebox');
  expect(typeof app.media?.engine?.quality.pin).toBe('function');
  expect(app.video).toBeInstanceOf(HTMLVideoElement);
  // The engine feeds the video through Media Source: the `src` prop is not an attribute.
  expect(app.video?.getAttribute('src')?.startsWith('blob:') ?? true).toBe(true);
});

it('drives quality, audio and subtitles from the store actions', async () => {
  const app = await render({ src: STREAMS.hls });
  await ready(app);
  const engine = app.media?.engine;
  if (!engine) throw new Error('no engine');
  const { state } = app.store;

  state.selectVideoRendition('v-150000');
  await until(() => engine.quality.pinned === 'v-150000', 'the engine to pin v-150000');
  state.selectVideoRendition('auto');
  await until(() => engine.quality.pinned === null, 'the engine to release the pin');

  state.selectAudioTrack('aud:French');
  await until(() => engine.tracks.active('audio')?.id === 'aud:French', 'the French audio track');

  await until(() => app.store.state.textTrackList.length === 3, 'three subtitle tracks');
  state.selectSubtitlesTrack('subs:Français');
  await until(() => engine.tracks.active('text')?.id === 'subs:Français', 'the French subtitles');
  state.selectSubtitlesTrack(null);
  await until(() => engine.tracks.active('text') === null, 'no subtitles');
});

it('loads a new src prop in the same adapter and engine', async () => {
  const app = await render({ src: STREAMS.hls });
  await ready(app);
  const { media } = app;
  const engine = media?.engine;

  app.set({ src: STREAMS.short });
  await until(
    () => app.store.state.videoRenditionList.length === 2 && (app.video?.readyState ?? 0) >= 2,
    'the lists of the second source',
  );
  expect(app.media).toBe(media);
  expect(app.media?.engine).toBe(engine);
  expect(app.adapters.length).toBe(1);
});

it('writes the source prop, and src over the URL of source', async () => {
  const app = await render({ source: { src: STREAMS.hls, start: 21 } });
  await ready(app);
  expect(app.video?.currentTime).toBeGreaterThanOrEqual(20.5);
  expect(app.media?.source).toEqual({ src: STREAMS.hls, start: 21 });

  app.set({ src: STREAMS.short });
  await until(() => app.store.state.videoRenditionList.length === 2, 'the second source');
  expect(app.media?.source).toEqual({ src: STREAMS.short, start: 21 });
});

it('unloads when the src prop is no longer passed', async () => {
  const app = await render({ src: STREAMS.hls });
  await ready(app);
  app.set({ src: undefined });
  await until(() => app.store.state.videoRenditionList.length === 0, 'the lists to empty');
  expect(app.media?.source).toBeNull();
  expect(app.media?.src).toBe('');
});

it('does not load again when the component renders with the same props', async () => {
  const source = { src: STREAMS.hls };
  const app = await render({ source });
  await ready(app);
  const { loads } = app;
  app.set({ source });
  app.set({ mounted: true });
  await sleep(300);
  expect(app.loads).toBe(loads);
});

it('announces no source change when it renders with the same src and source props', async () => {
  const source = { src: STREAMS.short, start: 1 };
  const app = await render({ src: STREAMS.hls, source });
  await ready(app);
  let changes = 0;
  app.media?.addEventListener('sourcechange', () => {
    changes += 1;
  });
  const merged = app.media?.source;
  app.set({ source });
  app.set({ mounted: true });
  await sleep(300);
  expect(changes).toBe(0);
  expect(app.media?.source).toBe(merged);
});

it('reports an error in the store, and clears it at the next src', async () => {
  const app = await render({ src: STREAMS.missing });
  await until(() => app.store.state.error?.code === 2, 'the error in the player store', 40_000);
  app.set({ src: STREAMS.hls });
  await until(
    () => app.store.state.error === null && (app.video?.readyState ?? 0) >= 2,
    'the error to clear and the source to load',
  );
});

it('keeps a track child of the component in the video', async () => {
  const host = track(document.createElement('div'));
  document.body.append(host);
  root = createRoot(host);
  let video: HTMLVideoElement | null = null;
  root.render(
    <StrictMode>
      <VideoPlayer>
        <MatteboxVideo
          src={STREAMS.short}
          muted
          ref={(element) => {
            video = element;
          }}
        >
          <track kind="chapters" src={`/streams/${flavor}/seg-sub-000.vtt`} default />
        </MatteboxVideo>
      </VideoPlayer>
    </StrictMode>,
  );
  const element = await until(() => video as HTMLVideoElement | null, 'the video');
  await until(() => element.readyState >= 2, 'the video to have data');
  expect(element.querySelectorAll('track[kind=chapters]').length).toBe(1);
  expect([...element.textTracks].some((each) => each.kind === 'chapters')).toBe(true);
});

it('plays the first source child the engine can play, and keeps it out of the video', async () => {
  const manifest = counting(STREAMS.hls);
  const app = await render({
    sources: [
      { src: '/streams/none/video.mp4', type: 'video/mp4' },
      { src: manifest.url },
      { src: STREAMS.short, type: HLS },
    ],
  });
  await ready(app);
  await sleep(300);
  expect(app.store.state.videoRenditionList.length).toBe(3);
  expect(app.media?.src).toBe('');
  expect(app.media?.currentSrc).toBe(new URL(manifest.url, document.baseURI).href);
  expect(app.video?.querySelector('source')).toBeNull();
  expect(app.store.state.error).toBeNull();
  // One request: the engine's. The browser loads no `<source>` itself.
  expect(await manifest.calls()).toBe(1);
  expect(app.loads).toBe(1);
});

it('prefers the src prop, and plays the source child when the prop goes', async () => {
  const app = await render({ src: STREAMS.short, sources: [{ src: STREAMS.hls, type: HLS }] });
  await ready(app);
  expect(app.store.state.videoRenditionList.length).toBe(2);

  app.set({ src: undefined });
  await until(() => app.store.state.videoRenditionList.length === 3, 'the lists of the child');
  expect(app.store.state.error).toBeNull();
});

it('keeps its choice when the source children change, and chooses again at load()', async () => {
  const app = await render({ sources: [{ src: STREAMS.hls, type: HLS }] });
  await ready(app);
  const { loads } = app;

  app.set({ sources: [{ src: STREAMS.short, type: HLS }] });
  await sleep(300);
  expect(app.loads).toBe(loads);
  expect(app.store.state.videoRenditionList.length).toBe(3);

  app.media?.load();
  await until(() => app.store.state.videoRenditionList.length === 2, 'the lists of the new child');
  expect(app.video?.querySelector('source')).toBeNull();
});

it('destroys the adapter on unmount, and plays with a new one when mounted again', async () => {
  const app = await render({ src: STREAMS.hls });
  await ready(app);
  const first = app.media as MatteboxAdapter;
  const video = app.video as HTMLVideoElement;

  app.set({ mounted: false });
  await until(() => first.engine === null, 'the engine of the first adapter to be dropped');
  await until(() => video.readyState === 0, 'the first video to empty');
  expect(app.media).toBeNull();
  await until(() => app.store.state.videoRenditionList.length === 0, 'the lists to empty');

  app.set({ mounted: true });
  await until(
    () =>
      app.media !== null &&
      app.media !== first &&
      (app.video?.readyState ?? 0) >= 2 &&
      app.store.state.videoRenditionList.length === 3,
    'a new adapter to play',
  );
});
