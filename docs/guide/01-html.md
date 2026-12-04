# 01 Getting started in HTML

This chapter goes from install to a playing HLS stream in a Video.js player.

## Requirements

You need a bundler that resolves package `exports`, such as Vite. The package
is ESM and has no dependency of its own.

The package supports the browsers Video.js 10 supports: Chrome and Edge 111,
Firefox 121, and Safari 16.4 on macOS and iPadOS. The engine needs Media
Source Extensions, which Safari on iPhone has from iOS 17.1.

## Install

```sh
npm install @mattebox/videojs mattebox @videojs/html@~10.9.0
```

`mattebox` is the engine. `@videojs/html` is the player and the skins.
`@videojs/media` comes with `@videojs/html`.

## Register the element

Import one preset entry. The import registers `<mattebox-video>` with the
engine preset of that name.

```ts
import '@videojs/html/video/player';
import '@videojs/html/video/skin';
import '@mattebox/videojs/html/hls';
```

Import the player before the preset entry. A `<mattebox-video>` in the
markup of your page looks for its player once, when the import defines the
element.

`hls` plays HLS with fMP4 segments. [Chapter 03](03-stages.md) lists the
other presets and shows how to name your own stages.

## Add the player

Put `<mattebox-video>` where Video.js takes a `<video>`.

```html
<video-player>
  <video-skin style="display: block; width: 100%; aspect-ratio: 16 / 9">
    <mattebox-video src="https://example.com/stream/master.m3u8" playsinline></mattebox-video>
  </video-skin>
</video-player>
```

The element registers itself with the `<video-player>` around it. The play
button, the time slider and the menus of the skin now drive the engine.

A live stream takes the live player and skin of Video.js instead:
`<live-video-player>` and `<live-video-skin>`. See
[chapter 05](05-what-videojs-receives.md#the-live-player-of-videojs).

## On demand and live

Use the player above when you know the stream type. If one player handles
both kinds of stream, you can [switch skins automatically](../../examples/README.md#the-stock-skins-by-stream-type).
The [DVR example](09-live-seek-bar.md) works independently of skin switching.

## The element

`<mattebox-video>` wraps a `<video>` in its shadow root. It has the members
of a `<video>` and the ones below.

| Member          | Kind                | Meaning                                                                     |
| --------------- | ------------------- | --------------------------------------------------------------------------- |
| `wallClockTime` | Read only           | Broadcast date at the playhead, or `null`                                   |
| `src`           | attribute, property | The manifest URL. A new value loads in the same engine                      |
| `source`        | property            | A source object. See [chapter 04](04-sources-and-drm.md)                    |
| `engine`        | property, read only | The Mattebox engine, or `null` before the first load                        |
| `adapter`       | property, read only | The adapter that plays the inner `<video>`                                  |
| `currentSrc`    | property, read only | The URL the engine loaded: `src`, or the `<source>` child it chose          |
| `error`         | property, read only | The last fatal error of the source as a Video.js `MediaError`, or `null`    |
| `streamType`    | property            | `'on-demand'`, `'live'` or `'unknown'`. Set it to override what is detected |
| `load()`        | method              | Loads the current source again                                              |

Attributes such as `muted`, `autoplay`, `playsinline`, `poster` and
`crossorigin` go to the inner `<video>`.

The element dispatches `sourcechange` when `src` or `source` changes. It
dispatches the media events of the `<video>` too.

## Change the source

Set `src`. The engine unloads the stream and loads the new one. The menus
follow.

```ts
const media = document.querySelector('mattebox-video');

media.src = 'https://example.com/other/master.m3u8';
```

An empty `src` unloads the stream. An element with `<source>` children then
plays one of them, see [chapter 04](04-sources-and-drm.md#source-children).

## Reach the engine

The element builds its engine when it attaches the `<video>`, one step after
it enters the page. Read `engine` in a `loadstart` listener or later.

```ts
media.addEventListener('loadstart', () => {
  console.log(media.engine.stats.throughput);
});
```

Read `engine` each time you use it. New engine options in `source` replace
the engine, see [chapter 04](04-sources-and-drm.md#engine-options).

## Remove the element

Removing the element from the page destroys its adapter and its engine. An
element you move inside the page in one step keeps both.

## Example

```html
<!doctype html>
<html lang="en">
  <body>
    <video-player>
      <video-skin style="display: block; width: 100%; aspect-ratio: 16 / 9">
        <mattebox-video playsinline></mattebox-video>
      </video-skin>
    </video-player>
    <button id="next">Next stream</button>

    <script type="module">
      import '@videojs/html/video/player';
      import '@videojs/html/video/skin';
      import '@mattebox/videojs/html/hls';

      const media = document.querySelector('mattebox-video');
      media.src = 'https://example.com/first/master.m3u8';

      media.addEventListener('error', () => {
        console.error(media.error.code, media.error.context);
      });
      document.querySelector('#next').addEventListener('click', () => {
        media.src = 'https://example.com/second/master.m3u8';
      });
    </script>
  </body>
</html>
```
