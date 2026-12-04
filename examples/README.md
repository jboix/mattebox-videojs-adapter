# Examples

Start with one file for [HTML](../README.md#html) or [React](../README.md#react).
Choose the example that matches your application.

| Feature       | Example                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------- |
| Live playback | [Use the live player](../docs/guide/05-what-videojs-receives.md#the-live-player-of-videojs) |
| DRM           | [Configure a license server](../docs/guide/04-sources-and-drm.md)                           |
| Audio         | [Play an audio stream](../docs/guide/10-audio.md)                                           |
| Clock         | [Read the broadcast date](../docs/guide/07-engine-features.md#wall-clock-time)              |
| DVR           | [Add a slider below the player](../docs/guide/09-live-seek-bar.md)                          |
| Mixed streams | [Switch skins](#the-stock-skins-by-stream-type)                                             |

## The stock skins, by stream type

Three short files show the stock skin of Video.js for the stream: the
on-demand skin or the live skin. The media element stays when the skin
changes.

| File                                         | What it is                               |
| -------------------------------------------- | ---------------------------------------- |
| [`html/auto-skin.js`](html/auto-skin.js)     | The script of the HTML version           |
| [`html/auto-skin.html`](html/auto-skin.html) | The markup of the HTML version           |
| [`react/auto-skin.tsx`](react/auto-skin.tsx) | The React version, a player around media |

In HTML, copy `html/auto-skin.js`. Import it before the engine, because it
defines the player.

```html
<script type="module">
  import './auto-skin.js';
  import '@mattebox/videojs/html/hls';
</script>

<auto-player>
  <video-skin>
    <mattebox-video src="https://example.com/stream/master.m3u8" playsinline></mattebox-video>
  </video-skin>
</auto-player>
```

In React, copy `react/auto-skin.tsx`. Render the player around the media
component.

```tsx
import { MatteboxVideo } from '@mattebox/videojs/react/hls';
import { AutoPlayer } from './auto-skin.js';

export function Player() {
  return (
    <AutoPlayer>
      <MatteboxVideo src="https://example.com/stream/master.m3u8" playsInline />
    </AutoPlayer>
  );
}
```

- The stream loads once. A change of skin keeps the media element, the engine and the stream.
- The browser tests and the demo run these files.
- Each HTML player listens for changes inside its own element.
- React moves the media between skins through a portal. The media mounts after the first effect in the browser.

## A seek bar for live streams

Both pages use [dvr.js](dvr.js). Pass the media and an empty container to
`mountDvr`. See [the working examples](../docs/guide/09-live-seek-bar.md).
