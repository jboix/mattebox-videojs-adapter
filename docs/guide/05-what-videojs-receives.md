# 05 What Video.js receives

Video.js reads a media element through its player store. This chapter lists
what the adapter puts there from the engine, and what a pick in a menu does
in the engine.

Play, pause, seek, time, duration, buffered ranges, volume, playback rate,
fullscreen and picture-in-picture come from the inner `<video>`, as for any
media element.

| In Video.js                        | From the engine                                            | A pick in Video.js                    |
| ---------------------------------- | ---------------------------------------------------------- | ------------------------------------- |
| Quality menu, `videoRenditionList` | `engine.quality.selectable`, lowest bitrate first          | Pins the rendition. Auto ends the pin |
| `activeVideoRendition`             | `engine.quality.playing`                                   |                                       |
| Audio menu, `audioTrackList`       | The audio tracks the engine can select                     | Selects the track in the engine       |
| Captions menu, `textTrackList`     | The subtitle tracks, with name, language and kind          | Selects the track. Off deselects it   |
| Chapters, `chaptersCues`           | `engine.chapters.all`, with the `chapters` stage           |                                       |
| Scrub images, `thumbnailsTrack`    | `engine.thumbnails.all`, with the `thumbnails` stage       |                                       |
| Error dialog, `error`              | Each fatal engine error, as a `MediaError`                 |                                       |
| Live button, `liveEdgeStart`       | `engine.live.edge`                                         | Seeks to the edge the engine plays at |
| `streamType`, `targetLiveWindow`   | Whether the presentation is live, and how its window moves |                                       |
| Analytics, `getMediaEngineName()`  | `'mattebox'`                                               |                                       |

## Quality

- The menu lists the renditions the engine offers a quality menu. It leaves out what the browser cannot play.
- The order is the lowest bitrate first, whatever the order of the manifest.
- A pick pins that rendition. The engine switches to it and stays on it.
- Auto ends the pin, and the engine chooses again.
- The active rendition is the one that plays at the current time. After a pick it changes when the new rendition reaches the screen.
- A quality constraint on the engine hides no entry. It bounds what Auto chooses.
- `maxAutoResolution` and the size of the element bound what Auto chooses too. See [chapter 04](04-sources-and-drm.md#caps-on-automatic-quality).

## Audio

- The menu lists the audio tracks of the stream that the engine can select.
- A track without a name gets the name of its language in the language of the browser. DASH manifests often name no track.
- One track without a name and without a language has an empty label and an empty kind. The menu of Video.js writes its own word for it, in the language of the player.
- An audio description without a label keeps the kind `descriptions`, and the menu of Video.js writes that kind.
- Two or more such tracks have the labels `1`, `2`, and so on.
- The kind is `main` for the default track, `alternative` for another one, and `descriptions` for an audio description.

## Captions

- The menu lists the subtitle tracks with the name and the language of the manifest, in the order of the manifest.
- A track for the deaf and hard of hearing has the kind `captions`. The others have the kind `subtitles`.
- One track without a name and without a language has an empty label. The menu of Video.js writes its own word for it.
- Two or more such tracks have the labels `1`, `2`, and so on.
- Forced subtitle tracks are not listed. The engine shows them by itself when its `forced-subtitles` stage is loaded.
- After a source change, the menu lists the tracks of the new source only.
- A `<track>` child of the element is listed too, unchanged.
- The captions button of Video.js turns on the track that matches the language of the browser, because each track carries its language.
- The cues show on the native text track, so the caption settings of the browser apply.

## Errors

A fatal engine error becomes a Video.js `MediaError` on an `error` event.
The error dialog of the skin shows it.

| Engine error category                    | `error.code`                     |
| ---------------------------------------- | -------------------------------- |
| `network`                                | 2, `MEDIA_ERR_NETWORK`           |
| `manifest`                               | 4, `MEDIA_ERR_SRC_NOT_SUPPORTED` |
| `manifest`, a failed live refresh        | 2, `MEDIA_ERR_NETWORK`           |
| `media`                                  | 3, `MEDIA_ERR_DECODE`            |
| `media`, a codec the browser cannot play | 4, `MEDIA_ERR_SRC_NOT_SUPPORTED` |
| `drm`                                    | 5, `MEDIA_ERR_ENCRYPTED`         |
| `config`, `internal`                     | 100, `MEDIA_ERR_CUSTOM`          |

- `error.context` is the code of the engine, such as `NETWORK_HTTP_STATUS`.
- `error.data` is the engine error itself.
- An error the engine recovers from is not reported.
- A new source clears the error.

## Live

- `streamType` is `'live'` for a live presentation and `'on-demand'` for the rest. You can set it to override what the engine detects.
- `streamType` is `'unknown'` until the engine knows the type. For HLS, the first media playlist says it.
- `liveEdgeStart` is the position the engine plays a live stream at: the end of the window less the hold-back.
- `targetLiveWindow` is 0 for a window that slides, `Infinity` for one that keeps its past, and `NaN` on demand.
- A seek past the live edge goes to the edge of the engine. The live button of Video.js seeks to the end of the seekable range, where playback would stall.
- The element fires `progress` when the end of a live window moved. Video.js reads the end of a live stream at that event, and WebKit fires none while a media source plays.

The live player of Video.js has no stream type in its store. Add
`streamTypeFeature` to the features of your player if your interface reads
it.

## The live player of Video.js

Video.js has one player and skin for on demand and another for live. It
does not switch between them by the stream type, so your page chooses.
`<mattebox-video>` and `MatteboxVideo` work in both.

|                   | On demand                                 | Live                                          |
| ----------------- | ----------------------------------------- | --------------------------------------------- |
| HTML imports      | `@videojs/html/video/player` and `/skin`  | `@videojs/html/live-video/player` and `/skin` |
| HTML elements     | `<video-player>`, `<video-skin>`          | `<live-video-player>`, `<live-video-skin>`    |
| React style sheet | `@videojs/react/video/skin.css`           | `@videojs/react/live-video/skin.css`          |
| React components  | `VideoPlayer`, `VideoSkin`                | `LiveVideoPlayer`, `LiveVideoSkin`            |
| React import      | `@videojs/react/video`                    | `@videojs/react/live-video`                   |
| Seek bar and time | yes                                       | no                                            |
| Live button       | no                                        | yes                                           |
| Menus             | quality, audio, captions, speed           | captions                                      |
| Live in the store | no `liveEdgeStart`, no `targetLiveWindow` | `liveEdgeStart` and `targetLiveWindow`        |

In HTML:

```html
<script type="module">
  import '@videojs/html/live-video/player';
  import '@videojs/html/live-video/skin';
  import '@mattebox/videojs/html/hls';
</script>

<live-video-player>
  <live-video-skin style="display: block; width: 100%; aspect-ratio: 16 / 9">
    <mattebox-video src="https://example.com/live/master.m3u8" playsinline></mattebox-video>
  </live-video-skin>
</live-video-player>
```

In React:

```tsx
import '@videojs/react/live-video/skin.css';
import { MatteboxVideo } from '@mattebox/videojs/react/hls';
import { LiveVideoPlayer, LiveVideoSkin } from '@videojs/react/live-video';

export function LivePlayer({ src }: { src: string }) {
  return (
    <LiveVideoPlayer>
      <LiveVideoSkin style={{ width: '100%', aspectRatio: '16 / 9' }}>
        <MatteboxVideo src={src} playsInline />
      </LiveVideoSkin>
    </LiveVideoPlayer>
  );
}
```

- The live button is lit while playback is at the live edge. A click on it seeks to the edge the engine plays at.
- The live skin has no slider. You can [add a DVR slider](09-live-seek-bar.md) below the player.
- Read `wallClockTime` for the [broadcast time](07-engine-features.md#wall-clock-time).
- If you learn the stream type after loading, read `streamType` at `streamtypechange`.

## The stock skin of the stream

A page that plays both kinds of stream can show the stock skin of each. The
examples have the code:
[The stock skins, by stream type](../../examples/README.md#the-stock-skins-by-stream-type).
[Chapter 01](01-html.md#on-demand-and-live) explains the HTML version and
[chapter 02](02-react.md#on-demand-and-live) the React version.

| Stream type | Skin on the page                                     |
| ----------- | ---------------------------------------------------- |
| `on-demand` | The stock on-demand skin                             |
| `live`      | The stock live skin                                  |
| `unknown`   | The skin that is there. At first, the on-demand skin |

- One player holds both skins. It has the features of the on-demand player and the live feature, so every control of both skins works.
- The stream loads once. A change of skin keeps the media element, the engine and the stream, and playback goes on.
- The type is unknown from a new source until the engine knows it. The skin stays, so the buffering indicator stays too.
- The type stays unknown when a source fails to load. The skin stays, and it shows its error dialog.
- Two streams of the same type in a row keep the same skin.
- Video.js hides the control bar of a skin until playback starts. Until the first stream has a type, the on-demand skin therefore shows its play button only.
- A change of skin builds new controls. It closes fullscreen and an open menu, and the focus leaves the controls.
- A `streamType` that you set changes the skin too.
- The live skin has no seek bar, no time display, and no quality or audio menu. The example of [chapter 09](09-live-seek-bar.md) adds the first two.

## Example

Read the lists from the store of an HTML player, and pick the French audio
track:

```ts
const player = document.querySelector('video-player');
const { state } = player.store;

console.log(state.videoRenditionList.map((rendition) => rendition.height));
console.log(state.textTrackList.map((track) => [track.label, track.language]));

const french = state.audioTrackList.find((track) => track.language === 'fr');
if (french) state.selectAudioTrack(french.id);
```
