// Resolve the published files in a temporary app with only the peers of that entry.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { build } from 'esbuild';

const root = mkdtempSync(join(tmpdir(), 'mattebox-consumer-'));
try {
  const archive = join(root, 'package.tgz');
  execFileSync('pnpm', ['pack', '--out', archive]);
  for (const family of ['adapter', 'html', 'react']) {
    const app = join(root, family);
    const modules = join(app, 'node_modules');
    const pkg = join(modules, '@mattebox/videojs');
    mkdirSync(pkg, { recursive: true });
    execFileSync('tar', ['-xzf', archive, '--strip-components=1', '-C', pkg]);
    const peers = ['mattebox', '@videojs/media'];
    if (family !== 'adapter') peers.push(`@videojs/${family}`);
    if (family === 'react') peers.push('react', 'react-dom');
    for (const peer of peers) {
      const link = join(modules, peer);
      mkdirSync(dirname(link), { recursive: true });
      symlinkSync(resolve('node_modules', peer), link, 'junction');
    }
    const entry = family === 'adapter' ? '@mattebox/videojs' : `@mattebox/videojs/${family}/hls`;
    const contents = family === 'html' ? `import '${entry}';` : `export * from '${entry}';`;
    for (const treeShaking of [true, false]) {
      const result = await build({
        stdin: { contents, resolveDir: app },
        bundle: true,
        write: false,
        metafile: true,
        format: 'esm',
        treeShaking,
        minify: true,
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      });
      const files = Object.keys(result.metafile.inputs).join('\n');
      if (family !== 'react') assert.doesNotMatch(files, /\/(react|react-dom|@videojs\/react)\//);
      if (family !== 'html') assert.doesNotMatch(files, /\/@videojs\/html\//);
      assert.doesNotMatch(files, /\/(protocols\/dash-|stages\/eme-|presets\/full)/);
      if (family === 'html') {
        const tags = [];
        globalThis.customElements = { get: () => undefined, define: (tag) => tags.push(tag) };
        try {
          await import(
            `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}#${treeShaking}`
          );
          assert.equal(tags.filter((tag) => tag === 'mattebox-video').length, 1);
        } finally {
          delete globalThis.customElements;
        }
      }
    }
    console.log(`${entry} passed with tree shaking on and off`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
