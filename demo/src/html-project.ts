import type { MatteboxSource } from '@mattebox/videojs';
import skin from '../../examples/html/auto-skin.js?raw';
import {
  asObject,
  attribute,
  copy,
  dvrFile,
  engineImports,
  factoryCall,
  file,
  type Generator,
  sourceLiteral,
} from './project.js';

/** The lines that give a `<mattebox-video>` a source object. A source that fits in `src` needs none. */
function sourceLines(source: MatteboxSource | null): string[] {
  const object = asObject(source);
  if (object === null) return [];
  return [
    '',
    "const media = document.querySelector('mattebox-video');",
    `media.source = ${sourceLiteral(object)};`,
  ];
}

/** The markup of an example, with the URL of the source on its `<mattebox-video>`, or with no URL there. */
function withSource(markup: string, source: MatteboxSource | null): string {
  const src =
    source === null || asObject(source) !== null ? '' : ` src="${attribute(source.src ?? '')}"`;
  return (
    markup
      .trimEnd()
      // A function, so a `$` in the URL is not read as a pattern of the replacement.
      .replace(/<mattebox-video(?: src="[^"]*")?/, () => `<mattebox-video${src}`)
  );
}

/** A module script for a page of HTML. */
function moduleScript(lines: readonly string[]): string[] {
  return [
    '<script type="module">',
    ...lines.flatMap((entry) => entry.split('\n')).map((line) => (line === '' ? '' : `  ${line}`)),
    '</script>',
  ];
}

export const htmlProject: Generator = (composition, source, live, example) => {
  const auto = example === 'auto';
  const dvr = example === 'dvr';
  const kind = live || dvr ? 'live-video' : 'video';
  const player = auto ? 'auto-player' : `${kind}-player`;
  const script = [
    ...(auto
      ? ["import './auto-skin.js';"]
      : [`import '@videojs/html/${kind}/player';`, `import '@videojs/html/${kind}/skin';`]),
    ...engineImports(composition, 'html'),
    ...(dvr ? ["import { mountDvr } from './dvr.js';"] : []),
    ...factoryCall(composition, 'html'),
    // A manifest or license URL can contain the closing tag of the module script.
    ...sourceLines(source).map((line) => line.replaceAll('<', '\\x3c')),
    ...(dvr
      ? ['', "mountDvr(document.querySelector('mattebox-video'), document.querySelector('#dvr'));"]
      : []),
  ];
  const markup = `<${player}>
  <${kind}-skin>
    <mattebox-video playsinline></mattebox-video>
  </${kind}-skin>
</${player}>`;
  const page = file(
    'index.html',
    'html',
    [
      ...moduleScript(script),
      '',
      withSource(markup, source),
      ...(dvr ? ['<div id="dvr"></div>'] : []),
    ],
    'Load the player before registering the media element.',
  );
  return {
    name: 'player-html',
    files: [
      page,
      ...(auto
        ? [
            copy(
              'examples/html/auto-skin.js',
              'ts',
              skin,
              'Switch skins when the stream type changes.',
            ),
          ]
        : []),
      ...(dvr ? [dvrFile] : []),
    ],
  };
};
