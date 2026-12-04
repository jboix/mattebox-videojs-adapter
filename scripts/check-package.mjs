// publint and attw on the packed tarball. attw cannot expand wildcard exports,
// so every entry point is passed by name, and its build output must exist.
import { spawnSync } from 'node:child_process';
import { existsSync, globSync } from 'node:fs';
import { basename } from 'node:path';
import { fail } from './lib/fail.mjs';

const presets = (family) =>
  globSync(`src/${family}/presets/*.ts`)
    .sort()
    .map((file) => ({
      name: `${family}/${basename(file, '.ts')}`,
      built: `dist/${family}/presets/${basename(file, '.ts')}`,
    }));

const entrypoints = [
  { name: '.', built: 'dist/index' },
  { name: 'html', built: 'dist/html/index' },
  { name: 'react', built: 'dist/react/index' },
  ...presets('html'),
  ...presets('react'),
];
for (const { built } of entrypoints) {
  for (const file of [`${built}.js`, `${built}.d.ts`]) {
    if (!existsSync(file)) fail(`${file} is missing; run pnpm build`);
  }
}
console.log(`checking ${entrypoints.length} entry points`);

/** Runs a command through the shell, so `pnpm` resolves on every platform, and stops on failure. */
function run(command) {
  const result = spawnSync(command, { stdio: 'inherit', shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('pnpm exec publint');
run(
  [
    'pnpm exec attw --pack . --format table-flipped --no-emoji',
    '--ignore-rules cjs-resolves-to-esm',
    `--include-entrypoints ${entrypoints.map((entry) => entry.name).join(' ')}`,
  ].join(' '),
);
