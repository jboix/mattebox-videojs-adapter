// The package name resolved to the source, for the demo and for the tests of
// the examples. They import the package by its name, as your code does, and
// need no build.
import { fileURLToPath } from 'node:url';
import type { Alias } from 'vite';

const src = fileURLToPath(new URL('../../src', import.meta.url));

export const packageAlias: Alias[] = [
  { find: /^@mattebox\/videojs\/(html|react)\/(.+)$/, replacement: `${src}/$1/presets/$2.ts` },
  { find: /^@mattebox\/videojs\/(html|react)$/, replacement: `${src}/$1/index.ts` },
  { find: /^@mattebox\/videojs$/, replacement: `${src}/index.ts` },
];
