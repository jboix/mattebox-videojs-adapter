// Banned TypeScript helpers and stray imports in the built output. Needs `pnpm build`.
import { globSync, readFileSync } from 'node:fs';
import { fail } from './lib/fail.mjs';

const BANNED = /__publicField|tslib|regenerator|__decorate|__createBinding|__spreadArray/;
// The package has no runtime dependency of its own: every bare import is a peer.
const PEERS = /^(mattebox|@videojs\/(html|media|react)|react)(\/|$)/;
const BARE_IMPORT = /from ['"]([^./'"][^'"]*)['"]/g;

const files = globSync('dist/**/*.js').sort();
if (files.length === 0) fail('no built modules found; run pnpm build first');

const banned = files.filter((file) => BANNED.test(readFileSync(file, 'utf8')));
if (banned.length > 0) fail('banned TypeScript construct found in the output', banned);

const stray = [];
for (const file of files) {
  for (const [, specifier] of readFileSync(file, 'utf8').matchAll(BARE_IMPORT)) {
    if (!PEERS.test(specifier)) stray.push(`${file}: ${specifier}`);
  }
}
if (stray.length > 0) fail('import of a package that is not a peer dependency', stray);

console.log(`emit check passed (${files.length} files)`);
