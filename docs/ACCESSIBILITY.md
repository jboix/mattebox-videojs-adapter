# Accessibility

The package draws no controls. It gives the player of Video.js the tracks,
the labels and the captions that player needs to be accessible. Whether
your page meets [WCAG 2.2](https://www.w3.org/TR/WCAG22/) depends on the
skin you use and on your own interface.

## What the adapter does

- It lists each subtitle track with the name and the language of the manifest, so a menu reads as the publisher wrote it.
- It gives each track its language, so the captions button of Video.js can turn on the track that matches the language of the browser.
- It reports a subtitle track for the deaf and hard of hearing as `captions`.
- It reports an audio description as an audio track of kind `descriptions`.
- It leaves forced subtitle tracks out of the menu. The engine shows them by itself.
- It labels an audio track that has no name with the name of its language, in the language of the browser.
- Cues show on native text tracks, so the caption settings of the browser apply to them.

## How it is checked

- Browser tests check the names, languages and kinds in the player store, in Chromium, Firefox and WebKit.
- Node tests check the labels and the kinds.
- Biome's accessibility lint rules run on the code and on the demo.

## Known limitations

- Two or more tracks without a name and without a language are numbered `1`, `2`. One such track gets the word of Video.js for it.
- A stream without accessibility signals gives the adapter nothing to map. The adapter does not guess that a track is an audio description from its name.

## Report a barrier

[Open an accessibility issue](https://github.com/jboix/mattebox-videojs-adapter/issues/new?template=03_accessibility.yml)
and say what stopped you, with which stream, browser and assistive
technology. Every report is read. There is no fixed timeline for a fix.
