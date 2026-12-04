import types from '../../examples/dvr.d.ts?raw';
import skin from '../../examples/react/auto-skin.tsx?raw';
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

const hooks = `  const [media, setMedia] = useState<MatteboxAdapter | null>(null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (media && host.current) return mountDvr(media, host.current);
  }, [media]);
`;

function player(prefix: string, media: string, auto: boolean, dvr: boolean): string {
  if (auto)
    return `    <AutoPlayer>
      ${media}
    </AutoPlayer>`;
  const stock = `    <${prefix}Player>
      <${prefix}Skin>
        ${media}
      </${prefix}Skin>
    </${prefix}Player>`;
  if (!dvr) return stock;
  return `    <>
${stock.replace(/^/gm, '  ')}
      <div ref={host} />
    </>`;
}

export const reactProject: Generator = (composition, source, live, example) => {
  const auto = example === 'auto';
  const dvr = example === 'dvr';
  const kind = live || dvr ? 'live-video' : 'video';
  const prefix = live || dvr ? 'LiveVideo' : 'Video';
  const object = asObject(source);
  const prop = object ? ' source={source}' : source ? ` src="${attribute(source.src ?? '')}"` : '';
  const media = `<MatteboxVideo${prop}${dvr ? ' mediaRef={setMedia}' : ''} playsInline />`;
  const page = file(
    'App.tsx',
    'tsx',
    [
      ...(auto
        ? ["import { AutoPlayer } from './auto-skin.js';"]
        : [
            `import '@videojs/react/${kind}/skin.css';`,
            `import { ${prefix}Player, ${prefix}Skin } from '@videojs/react/${kind}';`,
          ]),
      ...engineImports(composition, 'react'),
      ...(dvr
        ? [
            "import { useEffect, useRef, useState } from 'react';",
            "import type { MatteboxAdapter } from '@mattebox/videojs';",
            "import { mountDvr } from './dvr.js';",
          ]
        : []),
      ...factoryCall(composition, 'react'),
      ...(object ? ['', `const source = ${sourceLiteral(object)};`] : []),
      '',
      'export function App() {',
      ...(dvr ? [hooks] : []),
      '  return (',
      player(prefix, media, auto, dvr),
      '  );',
      '}',
    ],
    'Render the media inside the Video.js player and skin.',
  );
  return {
    name: 'player-react',
    files: [
      page,
      ...(auto
        ? [
            copy(
              'examples/react/auto-skin.tsx',
              'tsx',
              skin,
              'Switch skins when the stream type changes.',
            ),
          ]
        : []),
      ...(dvr
        ? [
            dvrFile,
            copy('examples/dvr.d.ts', 'ts', types, 'Types for the shared JavaScript example.'),
          ]
        : []),
    ],
  };
};
