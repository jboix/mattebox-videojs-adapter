// Two checks on the built entry modules. Needs `pnpm build`.
//
// 1. Plain Node imports every entry without an error and without a new
//    global. A server that renders a page imports them this way.
// 2. With a custom element registry, the preset entries under `html/` each
//    register `<mattebox-video>`, and no other entry registers anything. The
//    `sideEffects` field of package.json must name exactly those files.
//    `@videojs/html` registers two elements of its own at import time. They
//    are measured first and left out of the count.
import { spawnSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fail } from './lib/fail.mjs';

const ENTRIES = [
  'dist/index.js',
  'dist/html/index.js',
  'dist/react/index.js',
  ...globSync('dist/html/presets/*.js').sort(),
  ...globSync('dist/react/presets/*.js').sort(),
];

if (process.argv[2] === '--registry') {
  // Each run imports one entry with a registry that records the definitions.
  const defined = [];
  globalThis.customElements = {
    get: () => undefined,
    define: (tag) => defined.push(tag),
  };
  const target = process.argv[3];
  await import(target.startsWith('dist/') ? pathToFileURL(target).href : target);
  process.stdout.write(JSON.stringify(defined));
  process.exit(0);
}

if (ENTRIES.length < 4) fail('no built modules found; run pnpm build first');

const before = new Set(Object.getOwnPropertyNames(globalThis));
for (const entry of ENTRIES) {
  try {
    await import(pathToFileURL(entry).href);
  } catch (error) {
    fail(`${entry} cannot be imported in Node: ${error?.message ?? error}`);
  }
}
const leaked = Object.getOwnPropertyNames(globalThis).filter((key) => !before.has(key));
if (leaked.length > 0) fail(`importing the entries created globals: ${leaked.join(', ')}`);

/** The tags a module defines when a registry exists, read in a process of its own. */
function definedBy(target) {
  const run = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--registry', target], {
    encoding: 'utf8',
  });
  if (run.status !== 0) fail(`${target} failed with a registry: ${run.stderr}`);
  return JSON.parse(run.stdout);
}

const declared = JSON.parse(readFileSync('package.json', 'utf8')).sideEffects;
const theirs = new Set(definedBy('@videojs/html'));
const registering = [];
for (const entry of ENTRIES) {
  const defined = definedBy(entry).filter((tag) => !theirs.has(tag));
  const isDeclared = declared.some((glob) => matchesGlob(entry, glob.replace(/^\.\//, '')));
  if (defined.length > 0) registering.push(entry);
  if (defined.length > 0 && !isDeclared) {
    fail(`${entry} registers ${defined.join(', ')} and is not in "sideEffects"`);
  }
  if (isDeclared && defined.join() !== 'mattebox-video') {
    fail(`${entry} is in "sideEffects" and registered [${defined.join(', ')}]`);
  }
}

console.log(
  `side-effect audit passed (${ENTRIES.length} entries imported cleanly, ${registering.length} register an element)`,
);
