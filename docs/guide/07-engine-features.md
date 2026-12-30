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

| Feature             | Through                     | Stage                 | Mattebox guide                                                          |
| ------------------- | --------------------------- | --------------------- | ----------------------------------------------------------------------- |
| Quality constraints | `engine.quality.constrain`  | none                  | [Quality and ABR](https://mattebox.ch/docs/engine/quality-and-abr/)     |
| Trick play          | `engine.trick`              | `trick-play`          | [Trick play](https://mattebox.ch/docs/engine/trick-play/)               |
| Transcript          | `engine.transcript`         | `transcript`          | [Audio and text](https://mattebox.ch/docs/engine/audio-and-text/)       |
| Timed metadata      | `engine.metadata`           | `timed-metadata`      | [Audio and text](https://mattebox.ch/docs/engine/audio-and-text/)       |
| Wall clock time     | `engine.pdt`                | `pdt`                 | [Live streaming](https://mattebox.ch/docs/engine/live-streaming/)       |
| Latency             | `engine.live.latency`       | a live protocol stage | [Live streaming](https://mattebox.ch/docs/engine/live-streaming/)       |
| Catch-up            | the stage options           | `live-catchup`        | [Live streaming](https://mattebox.ch/docs/engine/live-streaming/)       |
| Stats and the trace | `engine.stats`              | none                  | [Diagnostics](https://mattebox.ch/docs/engine/diagnostics/)             |
| Preload             | `engine.preload(url)`       | none                  | [Getting started](https://mattebox.ch/docs/engine/getting-started/)     |
| Events              | `engine.on(name, listener)` | none                  | [Events and errors](https://mattebox.ch/docs/engine/events-and-errors/) |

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

`engine.quality.pin()`, `engine.quality.auto()`, `engine.tracks.audio.select()`,
`engine.tracks.text.select()` and `engine.tracks.text.off()` are safe. The menus of Video.js follow them.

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
