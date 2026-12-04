// The files of the examples, in the order of their page. The script registers
// `<auto-player>` and listens inside that player. The preset registers
// `<mattebox-video>`.
import '../../examples/html/auto-skin.js';
import '@mattebox/videojs/html/hls';
import '@videojs/html/video/player';
import { afterEach, expect, it } from 'vitest';
import markup from '../../examples/html/auto-skin.html?raw';
import type { MatteboxVideoElement } from '../../src/html/index.js';
import { counting, record, STREAMS, sleep, track, unmountAll, until } from './helpers.js';

afterEach(unmountAll);

interface Page {
  readonly media: MatteboxVideoElement;
  readonly video: HTMLVideoElement;
  /** The skin around the media element now. */
  readonly skin: HTMLElement;
  /** A part of the skin, from its shadow root. */
  part(selector: string): HTMLElement | null;
  /** The skin on the page at each `streamtypechange`, with the type. */
  readonly seen: string[];
}

/** Mounts the markup of the example with `src` in place of its URL. `edit` changes the markup first. */
function mount(src: string, edit: (content: DocumentFragment) => void = () => {}): Page {
  // A template is inert: the element loads nothing before it has the URL of the test.
  const template = document.createElement('template');
  template.innerHTML = markup;
  const element = template.content.querySelector('mattebox-video') as MatteboxVideoElement;
  if (src === '') element.removeAttribute('src');
  else element.setAttribute('src', src);
  element.toggleAttribute('muted', true);
  edit(template.content);
  const host = track(document.createElement('div'));
  host.style.width = '640px';
  document.body.append(host);
  const seen: string[] = [];
  // Registered before the element is in the page, and on the element: it runs after the example.
  element.addEventListener('streamtypechange', () => {
    seen.push(`${element.streamType} in ${element.parentElement?.localName}`);
  });
  host.append(template.content);
  const media = host.querySelector('mattebox-video') as MatteboxVideoElement;
  return {
    media,
    seen,
    get video() {
      return media.shadowRoot?.querySelector('video') as HTMLVideoElement;
    },
    get skin() {
      return media.parentElement as HTMLElement;
    },
    part(selector) {
      return media.parentElement?.shadowRoot?.querySelector<HTMLElement>(selector) ?? null;
    },
  };
}

const ready = (page: Page): Promise<boolean> =>
  until(() => page.video.readyState >= 2, 'the video to have data');

it('shows the stock on-demand skin for an on-demand stream, and loads it once', async () => {
  const manifest = counting(STREAMS.hls);
  const page = mount(manifest.url);
  const loads = record(page.media, ['loadstart']);
  await ready(page);
  await sleep(300);
  expect(page.skin.localName).toBe('video-skin');
  expect(page.part('media-time-slider')).not.toBeNull();
  expect(page.part('media-live-button')).toBeNull();
  expect(loads.length).toBe(1);
  expect(await manifest.calls()).toBe(1);
});

it('shows the stock live skin for a live stream, and starts it once', async () => {
  const manifest = counting(STREAMS.live());
  const page = mount(manifest.url);
  const loads = record(page.media, ['loadstart']);
  const first = page.skin;
  await until(() => page.skin.localName === 'live-video-skin', 'the live skin');
  const { engine } = page.media;
  await ready(page);
  await sleep(300);
  expect(first.isConnected).toBe(false);
  expect(page.part('media-live-button')).not.toBeNull();
  expect(page.part('media-time-slider')).toBeNull();
  expect(page.media.engine).toBe(engine);
  expect(loads.length).toBe(1);
  // One request for the multivariant playlist: the stream did not start a second time.
  expect(await manifest.calls()).toBe(1);
});

it('drives the engine from the controls of the skin it put in', async () => {
  const page = mount(STREAMS.live());
  await until(() => page.skin.localName === 'live-video-skin', 'the live skin');
  await ready(page);
  page.part('media-play-button')?.click();
  await until(
    () => !page.video.paused && page.video.currentTime > 0 && page.video.seekable.length > 0,
    'the live stream to play',
  );
  // The live button reads the live edge from the store of the player.
  await until(
    () => page.part('media-live-button')?.hasAttribute('data-live-edge'),
    'the live button to show the live edge',
  );
});

it('plays a live stream on arrival through the change of skin', async () => {
  const page = mount(STREAMS.live(), (content) => {
    content.querySelector('mattebox-video')?.toggleAttribute('autoplay', true);
  });
  await until(() => page.skin.localName === 'live-video-skin', 'the live skin');
  await until(() => !page.video.paused && page.video.currentTime > 0, 'the live stream to play');
});

it('keeps playing through a change of skin', async () => {
  const page = mount(STREAMS.hls);
  await ready(page);
  await page.media.play();
  await until(() => page.video.currentTime > 0.5, 'playback to start');
  const { engine } = page.media;
  const loads = record(page.media, ['loadstart', 'pause']);
  // A type the page sets changes the skin while the stream plays, as a break in a live stream does.
  page.media.streamType = 'live';
  expect(page.skin.localName).toBe('live-video-skin');
  const moved = page.video.currentTime;
  await until(() => page.video.currentTime > moved + 1, 'playback to go on');
  expect(page.video.paused).toBe(false);
  expect(page.media.engine).toBe(engine);
  expect(loads).toEqual([]);
});

it('follows the source from live to on demand and back to live, in one engine', async () => {
  const page = mount(STREAMS.live());
  await until(() => page.skin.localName === 'live-video-skin', 'the live skin');
  await ready(page);
  const { engine } = page.media;

  const onDemand = counting(STREAMS.hls);
  page.media.src = onDemand.url;
  await until(() => page.skin.localName === 'video-skin', 'the on-demand skin');
  await until(() => page.video.readyState >= 2 && page.media.duration > 40, 'the second source');
  await sleep(300);
  expect(page.part('media-time-slider')).not.toBeNull();
  expect(await onDemand.calls()).toBe(1);

  const live = counting(STREAMS.live());
  page.media.src = live.url;
  await until(() => page.skin.localName === 'live-video-skin', 'the live skin again');
  await ready(page);
  await sleep(300);
  expect(page.part('media-live-button')).not.toBeNull();
  expect(await live.calls()).toBe(1);

  expect(page.media.engine).toBe(engine);
  expect(document.querySelectorAll('video-skin, live-video-skin').length).toBe(1);
});

it('keeps the skin on the page while the stream type is unknown', async () => {
  const page = mount(STREAMS.live());
  await until(() => page.skin.localName === 'live-video-skin', 'the live skin');
  await ready(page);
  const live = page.skin;

  page.media.src = STREAMS.live();
  await until(() => page.seen.length >= 3, 'the second live stream');
  expect(page.seen).toEqual([
    'live in live-video-skin',
    'unknown in live-video-skin',
    'live in live-video-skin',
  ]);
  // The same skin element: its menus and its focus stay.
  expect(page.skin).toBe(live);

  page.media.src = '';
  await until(() => page.media.streamType === 'unknown', 'an unknown stream type');
  expect(page.skin).toBe(live);
});

it('keeps the skin, which shows its error dialog, when the source fails', async () => {
  const page = mount(STREAMS.missing);
  await until(() => page.media.error?.code === 2, 'the error of the source', 40_000);
  expect(page.media.streamType).toBe('unknown');
  expect(page.skin.localName).toBe('video-skin');
  await until(
    () => (page.part('media-dialog-popup')?.getBoundingClientRect().height ?? 0) > 0,
    'the error dialog of the skin',
  );
});

it('gives the new skin the attributes and the other children of the old one', async () => {
  const page = mount(STREAMS.live(), (content) => {
    const skin = content.querySelector('video-skin');
    skin?.setAttribute('class', 'mine');
    skin?.setAttribute('style', 'display: block; aspect-ratio: 16 / 9');
    skin?.insertAdjacentHTML('beforeend', '<img slot="poster" src="/logo.svg" alt="" />');
  });
  await until(() => page.skin.localName === 'live-video-skin', 'the live skin');
  expect(page.skin.className).toBe('mine');
  expect(page.skin.style.aspectRatio).toBe('16 / 9');
  expect(page.skin.querySelector('img[slot="poster"]')).not.toBeNull();
});

it('starts from the live skin when the markup has it', async () => {
  const page = mount(STREAMS.hls, (content) => {
    const media = content.querySelector('mattebox-video') as Element;
    const skin = document.createElement('live-video-skin');
    content.querySelector('video-skin')?.replaceWith(skin);
    skin.append(media);
  });
  await until(() => page.skin.localName === 'video-skin', 'the on-demand skin');
  expect(page.seen).toEqual(['on-demand in video-skin']);
});

it('leaves a media element outside a stock skin where it is', async () => {
  const page = mount(STREAMS.live(), (content) => {
    const media = content.querySelector('mattebox-video') as Element;
    // No player around it either: a player without a container warns in the console.
    content.querySelector('auto-player')?.replaceWith(media);
  });
  await until(() => page.media.streamType === 'live', 'the live stream type');
  expect(page.skin.localName).toBe('div');
  expect(document.querySelector('live-video-skin')).toBeNull();
});

it('serves a media element that is in the markup when the scripts of the page run', async () => {
  // A page of its own: an element name takes one definition per page.
  const frame = track(document.createElement('iframe'));
  frame.style.width = '640px';
  frame.style.height = '400px';
  // The imports of the page of the examples, in its order, by the paths of this repository.
  frame.srcdoc = `<script type="module">
  import '/examples/html/auto-skin.js';
  import '/src/html/presets/hls.ts';
</script>
${markup.replace(/src="[^"]*"/, `src="${STREAMS.live()}" muted`)}`;
  document.body.append(frame);
  const page = (): Document | null => frame.contentDocument;
  await until(() => page()?.querySelector('live-video-skin'), 'the live skin', 40_000);
  const player = page()?.querySelector('auto-player') as HTMLElement & {
    store: { state: { liveEdgeStart: number } };
  };
  // The store of the player reads the media element, so the element found its player.
  await until(() => player.store.state.liveEdgeStart >= 0, 'the live edge in the store');
});

it('leaves an unrelated skin alone', () => {
  const host = track(document.createElement('div'));
  document.body.append(host);
  host.innerHTML = '<video-player><video-skin><div></div></video-skin></video-player>';
  const media = host.querySelector('div') as HTMLElement;
  Object.assign(media, { streamType: 'live' });
  media.dispatchEvent(new Event('streamtypechange'));
  expect(media.parentElement?.localName).toBe('video-skin');
});
