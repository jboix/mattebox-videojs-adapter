# 09 A seek bar for live streams

The [stock live player](05-what-videojs-receives.md#the-live-player-of-videojs)
plays live streams and has a live button. Add this example if viewers
need to seek back in the stream.

Copy [dvr.js](../../examples/dvr.js) beside your page. The example uses a
native range input below the player. It leaves the skin unchanged.

## HTML

```html
<script type="module">
  import '@videojs/html/live-video/player';
  import '@videojs/html/live-video/skin';
  import '@mattebox/videojs/html/hls';
  import { mountDvr } from './dvr.js';

  mountDvr(document.querySelector('mattebox-video'), document.querySelector('#dvr'));
</script>

<live-video-player>
  <live-video-skin>
    <mattebox-video src="https://example.com/live/master.m3u8" playsinline></mattebox-video>
  </live-video-skin>
</live-video-player>
<div id="dvr"></div>
```

If you remove the player, call the cleanup function that `mountDvr` returns.

## React

Copy [dvr.d.ts](../../examples/dvr.d.ts) alongside `dvr.js` for TypeScript.

```tsx
import '@videojs/react/live-video/skin.css';
import { LiveVideoPlayer, LiveVideoSkin } from '@videojs/react/live-video';
import { MatteboxVideo } from '@mattebox/videojs/react/hls';
import { useEffect, useRef, useState } from 'react';
import type { MatteboxAdapter } from '@mattebox/videojs';
import { mountDvr } from './dvr.js';

export function App() {
  const [media, setMedia] = useState<MatteboxAdapter | null>(null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (media && host.current) return mountDvr(media, host.current);
  }, [media]);

  return (
    <>
      <LiveVideoPlayer>
        <LiveVideoSkin>
          <MatteboxVideo src="https://example.com/live/master.m3u8" mediaRef={setMedia} playsInline />
        </LiveVideoSkin>
      </LiveVideoPlayer>
      <div ref={host} />
    </>
  );
}
```

## How the slider works

- The slider starts at the first available time in the range that contains `liveEdgeStart`.
- It ends at the playback edge. Older ranges across a gap stay out of the slider.
- The slider hides when the edge has no seekable history.
- Home seeks to the start of the current range. End and **Go live** return to the edge.
- The clock shows [broadcast time](07-engine-features.md#wall-clock-time) in the viewer's timezone when the stream has dates.

## Try it

Run `pnpm run demo` and choose a local live stream. Select **Live clock and DVR**
under **Integration**. You can download the files for the selected framework.
