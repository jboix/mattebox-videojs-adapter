# 10 An audio player

This chapter plays a stream in the audio player of Video.js. The package has
an element and a component that wrap an `<audio>`.

Use them for a stream without video, such as a radio stream or a podcast.

## In HTML

`defineMatteboxAudio` registers `<mattebox-audio>` with the stages you name.
The package has no preset entry for audio, so you call the factory.

```ts
import '@videojs/html/audio/player';
import '@videojs/html/audio/skin';
import { defineMatteboxAudio } from '@mattebox/videojs/html';
import hls from 'mattebox/presets/hls';

defineMatteboxAudio({ stages: () => hls.stages() });
```

```html
<audio-player>
  <audio-skin>
    <mattebox-audio src="https://example.com/radio/master.m3u8"></mattebox-audio>
  </audio-skin>
</audio-player>
```

- Import the player before you call the factory, as for `<mattebox-video>`.
- The factory takes the options of `defineMatteboxVideo`. See [chapter 03](03-stages.md#your-own-stages).
- The default tag is `mattebox-audio`. Pass `tag` for another name.
- The element has `src`, `source`, `engine`, `adapter`, `error`, `streamType` and `load()`, as `<mattebox-video>` has. See [chapter 01](01-html.md#the-element).
- `<source>` children work as in `<mattebox-video>`.

## In React

`createMatteboxAudio` returns the component. Call it once, outside your
components.

```tsx
import '@videojs/react/audio/skin.css';
import { createMatteboxAudio } from '@mattebox/videojs/react';
import { AudioPlayer, AudioSkin } from '@videojs/react/audio';
import hls from 'mattebox/presets/hls';

const MatteboxAudio = createMatteboxAudio({ stages: () => hls.stages() });

export function Player({ src }: { src: string }) {
  return (
    <AudioPlayer>
      <AudioSkin>
        <MatteboxAudio src={src} />
      </AudioSkin>
    </AudioPlayer>
  );
}
```

- The component renders an `<audio>` and takes its props.
- `src`, `source`, `ref` and `mediaRef` work as in `MatteboxVideo`. See [chapter 02](02-react.md#props).
- `ref` is the `<audio>` element. `mediaRef` is a `MatteboxAudioAdapter`.

## What the audio media has

| Part                                  | In the audio media |
| ------------------------------------- | ------------------ |
| `src`, `source`, `<source>` children  | Yes                |
| DRM                                   | Yes                |
| `preload`                             | Yes                |
| Audio tracks                          | Yes                |
| Text tracks and chapters              | Yes                |
| Errors, stream type and live state    | Yes                |
| Poster, picture size                  | No                 |
| Fullscreen and picture-in-picture     | No                 |
| Caps on automatic quality in `source` | No                 |

- The media has the members that Video.js gives its own audio media. The video members are absent, so a skin shows no control for them.
- The stock audio skin of Video.js has no audio track menu. Read `audioTracks` on the media to list the tracks, or build a menu of your own.

## Live audio

Video.js has a live audio player and a live audio skin. The media is the
same.

| Framework | Player                | Skin                | From                           |
| --------- | --------------------- | ------------------- | ------------------------------ |
| HTML      | `<live-audio-player>` | `<live-audio-skin>` | `@videojs/html/live-audio/...` |
| React     | `LiveAudioPlayer`     | `LiveAudioSkin`     | `@videojs/react/live-audio`    |

## A stream with video

You can give the audio media a stream that has video. Its sound plays.

- The engine downloads the video too. The adapter keeps it at the smallest rendition of the stream.
- The three cap fields of `source` do nothing in the audio media.
- A stream without video costs less data. Use one when you have it.

## Start of playback

Chrome can refuse to start an `<audio>` before the first click or key press
on the page, also a muted one. `autoplay` can therefore wait for the user in
an audio player, where a muted `<video>` starts at once.

## Example

```html
<!doctype html>
<html lang="en">
  <body>
    <audio-player>
      <audio-skin>
        <mattebox-audio preload="none"></mattebox-audio>
      </audio-skin>
    </audio-player>

    <script type="module">
      import '@videojs/html/audio/player';
      import '@videojs/html/audio/skin';
      import { defineMatteboxAudio } from '@mattebox/videojs/html';
      import hls from 'mattebox/presets/hls';

      defineMatteboxAudio({ stages: () => hls.stages() });

      const media = document.querySelector('mattebox-audio');
      media.src = 'https://example.com/radio/master.m3u8';

      media.addEventListener('loadstart', () => {
        for (const track of media.audioTracks) console.log(track.label);
      });
    </script>
  </body>
</html>
```

`preload="none"` loads nothing before the user presses play. See
[chapter 04](04-sources-and-drm.md#preload).
