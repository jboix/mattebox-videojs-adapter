<h1>
  <img src="demo/public/logo.svg" width="44" height="44" align="absmiddle" alt="">
  @mattebox/videojs
</h1>

[![Quality](https://github.com/jboix/mattebox-videojs-adapter/actions/workflows/quality.yml/badge.svg)](https://github.com/jboix/mattebox-videojs-adapter/actions/workflows/quality.yml)
[![npm version](https://img.shields.io/npm/v/@mattebox/videojs)](https://www.npmjs.com/package/@mattebox/videojs)
[![node](https://img.shields.io/badge/node-%3E%3D20.19-brightgreen)](https://nodejs.org)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

`@mattebox/videojs` plays HLS and DASH in [Video.js 10](https://videojs.org)
through the [Mattebox](https://mattebox.ch/) streaming engine. It is a media
element for HTML and a media component for React. The player, the store and
the skins of Video.js drive them as they drive a `<video>`. You keep your
player and replace the media inside it.

Try it in the [demo](https://videojs.mattebox.ch/). You choose a stream and a
preset, and the page shows the code to copy.

## Quick start

### HTML

Install the package, the engine and Video.js:

```sh
npm install @mattebox/videojs mattebox @videojs/html@~10.9.0
```

Import the player and the skin of Video.js, then one preset of this package.
The import registers `<mattebox-video>`.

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

### React

Install the package, the engine and Video.js for React:

```sh
npm install @mattebox/videojs mattebox @videojs/react@~10.9.0
```

Use `MatteboxVideo` where Video.js takes a media component.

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

The quality, audio and captions menus of the skin list what the stream has.

The [guide](docs/guide/README.md) covers the rest, starting with
[Getting started in HTML](docs/guide/01-html.md) and
[Getting started in React](docs/guide/02-react.md).

## Presets

The last part of the import is an
[engine preset](https://mattebox.ch/docs/engine/presets-and-stages/#presets):
a fixed set of stages. Each preset has an HTML entry and a React entry of the
same name.

| Preset | Plays                                              |
| ------ | -------------------------------------------------- |
| `hls`  | HLS with fMP4 segments                             |
| `dash` | DASH                                               |
| `dual` | HLS and DASH                                       |
| `full` | Low-latency HLS and DASH, MPEG-TS segments and DRM |

A suffix adds to a preset: `-ts` for MPEG-TS segments, `-drm` for protected
content, `-ll` for low latency. [Declaring stages](docs/guide/03-stages.md)
lists every preset and shows how to name your own stages.

## Requirements

- Video.js 10.9 and Mattebox 0.23 or newer. They are peer dependencies, so your app decides their versions.
- React 18 or 19, for the React entries.
- Chrome and Edge 111, Firefox 121, and Safari 16.4 on macOS and iPadOS.
- iOS 17.1 for Safari on iPhone. The engine needs Media Source Extensions.

## Not yet

This version does not do these things. Each one needs work in this package.

- AirPlay does not hand the stream to an Apple TV.
- Cast does not hand the stream to a Chromecast.

## Documentation

- [Guide](docs/guide/README.md): how to use the package, one chapter per topic.
- [Demo](https://videojs.mattebox.ch/): streams and presets to try in the browser, in HTML and in React.
- [mattebox.ch](https://mattebox.ch/docs/videojs/): the guide on the website.
- [Live streams](docs/guide/05-what-videojs-receives.md#the-live-player-of-videojs): the live player of Video.js, and an [optional DVR slider](docs/guide/09-live-seek-bar.md).
- [Examples](examples/README.md): the stock skins by stream type and a seek bar for live streams, to copy.
- [Limits](docs/guide/08-limits.md): what the package depends on and where it guesses.
- [Mattebox documentation](https://mattebox.ch/docs/engine/): the engine, its stages and its configuration.
- [Video.js documentation](https://videojs.org/docs): the player, the skins and the store.

To run the demo yourself, clone the repository and run `pnpm install` and
`pnpm run demo`.

## Contributing

See the [contributing guide](docs/CONTRIBUTING.md). Participation is governed
by the [Code of Conduct](docs/CODE_OF_CONDUCT.md). Vulnerabilities go through
[SECURITY.md](docs/SECURITY.md). Barriers for people with disabilities go
through the [accessibility statement](docs/ACCESSIBILITY.md).

## License

MIT, see [LICENSE](LICENSE).
