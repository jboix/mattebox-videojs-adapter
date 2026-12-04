# 08 Limits

This chapter lists what the package depends on, where it guesses, and what
it does late.

## Internal exports of Video.js

The package builds on seven exports that Video.js marks `@internal`.

| Export                                              | From                          | Used for                                     |
| --------------------------------------------------- | ----------------------------- | -------------------------------------------- |
| `CustomMediaElement`                                | `@videojs/media/dom`          | The element that wraps a `<video>`           |
| `HTMLAudioAdapter`                                  | `@videojs/media/dom`          | The base class of the audio adapter          |
| `MediaAttachMixin`                                  | `@videojs/html`               | The registration with the player element     |
| `MediaTracksMixin`                                  | `@videojs/media/media-tracks` | The rendition and audio track lists          |
| `useMediaInstance`, `useAttachMedia`, `useMediaRef` | `@videojs/react`              | The life of the adapter in a React component |

- Video.js builds its own media elements and components from the same exports. Its `<hls-video>` element is `MediaAttachMixin(CustomMediaElement('video', Adapter))` around its own adapter.
- Video.js has no export without the tag that registers a media with a player. The exports under these ones, `mediaContext` and `useMediaAttach`, carry the tag too.
- Two types that the adapter implements carry `@experimental`: `EngineAdapter` and `MediaVideoTrackCapability`.

Video.js can change or remove them in any release. The peer range of this
package therefore covers one minor line of Video.js: `~10.9.0`.

If an export goes, the build of this package fails. That is the intended
failure. A release of this package follows each minor release of Video.js.

Video.js pins its packages to each other at one exact version. Install the
same version of `@videojs/html`, `@videojs/react` and `@videojs/media`.

## The example for on demand and live

The example of
[The stock skins, by stream type](../../examples/README.md#the-stock-skins-by-stream-type)
is page code. It uses exports that Video.js documents, and it depends on three
things that Video.js does not promise.

- A stock skin works under any player that `createPlayer` returns. The skins find the player through one shared context.
- The source of Video.js tags `liveFeature` and `streamTypeFeature` as internal. Its documentation names both for a player of your own.
- The React skins style a `<video>` at any depth inside them. The example puts two `<slot>` elements between the skin and the video.

The browser tests of this repository run the example. They fail when a new
version of Video.js breaks one of these.

## The adapters of Video.js stay as they are

`MediaTracksMixin` adds the track lists to the class it is given. The
package gives it classes of its own, so `HTMLVideoAdapter` and
`HTMLAudioAdapter` of Video.js keep their members for the rest of your page.

## The audio media downloads video

The engine has no way to leave the video of a stream out. For an `<audio>`,
the adapter holds the video at the smallest rendition of the stream. See
[chapter 10](10-audio.md#a-stream-with-video).

## The live window is a guess

The engine does not report the type of an HLS playlist. The adapter derives
`targetLiveWindow` from how the live window moves.

- A live stream starts with `targetLiveWindow` 0.
- It becomes `Infinity` when the window grew and its start did not move. That is how an HLS `EVENT` playlist behaves.
- The change comes at the first playlist refresh, one segment after the load.
- A sliding window whose start has not moved yet reads as `Infinity` until it moves.

## The size cap of the engine

Every preset of the engine has the `abr-cap-size` stage. It writes a
constraint named `element-size` at each resize of the `<video>`, from the
height of the element, and without a lower bound.

- The adapter writes the same constraint after the stage, from the caps of `source`. One cap applies: the one of the adapter.
- The default differs from the engine alone. A small element is capped at 720p or more, not at its own height.
- Do not write `element-size` yourself. Use another name for a constraint of your own.
- A change of the device pixel ratio alone is read at the next resize.

## preload="metadata" stops at the manifest

The engine has no load that stops after the metadata. With
`preload="metadata"`, the adapter fetches the manifest ahead and holds the
load.

- Video.js has no duration and no track list until playback starts.
- The load takes the manifest that was fetched ahead, when playback starts within 30 seconds.

## Scrub images show late

The engine has no event for a change of its scrub images. The adapter reads
them when the engine reports a track change and when the `<video>` fires
`loadedmetadata`, `durationchange` or `progress`.

- Images that you load with `engine.thumbnails.load()` show at the next of those events.
- The chapters track and the thumbnails track stay on the `<video>` for its life. A text track cannot be removed. The adapter empties them and leaves an empty one out of `textTracks`.

## A pin made on the engine shows late

The engine has no event for a pin, for the end of a pin, or for a change of
the playing rendition. The adapter reads them when the `<video>` fires
`timeupdate`, `playing`, `seeked` or `resize`.

- `engine.quality.pin()` from your code shows in the quality menu at the next of those events.
- While the video is paused, it shows when playback goes on.
- A pick in the menu of Video.js shows at once.

## Load events

The adapter dispatches `emptied` and `loadstart` itself when it loads a
source, and it stops the pair the `<video>` fires for the same load. The
element fires its pair one step after the engine resets the Media Source.
Video.js clears its error on `emptied`, and an error from inside the load
would be lost.

## A detach takes one microtask

`detach` frees the `<video>` one microtask later. React `StrictMode`
detaches and attaches the same element in one step, and the source then
stays loaded.

- Another adapter of this package can attach the element in the step of the detach.
- Other code must wait one microtask before it takes the element.

## Children of the video

- The engine empties the `<video>` when it attaches. The adapter puts `<track>` children back.
- The engine refuses a `<video>` with a `src` attribute or a `<source>` child.
- The element and the component keep `<source>` children out of the `<video>`. The adapter receives them as data.
- A `<video>` you attach to an adapter yourself must have no `<source>` child.
- In React, a `<source>` inside a fragment or inside another component reaches the `<video>`, and the engine refuses it.
- A `<source>` child whose load fails ends the load. A `<video>` would try the next child.

## currentSrc

`currentSrc` is the URL the engine loaded. The inner `<video>` holds a
Media Source, and its own `currentSrc` is an object URL or empty.

## Tracks without a name

- A track with a language and no name gets the name of the language from the browser. That name is in the language of the browser, not of the player.
- One track without a name and without a language has an empty label. Video.js writes its own word for it, in the language of the player.
- Two or more such tracks are numbered `1`, `2`. The adapter cannot read the texts of Video.js, so it adds no word.
- An audio track with an empty label has an empty kind, unless it is an audio description. The menu of Video.js writes the kind before its own word.

## What is not there yet

The [README](../../README.md#not-yet) lists what this version does not do.
