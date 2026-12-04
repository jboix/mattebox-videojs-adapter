# @mattebox/videojs guide

Each chapter covers one topic and ends with a working example. Read the
first one for your framework, then use the table.

| Chapter                                                         | You will learn                                                          |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [01 Getting started in HTML](01-html.md)                        | Install, register `<mattebox-video>`, play, read the element            |
| [02 Getting started in React](02-react.md)                      | Install, render `MatteboxVideo`, props, refs, server rendering          |
| [03 Declaring stages](03-stages.md)                             | Presets, your own stage list, why `stages` is a function                |
| [04 Sources and DRM](04-sources-and-drm.md)                     | `src`, `source`, `<source>` children, license servers, engine options   |
| [05 What Video.js receives](05-what-videojs-receives.md)        | Quality, audio, captions, errors, live state, the skin of the stream    |
| [06 Chapters and scrub images](06-chapters-and-scrub-images.md) | Chapters and preview images, from the manifest or from a file           |
| [07 Engine features](07-engine-features.md)                     | Trick play, constraints and more through `engine`                       |
| [08 Limits](08-limits.md)                                       | Internal exports of Video.js, the live window guess, a late quality pin |
| [09 A seek bar for live streams](09-live-seek-bar.md)           | An optional clock and DVR slider below the player                       |
| [10 An audio player](10-audio.md)                               | `<mattebox-audio>` and `MatteboxAudio` in the audio player of Video.js  |

The [Mattebox guide](https://github.com/jboix/mattebox/blob/main/docs/guide/README.md)
covers the engine itself. The [Video.js documentation](https://videojs.org/docs)
covers the player, the skins and the store.
