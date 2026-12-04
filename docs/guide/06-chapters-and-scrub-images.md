# 06 Chapters and scrub images

The time slider of Video.js divides itself at chapters, and shows a preview
image while you scrub. This chapter covers where the two come from: the
manifest, or a file you name.

## From the manifest

Add the `chapters` stage and the `thumbnails` stage of the engine. The
adapter gives Video.js what they read from the manifest.

```ts
import { defineMatteboxVideo } from '@mattebox/videojs/html';
import hls from 'mattebox/presets/hls';
import chapters from 'mattebox/stages/chapters';
import thumbnails from 'mattebox/stages/thumbnails';

defineMatteboxVideo({
  stages: () => hls.stages({ stages: [chapters(), thumbnails()] }),
});
```

| Stage        | What it reads from the manifest                            | In Video.js       |
| ------------ | ---------------------------------------------------------- | ----------------- |
| `chapters`   | The chapters document that an HLS session data entry names | `chaptersCues`    |
| `thumbnails` | An HLS image playlist, or a DASH image track with a grid   | `thumbnailsTrack` |

- The `full` preset has both stages. The other presets have neither.
- The adapter adds a `chapters` text track and a `metadata` text track with the label `thumbnails` to the `<video>`. Video.js reads both kinds.
- Each track is listed while it has cues. A stream without chapters lists no chapters track.
- Chapters that you load with `engine.chapters.load()` or `engine.chapters.set()` reach Video.js the same way.
- Scrub images that you load with `engine.thumbnails.load()` reach Video.js the same way.
- A live DASH image track with no end gives no scrub images. The engine cannot list its tiles.

See [Chapters](https://github.com/jboix/mattebox/blob/main/docs/guide/15-chapters.md)
and [Thumbnails](https://github.com/jboix/mattebox/blob/main/docs/guide/10-thumbnails.md)
in the Mattebox guide.

## From a file

Give Video.js a WebVTT file in a `<track>` child of the element. This needs
no stage.

```html
<mattebox-video src="https://example.com/stream/master.m3u8" playsinline>
  <track kind="metadata" label="thumbnails" src="https://example.com/stream/storyboard.vtt" default />
  <track kind="chapters" src="https://example.com/stream/chapters.vtt" srclang="en" default />
</mattebox-video>
```

- A `<track>` child comes before the track of the manifest. Video.js reads the first track of each kind, so your file wins.
- The browser fetches a `<track>` file itself. The request hooks of the engine do not see it.

## Track children

`<track>` children work in HTML and in React. The adapter keeps them in the
`<video>` when the engine attaches and detaches.

```tsx
<MatteboxVideo src={src} playsInline>
  <track kind="chapters" src="/chapters.vtt" srcLang="en" default />
</MatteboxVideo>
```

`<source>` children work too. They do not go into the `<video>`. The engine
loads the first one it can play, see
[chapter 04](04-sources-and-drm.md#source-children).

## The rendition-names stage

The audio and captions menus show the label of each track. The adapter
takes it from the name in the manifest, or from the language of the track.
The quality menu of Video.js writes its labels from the height of each
rendition.

You can leave the `rendition-names` stage out of your stage list. It still
matters when your own code asks the engine for the name of a track in a
given locale with `engine.renditionNames.nameOf()`.

## Example

A player that shows the chapters and the scrub images of the manifest, on
the `full` preset:

```html
<script type="module">
  import '@videojs/html/video/player';
  import '@videojs/html/video/skin';
  import '@mattebox/videojs/html/full';
</script>

<video-player>
  <video-skin>
    <mattebox-video src="https://example.com/stream/master.m3u8" playsinline></mattebox-video>
  </video-skin>
</video-player>
```
