import type { MatteboxSource } from '@mattebox/videojs';
import dvr from '../../examples/dvr.js?raw';
import type { Composition } from './presets.js';

type Family = 'html' | 'react';

/** The grammars the code panel colours a file with. The TypeScript one reads JavaScript too. */
export type Language = 'html' | 'ts' | 'tsx';

export interface CodeFile {
  /** The name of the file, on its tab and in the archive. */
  readonly name: string;
  readonly language: Language;
  /** The content, which ends with a line break. */
  readonly text: string;
  /** One line about the file, above its code. */
  readonly about: string;
  /** The path in the repository of the file this one is a copy of. A file written for the page has none. */
  readonly origin?: string;
}

export interface Project {
  /** The name of the archive and of the folder in it. */
  readonly name: string;
  /** The page or the component first, then the files it uses. */
  readonly files: readonly CodeFile[];
}

/** `dual-ts-drm` as an identifier: `dualTsDrm`. */
function identifier(name: string): string {
  return name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
}

function quoted(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/** A value inside a double-quoted HTML attribute. */
export function attribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

/** A source as an object literal. */
export function sourceLiteral(source: MatteboxSource): string {
  const lines = [`src: ${quoted(source.src ?? '')},`];
  if (source.type !== undefined) lines.push(`type: ${quoted(source.type)},`);
  const systems = Object.entries(source.drm ?? {});
  if (systems.length > 0) {
    lines.push('drm: {');
    for (const [keySystem, system] of systems) {
      const fields = [`licenseUrl: ${quoted(system.licenseUrl)}`];
      if (system.serverCertificateUrl) {
        fields.push(`serverCertificateUrl: ${quoted(system.serverCertificateUrl)}`);
      }
      lines.push(`  ${quoted(keySystem)}: {`, ...fields.map((field) => `    ${field},`), '  },');
    }
    lines.push('},');
  }
  return `{\n${lines.map((line) => `  ${line}`).join('\n')}\n}`;
}

/** The imports that give the page its engine: a preset entry, or the factory with the stages. */
export function engineImports(composition: Composition, family: Family): string[] {
  const { preset, added } = composition;
  if (added.length === 0) {
    return family === 'html'
      ? [`import '@mattebox/videojs/html/${preset}';`]
      : [`import { MatteboxVideo } from '@mattebox/videojs/react/${preset}';`];
  }
  const factory = family === 'html' ? 'defineMatteboxVideo' : 'createMatteboxVideo';
  return [
    `import { ${factory} } from '@mattebox/videojs/${family}';`,
    `import ${identifier(preset)} from 'mattebox/presets/${preset}';`,
    ...added.map((stage) => `import ${identifier(stage)} from 'mattebox/stages/${stage}';`),
  ];
}

/** The call that builds the element or the component from a preset and added stages. No added stage needs none. */
export function factoryCall(composition: Composition, family: Family): string[] {
  if (composition.added.length === 0) return [];
  const stages = composition.added.map((stage) => `${identifier(stage)}()`).join(', ');
  const options = `{\n  stages: () => ${identifier(composition.preset)}.stages({ stages: [${stages}] }),\n}`;
  return [
    '',
    family === 'html'
      ? `defineMatteboxVideo(${options});`
      : `const MatteboxVideo = createMatteboxVideo(${options});`,
  ];
}

/**
 * The source, when it goes in the `source` object. A source with a URL
 * alone gives null: it goes in the `src` attribute.
 */
export function asObject(source: MatteboxSource | null): MatteboxSource | null {
  return source !== null && (source.type !== undefined || source.drm !== undefined) ? source : null;
}

/** A file from its lines. */
export function file(
  name: string,
  language: Language,
  lines: readonly string[],
  about: string,
): CodeFile {
  return { name, language, text: `${lines.join('\n')}\n`, about };
}

/** A file of `examples/`, as it is there. */
export function copy(origin: string, language: Language, text: string, about: string): CodeFile {
  const name = origin.slice(origin.lastIndexOf('/') + 1);
  return { name, language, text: `${text.trimEnd()}\n`, about, origin };
}

export type Example = 'basic' | 'dvr' | 'auto';
export type Generator = (
  composition: Composition,
  source: MatteboxSource | null,
  live: boolean,
  example: Example,
) => Project;

export const dvrFile = copy(
  'examples/dvr.js',
  'ts',
  dvr,
  'The clock and slider use the media you pass in.',
);
