import dual from 'mattebox/presets/dual';
import { StrictMode, useState } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it } from 'vitest';
// The file of the examples.
import { AutoPlayer } from '../../examples/react/auto-skin.js';
import { createMatteboxVideo, type MatteboxAdapter } from '../../src/react/index.js';
import { counting, STREAMS, sleep, track, unmountAll, until } from './helpers.js';

const MatteboxVideo = createMatteboxVideo({ stages: () => dual.stages() });

/** What a rendered page exposes to its test. */
interface App {
  readonly host: HTMLElement;
  video: HTMLVideoElement | null;
  /** Every adapter the component handed to `mediaRef`, in order. */
  readonly adapters: MatteboxAdapter[];
  /** The `loadstart` events of those adapters. */
  loads: number;
  /** The stock skin on the page: `video` or `live-video`. */
  readonly skin: string | null;
  set(src: string | undefined): void;
}

let root: Root | null = null;

afterEach(async () => {
  root?.unmount();
  root = null;
  await unmountAll();
});

function Page({ app, initial }: { app: App; initial: string | undefined }) {
  const [src, set] = useState(initial);
  app.set = set;
  return (
    <AutoPlayer className="mine" style={{ aspectRatio: '4 / 3' }}>
      <MatteboxVideo
        src={src}
        ref={(video) => {
          app.video = video;
        }}
        mediaRef={(adapter) => {
          if (adapter === null || app.adapters.includes(adapter)) return;
          app.adapters.push(adapter);
          adapter.addEventListener('loadstart', () => {
            app.loads += 1;
          });
        }}
        playsInline
        muted
      />
    </AutoPlayer>
  );
}

function create(): App {
  const host = track(document.createElement('div'));
  host.style.width = '640px';
  document.body.append(host);
  return {
    host,
    video: null,
    adapters: [],
    loads: 0,
    get skin() {
      return host.querySelector('.media-skin')?.getAttribute('data-preset') ?? null;
    },
    set() {},
  };
}

/** Renders the page under StrictMode, which mounts every component twice. */
function render(initial: string | undefined): App {
  const app = create();
  root = createRoot(app.host);
  root.render(
    <StrictMode>
      <Page app={app} initial={initial} />
    </StrictMode>,
  );
  return app;
}

const ready = (app: App): Promise<boolean> =>
  until(() => (app.video?.readyState ?? 0) >= 2, 'the video to have data');

it('shows the stock on-demand skin for an on-demand stream, and loads it once', async () => {
  const manifest = counting(STREAMS.hls);
  const app = render(manifest.url);
  await ready(app);
  await sleep(300);
  expect(app.skin).toBe('video');
  expect(app.host.querySelector('.media-time-slider')).not.toBeNull();
  expect(app.host.querySelector('.media-live-button')).toBeNull();
  expect(app.host.querySelector('.media-skin video')).toBe(app.video);
  expect(app.loads).toBe(1);
  expect(await manifest.calls()).toBe(1);
});

it('shows the stock live skin for a live stream, and starts it once', async () => {
  const manifest = counting(STREAMS.live());
  const app = render(manifest.url);
  await until(() => app.skin === 'live-video', 'the live skin');
  await ready(app);
  await sleep(300);
  expect(app.host.querySelector('.media-live-button')).not.toBeNull();
  expect(app.host.querySelector('.media-time-slider')).toBeNull();
  expect(app.host.querySelectorAll('.media-skin').length).toBe(1);
  expect(app.host.querySelector('.media-skin video')).toBe(app.video);
  expect(app.adapters.length).toBe(1);
  expect(app.loads).toBe(1);
  // The props of the player are on the new skin, and the video fills it.
  const skin = app.host.querySelector('.media-skin.mine') as HTMLElement;
  expect(skin.getBoundingClientRect().height).toBeCloseTo(480, 0);
  expect(app.video?.getBoundingClientRect().height).toBeCloseTo(480, 0);
  // One request for the multivariant playlist: the stream did not start a second time.
  expect(await manifest.calls()).toBe(1);
});

it('drives the engine from the controls of the skin it put in', async () => {
  const app = render(STREAMS.live());
  await until(() => app.skin === 'live-video', 'the live skin');
  await ready(app);
  app.host.querySelector<HTMLElement>('.media-play-button')?.click();
  await until(
    () => app.video?.paused === false && app.video.currentTime > 0 && app.video.seekable.length > 0,
    'the live stream to play',
  );
  await until(
    () => app.host.querySelector('.media-live-button')?.hasAttribute('data-live-edge'),
    'the live button to show the live edge',
  );
});

it('keeps playing through a change of skin', async () => {
  const app = render(STREAMS.hls);
  await ready(app);
  const media = app.adapters[0] as MatteboxAdapter;
  const video = app.video as HTMLVideoElement;
  await media.play();
  await until(() => video.currentTime > 0.5, 'playback to start');
  const { engine } = media;
  let pauses = 0;
  video.addEventListener('pause', () => {
    pauses += 1;
  });
  // A type the page sets changes the skin while the stream plays, as a break in a live stream does.
  media.streamType = 'live';
  await until(() => app.skin === 'live-video', 'the live skin');
  const moved = video.currentTime;
  await until(() => video.currentTime > moved + 1, 'playback to go on');
  expect(video.paused).toBe(false);
  expect(app.video).toBe(video);
  expect(media.engine).toBe(engine);
  expect(app.loads).toBe(1);
  expect(pauses).toBe(0);
});

it('follows the source from live to on demand and back to live, in one media', async () => {
  const app = render(STREAMS.live());
  await until(() => app.skin === 'live-video', 'the live skin');
  await ready(app);
  const { video } = app;
  const engine = app.adapters[0]?.engine;

  const onDemand = counting(STREAMS.hls);
  app.set(onDemand.url);
  await until(() => app.skin === 'video', 'the on-demand skin');
  await until(() => (app.video?.readyState ?? 0) >= 2 && (app.video?.duration ?? 0) > 40, 'data');
  await sleep(300);
  expect(app.host.querySelector('.media-time-slider')).not.toBeNull();
  expect(await onDemand.calls()).toBe(1);

  const live = counting(STREAMS.live());
  app.set(live.url);
  await until(() => app.skin === 'live-video', 'the live skin again');
  await ready(app);
  await sleep(300);
  expect(app.host.querySelector('.media-live-button')).not.toBeNull();
  expect(await live.calls()).toBe(1);

  expect(app.video).toBe(video);
  expect(app.host.querySelector('.media-skin video')).toBe(video);
  expect(app.adapters.length).toBe(1);
  expect(app.adapters[0]?.engine).toBe(engine);
  expect(app.loads).toBe(3);
});

it('keeps the skin on the page while the stream type is unknown', async () => {
  const app = render(STREAMS.live());
  await until(() => app.skin === 'live-video', 'the live skin');
  await ready(app);
  const skin = app.host.querySelector('.media-skin');
  const media = app.adapters[0] as MatteboxAdapter;
  const seen: string[] = [];
  media.addEventListener('streamtypechange', () => seen.push(media.streamType));

  app.set(STREAMS.live());
  await until(() => seen.length >= 2, 'the second live stream');
  expect(seen).toEqual(['unknown', 'live']);
  await sleep(100);
  // The same skin element: its menus and its focus stay.
  expect(app.host.querySelector('.media-skin')).toBe(skin);

  app.set(undefined);
  await until(() => media.streamType === 'unknown', 'an unknown stream type');
  await sleep(100);
  expect(app.host.querySelector('.media-skin')).toBe(skin);
});

it('renders on a server without the media, and mounts the media at hydration', async () => {
  const manifest = counting(STREAMS.hls);
  const app = create();
  const page = <Page app={app} initial={manifest.url} />;
  // A render to a string runs no effect, as on a server.
  const html = renderToString(page);
  expect(html).toContain('data-preset="video"');
  expect(html).not.toContain('<video');

  app.host.innerHTML = html;
  const errors: unknown[] = [];
  root = hydrateRoot(app.host, page, { onRecoverableError: (error) => errors.push(error) });
  await ready(app);
  await sleep(300);
  expect(errors).toEqual([]);
  expect(app.host.querySelector('.media-skin video')).toBe(app.video);
  expect(await manifest.calls()).toBe(1);
});
