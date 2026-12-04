# 04 Sources and DRM

This chapter covers what you can say about a source: its URL, its type, a
start position, `<source>` children, caps on automatic quality, `preload`,
license servers and engine options.

## src

`src` is the manifest URL. It is an attribute and a property in HTML, and a
prop in React.

```ts
media.src = 'https://example.com/stream/master.m3u8';
```

The engine reads the format from the URL and the response. A new `src` loads
in the same engine. An empty `src` unloads the stream.

## source

`source` is an object with the URL and the rest. It is a property in HTML
and a prop in React. Setting `src` keeps the other fields of `source`.

```ts
media.source = {
  src: 'https://example.com/stream/manifest',
  type: 'application/dash+xml',
  start: 600,
};
```

| Field                                                                | Meaning                                                                                |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `src`                                                                | The manifest URL                                                                       |
| `type`                                                               | The MIME type, for a URL that does not show the format                                 |
| `start`                                                              | The position the stream starts at, in seconds                                          |
| `drm`                                                                | License servers per key system. See [DRM](#drm)                                        |
| `maxAutoResolution`, `capRenditionToPlayerSize`, `minAutoResolution` | Caps on automatic quality. See [Caps on automatic quality](#caps-on-automatic-quality) |
| `engine.mattebox`                                                    | Engine options for this source. See [Engine options](#engine-options)                  |

A new `src`, `type` or `start` loads the source again in the same engine.
The element dispatches `sourcechange`, then `emptied` and `loadstart`.

A source object is compared by identity. Assign a new object to change the
source, and keep the same object to keep it.

## source children

`<source>` children give the element a list of URLs. While `src` is empty,
the engine loads the first child it can play.

```html
<mattebox-video playsinline>
  <source src="https://example.com/stream/manifest.mpd" type="application/dash+xml" />
  <source src="https://example.com/stream/master.m3u8" type="application/vnd.apple.mpegurl" />
</mattebox-video>
```

```tsx
<MatteboxVideo playsInline>
  <source src="https://example.com/stream/manifest.mpd" type="application/dash+xml" />
  <source src="https://example.com/stream/master.m3u8" type="application/vnd.apple.mpegurl" />
</MatteboxVideo>
```

With the `hls` preset, both examples play the second child.

- The engine can play a child when one of its stages reads the `type`.
- A child without a `type` counts as playable. The engine reads the format from the response.
- A child without a `src` is passed over.
- `src` and the URL of `source` win over the children.
- When `src` becomes empty, the element plays a child.
- A `source` without a URL gives its `start`, `drm` and engine options to the child.
- `currentSrc` is the URL of the chosen child. `src` stays empty.

The element chooses when a load starts, as a `<video>` does.

- A child you add while nothing is loaded starts a load.
- A child you add, change or remove while a stream is loaded changes nothing. Call `load()` to choose again.
- When the engine can play no child, nothing loads and no error is reported.
- When the load of the chosen child fails, the element reports the error. It does not try the next child.

The children do not reach the inner `<video>`, so the browser loads none of
them itself. In React, a `<source>` must be a direct child of the component.

## Caps on automatic quality

Three fields of `source` bound what automatic quality chooses. They have
the names and the meaning Video.js gives them for its own engines.

```ts
media.source = {
  src: 'https://example.com/stream/master.m3u8',
  maxAutoResolution: '720p',
};
```

| Field                      | Default  | Meaning                                                                  |
| -------------------------- | -------- | ------------------------------------------------------------------------ |
| `maxAutoResolution`        | none     | The highest resolution automatic quality reaches                         |
| `capRenditionToPlayerSize` | `true`   | Automatic quality stops at the smallest rendition that fills the element |
| `minAutoResolution`        | `'720p'` | How far down the size of the element can bring that cap                  |

- A cap hides no entry of the quality menu. A pick in the menu can go past it.
- A resolution is a pixel count: `'1080p'` is 1920 by 1080 pixels. A wider picture of the same height is above it.
- When every rendition is above `maxAutoResolution`, the smallest one plays.
- The element is measured in device pixels. The cap follows the element when its size changes.
- A rendition fills the element when it is as wide or as high as the element.
- `minAutoResolution` is not a lowest quality. On a slow network, automatic quality still goes under it.
- `minAutoResolution` never raises `maxAutoResolution`.
- A new value applies to the stream that plays. It loads nothing again.
- The audio media reads none of the three fields. See [chapter 10](10-audio.md#a-stream-with-video).

The adapter writes one constraint on the engine, named `element-size`. See
[chapter 08](08-limits.md#the-size-cap-of-the-engine).

## preload

The `preload` attribute says how much the engine fetches before playback
is asked for.

```html
<mattebox-video src="https://example.com/stream/master.m3u8" preload="none"></mattebox-video>
```

| `preload`               | What the engine fetches before playback         |
| ----------------------- | ----------------------------------------------- |
| `none`                  | Nothing                                         |
| `metadata`              | The manifest                                    |
| `auto`, or no attribute | The stream, up to the buffer goal of the engine |

- The stream loads when you call `play()`, when the player starts playback, or when `preload` changes to `auto`.
- An element with `autoplay` loads at once, whatever `preload` says.
- While a source waits, `currentSrc` is its URL. The duration and the track lists are empty.
- A new source on a paused element waits too. A new source on a playing element loads at once.

## DRM

`source.drm` names a license server per key system, in the shape Video.js
uses for its own media elements.

```ts
media.source = {
  src: 'https://example.com/protected/master.m3u8',
  drm: {
    'com.widevine.alpha': { licenseUrl: 'https://license.example.com/widevine' },
    'com.microsoft.playready': { licenseUrl: 'https://license.example.com/playready' },
    'com.apple.fps': {
      licenseUrl: 'https://license.example.com/fairplay',
      serverCertificateUrl: 'https://license.example.com/fairplay.cer',
    },
  },
};
```

The engine needs its DRM stages for this. Use a `-drm` preset, or add
`eme-core` and the stage of each key system to your own list.

- The license servers go to the `eme-core` stage before the stream loads.
- `serverCertificateUrl` is read for FairPlay only. The engine fetches no certificate for another key system.
- New license servers on the same stream apply to the next license request. The stream does not load again.
- A source without `drm` removes the license servers of the source before it.
- A source with `drm` on an engine without `eme-core` fails. `error.code` is 5 and `error.context` is `DRM_STAGE_MISSING`.

`source.drm` replaces the `licenseUrls` option of `eme-core`. Use one of the
two for the URLs.

For a token, a license request of your own, or retries, pass options to
`eme-core` through the factory. A stage you pass replaces the stage of the
same name in the preset.

```ts
import { defineMatteboxVideo } from '@mattebox/videojs/html';
import hlsDrm from 'mattebox/presets/hls-drm';
import emeCore from 'mattebox/stages/eme-core';

defineMatteboxVideo({
  stages: () =>
    hlsDrm.stages({
      stages: [
        emeCore({
          requestFilter: (request) => {
            request.headers.Authorization = `Bearer ${token}`;
          },
        }),
      ],
    }),
});
```

The [DRM chapter of the Mattebox guide](https://github.com/jboix/mattebox/blob/main/docs/guide/07-drm.md)
lists every option of `eme-core`.

## Engine options

`source.engine.mattebox` holds options for the engine that plays this
source.

```ts
media.source = {
  src: 'https://example.com/stream/master.m3u8',
  engine: {
    mattebox: {
      config: { bufferGoalSeconds: 40 },
      transport: { retry: { maxAttempts: 5 } },
    },
  },
};
```

| Field       | Meaning                                                                 |
| ----------- | ----------------------------------------------------------------------- |
| `config`    | Engine configuration. It goes over the `config` you gave the factory    |
| `transport` | Retries, request hooks and response hooks of the engine's network layer |

The engine takes these options when it is built. Options that differ from
the ones of the current engine build a new engine, and `engine` then
returns the new one. Options with equal values keep the engine.

A function in `transport` is compared by identity. Keep the same function
between sources, or each source builds a new engine.

## Example

A playlist of two protected streams, the second one from its tenth minute:

```ts
import '@mattebox/videojs/html/hls-drm';

const drm = {
  'com.widevine.alpha': { licenseUrl: 'https://license.example.com/widevine' },
};
const playlist = [
  { src: 'https://example.com/one/master.m3u8', drm },
  { src: 'https://example.com/two/master.m3u8', drm, start: 600 },
];

const media = document.querySelector('mattebox-video');
let index = 0;
media.source = playlist[index];
media.addEventListener('ended', () => {
  index += 1;
  if (index < playlist.length) media.source = playlist[index];
});
```
