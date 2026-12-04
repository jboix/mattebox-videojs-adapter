# 02 Getting started in React

This chapter goes from install to a playing HLS stream in a Video.js player
for React.

## Requirements

React 18 or 19. The browsers are the ones Video.js 10 supports, see
[chapter 01](01-html.md#requirements).

## Install

```sh
npm install @mattebox/videojs mattebox @videojs/react@~10.9.0
```

`mattebox` is the engine. `@videojs/react` is the player and the skins.
`@videojs/media` comes with `@videojs/react`.

## Render the component

Import `MatteboxVideo` from one preset entry and render it where Video.js
takes a media component.

```tsx
import '@videojs/react/video/skin.css';
import { MatteboxVideo } from '@mattebox/videojs/react/hls';
import { VideoPlayer, VideoSkin } from '@videojs/react/video';

export function Player({ src }: { src: string }) {
  return (
    <VideoPlayer>
      <VideoSkin style={{ width: '100%', aspectRatio: '16 / 9' }}>
        <MatteboxVideo src={src} playsInline />
      </VideoSkin>
    </VideoPlayer>
  );
}
```

`hls` plays HLS with fMP4 segments. [Chapter 03](03-stages.md) lists the
other presets and shows how to name your own stages.

A live stream takes the live player and skin of Video.js instead:
`LiveVideoPlayer` and `LiveVideoSkin`. See
[chapter 05](05-what-videojs-receives.md#the-live-player-of-videojs).

## On demand and live

Use the player above when you know the stream type. If one player handles
both kinds of stream, you can [switch skins automatically](../../examples/README.md#the-stock-skins-by-stream-type).
The [DVR example](09-live-seek-bar.md) works independently of skin switching.

## Props

`MatteboxVideo` renders a `<video>` and takes its props, with these
differences.

| Prop       | Meaning                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------- |
| `src`      | The manifest URL. It goes to the engine, not to the `<video>`                                 |
| `source`   | A source object. See [chapter 04](04-sources-and-drm.md)                                      |
| `ref`      | The `<video>` element                                                                         |
| `mediaRef` | The adapter. It has `wallClockTime`, `engine`, `error`, `source` and the members of the video |

- A new `src` loads in the same engine.
- A prop you stop passing returns to its default, so the stream unloads.
- With both props, `src` replaces the URL of `source`.
- A render with the same props loads nothing.
- `<track>` children go into the `<video>`.
- `<source>` children give the engine a list of URLs to choose from. See [chapter 04](04-sources-and-drm.md#source-children).

Keep a `source` object in state or in `useMemo`. A new object with equal
fields is a new source for React and for the adapter.

## Reach the engine

`mediaRef` gives you the adapter. Read `engine` from it in a `loadstart`
listener or later, and read it each time you use it.

```tsx
import type { MatteboxAdapter } from '@mattebox/videojs';
import { MatteboxVideo } from '@mattebox/videojs/react/hls';
import { useRef } from 'react';

export function Media({ src }: { src: string }) {
  const media = useRef<MatteboxAdapter>(null);
  return (
    <>
      <MatteboxVideo src={src} mediaRef={media} playsInline />
      <button type="button" onClick={() => media.current?.engine?.quality.auto()}>
        Automatic quality
      </button>
    </>
  );
}
```

## StrictMode

The component works under `StrictMode`. In development, React mounts a
component, unmounts it and mounts it again. The adapter, the engine and the
loaded source survive that. The source loads once, as in a production build.

## Server rendering

You can import every entry of the package on a server. The component
renders a `<video>` without a `src`, and it builds no engine. The engine
starts in the browser when React attaches the element.

The entries start with `'use client'`, so a React Server Component can
import the component directly.

## Example

```tsx
import '@videojs/react/video/skin.css';
import { MatteboxVideo } from '@mattebox/videojs/react/dual';
import { VideoPlayer, VideoSkin } from '@videojs/react/video';
import { useState } from 'react';

const STREAMS = [
  'https://example.com/first/master.m3u8',
  'https://example.com/second/manifest.mpd',
];

export function Player() {
  const [index, setIndex] = useState(0);
  return (
    <>
      <VideoPlayer>
        <VideoSkin style={{ width: '100%', aspectRatio: '16 / 9' }}>
          <MatteboxVideo src={STREAMS[index]} playsInline />
        </VideoSkin>
      </VideoPlayer>
      <button type="button" onClick={() => setIndex((index + 1) % STREAMS.length)}>
        Next stream
      </button>
    </>
  );
}
```
