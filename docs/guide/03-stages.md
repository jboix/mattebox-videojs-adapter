# 03 Declaring stages

The engine is a kernel plus stages. A stage is one capability: a protocol,
bitrate adaptation, a subtitle format. This chapter shows the two ways to
say which stages your element or component has.

## Presets

A preset is a fixed list of stages. Each engine preset that plays a stream
has an HTML entry and a React entry of the same name.

```ts
import '@mattebox/videojs/html/dual-drm';
```

```tsx
import { MatteboxVideo } from '@mattebox/videojs/react/dual-drm';
```

Every preset plays on demand and live, adapts quality, recovers, switches
audio, and shows WebVTT and CEA-608 captions. The name says what it adds:
`-ts` for MPEG-TS segments, `-drm` for protected content, `-ll` for low
latency.

| Preset        | Line             | MPEG-TS | DRM |
| ------------- | ---------------- | ------- | --- |
| `hls`         | HLS              |         |     |
| `hls-drm`     | HLS              |         | yes |
| `hls-ts`      | HLS              | yes     |     |
| `hls-ts-drm`  | HLS              | yes     | yes |
| `dash`        | DASH             |         |     |
| `dash-drm`    | DASH             |         | yes |
| `dual`        | HLS + DASH       |         |     |
| `dual-drm`    | HLS + DASH       |         | yes |
| `dual-ts`     | HLS + DASH       | yes     |     |
| `dual-ts-drm` | HLS + DASH       | yes     | yes |
| `hls-ll`      | LL-HLS           |         |     |
| `dash-ll`     | LL-DASH          |         |     |
| `dual-ll`     | LL-HLS + LL-DASH |         |     |
| `full`        | LL-HLS + LL-DASH | yes     | yes |

A preset entry adds the stages of its preset to your bundle and no others.
See [Size per preset](https://mattebox.ch/docs/engine/presets-and-stages/#size-per-preset)
for the size of each engine preset.

An HTML preset entry registers `<mattebox-video>` when it is imported. The
first registration of a tag stays, so import one preset entry per page.

## Your own stages

The factories take the stages you name. Use them to add a stage to a preset,
to leave one out, or to list every stage yourself.

In HTML, `defineMatteboxVideo` registers the element.

```ts
import { defineMatteboxVideo } from '@mattebox/videojs/html';
import hlsCmaf from 'mattebox/protocols/hls-cmaf';
import abr from 'mattebox/stages/abr';
import textWebvtt from 'mattebox/stages/text-webvtt';
import textWebvttSegmented from 'mattebox/stages/text-webvtt-segmented';

defineMatteboxVideo({
  stages: () => [hlsCmaf(), abr(), textWebvtt(), textWebvttSegmented()],
});
```

In React, `createMatteboxVideo` returns the component. Call it once, outside
your components.

```tsx
import { createMatteboxVideo } from '@mattebox/videojs/react';
import hls from 'mattebox/presets/hls';
import trickPlay from 'mattebox/stages/trick-play';

export const MatteboxVideo = createMatteboxVideo({
  stages: () => hls.stages({ stages: [trickPlay()] }),
});
```

`hls.stages()` returns the stages of the `hls` preset. Its `stages` option
adds stages or replaces one of the same name, and its `without` option
leaves stages out by name.

| Option   | Factory | Meaning                                                            |
| -------- | ------- | ------------------------------------------------------------------ |
| `stages` | both    | A function that returns new stage instances                        |
| `config` | both    | Engine configuration for every source, such as `bufferGoalSeconds` |
| `tag`    | HTML    | The element name. Default `mattebox-video`                         |

`defineMatteboxVideo` returns the element class. A second call with a tag
that is taken registers nothing and returns the class that holds the tag.

## Why `stages` is a function

A stage instance holds the state of one engine. The adapter builds one
engine per element, and a new engine when the engine options of a source
change. Each engine needs stage instances of its own, so the adapter calls
your function once per engine.

Return new instances from the function. Do not create the stages outside it
and return the same array.

## Without a player element

`createMatteboxAdapter` returns the adapter class behind both factories. Use
it when you build your own element or drive Video.js without its player
element.

```ts
import { createMatteboxAdapter } from '@mattebox/videojs';
import hls from 'mattebox/presets/hls';

const Adapter = createMatteboxAdapter({ stages: () => hls.stages() });

const media = new Adapter();
media.src = 'https://example.com/stream/master.m3u8';
media.attach(document.querySelector('video'));
```

`attach` takes a `<video>` that has no `src` and no `<source>` child.
`detach` frees the element one microtask later. `destroy` drops the engine.

- A detach and an attach of the same element in one step change nothing. The source stays loaded.
- Another adapter of this package can attach the element in the step of the detach.
- Wait one microtask after `detach` before you give the element to other code.
- `sourceChildren` takes a list of `{ src, type }` to choose from. See [chapter 04](04-sources-and-drm.md#source-children).

## Entry points

| Import                             | You get                                                               |
| ---------------------------------- | --------------------------------------------------------------------- |
| `@mattebox/videojs`                | `createMatteboxAdapter`, `MatteboxAdapter` and the types              |
| `@mattebox/videojs/html`           | `defineMatteboxVideo({ stages, config, tag })`, `defineMatteboxAudio` |
| `@mattebox/videojs/html/<preset>`  | `<mattebox-video>` registered with that engine preset, at import time |
| `@mattebox/videojs/react`          | `createMatteboxVideo({ stages, config })`, `createMatteboxAudio`      |
| `@mattebox/videojs/react/<preset>` | A `MatteboxVideo` component with that engine preset                   |

Only the `html/<preset>` entries have an import-time effect. Every other
entry registers nothing, and every entry can be imported on a server.

`defineMatteboxAudio` and `createMatteboxAudio` give an `<audio>` for the
audio player of Video.js. See [chapter 10](10-audio.md).

## Example

A page with HLS, DRM and a larger buffer, under its own tag:

```ts
import '@videojs/html/video/player';
import '@videojs/html/video/skin';
import { defineMatteboxVideo } from '@mattebox/videojs/html';
import hlsDrm from 'mattebox/presets/hls-drm';

defineMatteboxVideo({
  tag: 'protected-video',
  stages: () => hlsDrm.stages(),
  config: { bufferGoalSeconds: 40 },
});
```

```html
<video-player>
  <video-skin>
    <protected-video src="https://example.com/protected/master.m3u8" playsinline></protected-video>
  </video-skin>
</video-player>
```
