# 07 Engine features

Video.js drives what its interface shows. The rest of the engine is yours
through `engine`, on the element in HTML and on the adapter in React. This
chapter lists what you reach there.

## Read the engine

`engine` is `null` until the element attaches its `<video>`. Read it in a
`loadstart` listener or later, and read it each time you use it.

```ts
const media = document.querySelector('mattebox-video');

media.addEventListener('loadstart', () => {
  media.engine.quality.constrain('page', { maxHeight: 720 });
});
```

In React, `mediaRef` gives you the adapter, see
[chapter 02](02-react.md#reach-the-engine).

A feature that needs a stage is `undefined` on an engine without that
stage. Add the stage through a factory, see [chapter 03](03-stages.md).

```ts
import { defineMatteboxVideo } from '@mattebox/videojs/html';
import hls from 'mattebox/presets/hls';
import trickPlay from 'mattebox/stages/trick-play';

defineMatteboxVideo({ stages: () => hls.stages({ stages: [trickPlay()] }) });
```

## What you reach

| Feature             | Through                     | Stage                 | Mattebox guide                                                                                      |
| ------------------- | --------------------------- | --------------------- | --------------------------------------------------------------------------------------------------- |
| Quality constraints | `engine.quality.constrain`  | none                  | [Quality and ABR](https://github.com/jboix/mattebox/blob/main/docs/guide/05-quality-and-abr.md)     |
| Trick play          | `engine.trick`              | `trick-play`          | [Trick play](https://github.com/jboix/mattebox/blob/main/docs/guide/16-trick-play.md)               |
| Transcript          | `engine.transcript`         | `transcript`          | [Audio and text](https://github.com/jboix/mattebox/blob/main/docs/guide/06-audio-and-text.md)       |
| Timed metadata      | `engine.metadata`           | `timed-metadata`      | [Audio and text](https://github.com/jboix/mattebox/blob/main/docs/guide/06-audio-and-text.md)       |
| Wall clock time     | `engine.pdt`                | `pdt`                 | [Live streaming](https://github.com/jboix/mattebox/blob/main/docs/guide/04-live-streaming.md)       |
| Latency             | `engine.live.latency`       | a live protocol stage | [Live streaming](https://github.com/jboix/mattebox/blob/main/docs/guide/04-live-streaming.md)       |
| Catch-up            | the stage options           | `live-catchup`        | [Live streaming](https://github.com/jboix/mattebox/blob/main/docs/guide/04-live-streaming.md)       |
| Stats and the trace | `engine.stats`              | none                  | [Diagnostics](https://github.com/jboix/mattebox/blob/main/docs/guide/12-diagnostics.md)             |
| Preload             | `engine.preload(url)`       | none                  | [Getting started](https://github.com/jboix/mattebox/blob/main/docs/guide/01-getting-started.md)     |
| Events              | `engine.on(name, listener)` | none                  | [Events and errors](https://github.com/jboix/mattebox/blob/main/docs/guide/09-events-and-errors.md) |

## Wall clock time

The HTML element and the React adapter expose `wallClockTime`. It returns
a `Date` at the playhead or `null` when the stream has no date or the
engine has no `pdt` stage. Every preset includes that stage.

Use `mediaRef` to get the adapter in React. In HTML, read the element directly.

```ts
const media = document.querySelector('mattebox-video');
const clock = document.querySelector('#clock');

media.addEventListener('timeupdate', () => {
  clock.textContent = media.wallClockTime?.toLocaleTimeString() ?? '';
});
```

## What to leave to the element

Some engine calls change what the adapter tracks. Use the element for them.

| Do not call                          | Use                                     |
| ------------------------------------ | --------------------------------------- |
| `engine.load()`, `engine.unload()`   | `src` and `source` of the element       |
| `engine.attach()`, `engine.detach()` | The element in the page, or the adapter |

`engine.quality.pin()`, `engine.quality.auto()`, `engine.tracks.select()`
and `engine.tracks.deselect()` are safe. The menus of Video.js follow them.

## Example

Trick play buttons next to a Video.js player:

```ts
import '@videojs/html/video/player';
import '@videojs/html/video/skin';
import { defineMatteboxVideo } from '@mattebox/videojs/html';
import hls from 'mattebox/presets/hls';
import trickPlay from 'mattebox/stages/trick-play';

defineMatteboxVideo({ stages: () => hls.stages({ stages: [trickPlay()] }) });

const media = document.querySelector('mattebox-video');
const rate = (value: number) => () => media.engine?.trick?.setRate(value);

document.querySelector('#rewind').addEventListener('click', rate(-8));
document.querySelector('#play').addEventListener('click', rate(1));
document.querySelector('#forward').addEventListener('click', rate(8));
```
