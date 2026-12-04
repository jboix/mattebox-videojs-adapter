// A server imports the package to render a page. Nothing in it may need a browser at import time.
import { HTMLVideoAdapter } from '@videojs/media/dom';
import hls from 'mattebox/presets/hls';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

const entries = {
  ...import.meta.glob('../../src/index.ts'),
  ...import.meta.glob('../../src/html/index.ts'),
  ...import.meta.glob('../../src/react/index.ts'),
  ...import.meta.glob('../../src/html/presets/*.ts'),
  ...import.meta.glob('../../src/react/presets/*.ts'),
};

describe('in Node, without a DOM', () => {
  it('has no document and no custom element registry', () => {
    expect(typeof document).toBe('undefined');
    expect(typeof customElements).toBe('undefined');
  });

  it.each(Object.keys(entries))('imports %s', async (path) => {
    const module = (await entries[path]?.()) as Record<string, unknown>;
    expect(Object.keys(module).length).toBeGreaterThan(0);
  });

  it('finds the root, HTML and React entries and the 28 preset entries', () => {
    expect(Object.keys(entries).length).toBe(31);
  });

  it('returns an element class from defineMatteboxVideo and registers nothing', async () => {
    const { defineMatteboxVideo } = await import('../../src/html/index.js');
    expect(typeof defineMatteboxVideo({ stages: () => hls.stages() })).toBe('function');
  });

  it('renders the React component to a video element, without the src', async () => {
    const { MatteboxVideo } = await import('../../src/react/presets/hls.js');
    const html = renderToString(
      <MatteboxVideo src="https://media.example/master.m3u8" muted playsInline className="media" />,
    );
    expect(html).toBe('<video muted="" playsInline="" class="media"></video>');
  });

  it('renders the track children into the video, and no source child', async () => {
    const { MatteboxVideo } = await import('../../src/react/presets/hls.js');
    const html = renderToString(
      <MatteboxVideo muted>
        <source src="https://media.example/master.m3u8" type="application/vnd.apple.mpegurl" />
        <track kind="chapters" src="https://media.example/chapters.vtt" />
      </MatteboxVideo>,
    );
    expect(html).toBe(
      '<video muted=""><track kind="chapters" src="https://media.example/chapters.vtt"/></video>',
    );
  });

  it('renders the stock skin of the React auto skin example, and the media in the browser only', async () => {
    const { MatteboxVideo } = await import('../../src/react/presets/hls.js');
    const { AutoPlayer } = await import('../../examples/react/auto-skin.js');
    const html = renderToString(
      <AutoPlayer>
        <MatteboxVideo src="https://media.example/master.m3u8" playsInline />
      </AutoPlayer>,
    );
    expect(html).toContain('data-preset="video"');
    expect(html).not.toContain('<video');
  });

  it('builds no engine when an adapter is created', async () => {
    const { createMatteboxAdapter } = await import('../../src/index.js');
    let built = 0;
    const Adapter = createMatteboxAdapter({
      stages: () => {
        built += 1;
        return hls.stages();
      },
    });
    const media = new Adapter();
    media.src = 'https://media.example/master.m3u8';
    await Promise.resolve();
    expect(media.engine).toBeNull();
    expect(built).toBe(0);
    expect(media.source).toEqual({ src: 'https://media.example/master.m3u8' });
  });

  it('leaves the video adapter of Video.js without the track lists', async () => {
    const { MatteboxAdapter } = await import('../../src/index.js');
    expect('videoRenditions' in MatteboxAdapter.prototype).toBe(true);
    expect('videoRenditions' in HTMLVideoAdapter.prototype).toBe(false);
  });
});
