# @mattebox/videojs

[![Quality](https://github.com/jboix/mattebox-videojs-adapter/actions/workflows/quality.yml/badge.svg)](https://github.com/jboix/mattebox-videojs-adapter/actions/workflows/quality.yml)
[![npm version](https://img.shields.io/npm/v/@mattebox/videojs)](https://www.npmjs.com/package/@mattebox/videojs)
[![node](https://img.shields.io/badge/node-%3E%3D20.19-brightgreen)](https://nodejs.org)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

`@mattebox/videojs` lets [Video.js 10](https://videojs.org) play HLS and DASH
through the [Mattebox](https://github.com/jboix/mattebox) streaming engine.
You get a media element for HTML and a media component for React. The
player, the store and the skins of Video.js drive them as they drive a
`<video>`. The package adds no player interface of its own. If you already use Video.js, replace the media inside your skin and keep your player.

## Install

For HTML:

```sh
npm install @mattebox/videojs mattebox @videojs/html@~10.9.0
```

For React:

```sh
npm install @mattebox/videojs mattebox @videojs/react@~10.9.0
```

`mattebox` and the Video.js packages are peer dependencies, so your app
decides their versions. This release works with Video.js 10.9 and Mattebox
0.21.

## HTML

Import the player and the skin of Video.js, then one preset entry of this
package. The import registers `<mattebox-video>`.

```html
<script type="module">
  import '@videojs/html/video/player';
  import '@videojs/html/video/skin';
  import '@mattebox/videojs/html/hls';
</script>

<video-player>
  <video-skin>
    <mattebox-video src="https://example.com/stream/master.m3u8" playsinline></mattebox-video>
  </video-skin>
</video-player>
```

The quality, audio and captions menus of the skin list what the stream has.
See [Getting started in HTML](docs/guide/01-html.md).

## React

Import a ready `MatteboxVideo` component and use it where Video.js takes a
media component.

```tsx
import '@videojs/react/video/skin.css';
import { MatteboxVideo } from '@mattebox/videojs/react/hls';
import { VideoPlayer, VideoSkin } from '@videojs/react/video';

export function Player() {
  return (
    <VideoPlayer>
      <VideoSkin>
        <MatteboxVideo src="https://example.com/stream/master.m3u8" playsInline />
      </VideoSkin>
    </VideoPlayer>
  );
}
```

See [Getting started in React](docs/guide/02-react.md).

## Live playback

Use the [stock live player and skin](docs/guide/05-what-videojs-receives.md#the-live-player-of-videojs)
for live streams. The live button returns to the playback edge.

- Read `media.wallClockTime` for the [broadcast time](docs/guide/07-engine-features.md#wall-clock-time).
- Add an [optional DVR slider](docs/guide/09-live-seek-bar.md) below the player.
- [Switch skins automatically](examples/README.md#the-stock-skins-by-stream-type) if the same player handles live and on-demand streams.

## Choose a preset

Use `hls` for HLS with fMP4 segments and `dash` for DASH. Use `dual`
when one player needs both. See [presets and stages](docs/guide/03-stages.md)
for MPEG-TS, low latency and encrypted streams.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/size-chart-dark.svg">
  <img alt="What the mattebox-video element adds to a Video.js page for each engine preset, min+gzip, Video.js not counted. The figures are in the chart." src="docs/size-chart-light.svg">
</picture>

Each row is the element and the engine preset it loads. `pnpm run size-chart`
regenerates the chart.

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

`<preset>` is the name of an engine preset, such as `hls`, `dash-drm` or
`full`. The README of Mattebox lists them:
[Presets](https://github.com/jboix/mattebox/blob/main/README.md#presets).

You can also name the stages yourself. See
[Declaring stages](docs/guide/03-stages.md).

`defineMatteboxAudio` and `createMatteboxAudio` give an `<audio>` for the
audio player of Video.js. See [An audio player](docs/guide/10-audio.md).

## Browsers

The package supports the browsers Video.js 10 supports: Chrome and Edge 111,
Firefox 121, and Safari 16.4 on macOS and iPadOS. The engine needs Media
Source Extensions, which Safari on iPhone has from iOS 17.1.

## Not yet

This version does not do these things. Each one needs work in this package.

- AirPlay does not hand the stream to an Apple TV.
- Cast does not hand the stream to a Chromecast.

## Documentation

- [Guide](docs/guide/README.md): how to use the package, one chapter per topic.
- [Limits](docs/guide/08-limits.md): what the package depends on and where it guesses.
- [Examples](examples/README.md): the stock skins by stream type, and a seek bar for live streams, to copy.
- [Mattebox guide](https://github.com/jboix/mattebox/blob/main/docs/guide/README.md): the engine, its stages and its configuration.
- [Video.js documentation](https://videojs.org/docs): the player, the skins and the store.

To try it, clone the repository and run `pnpm install` and `pnpm run demo`.
The demo has an HTML page and a React page. You choose the stream and the
preset. The demo starts with `full` so you can switch between HLS and DASH without changing presets. Basic playback gives you one file. Choose a live stream and select
**Live clock and DVR** to preview and download the optional controls.

## Contributing

See the [contributing guide](docs/CONTRIBUTING.md). Participation is governed
by the [Code of Conduct](docs/CODE_OF_CONDUCT.md). Vulnerabilities go through
[SECURITY.md](docs/SECURITY.md). Barriers for people with disabilities go
through the [accessibility statement](docs/ACCESSIBILITY.md).

## License

MIT, see [LICENSE](LICENSE).
