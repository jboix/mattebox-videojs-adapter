import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { packageAlias } from '../test/fixtures/alias.js';
import { fixtureServer } from '../test/fixtures/server.js';

// The `sideEffects` field of package.json names the preset entries alone, and it covers every
// file of this repository. An example can register an element when it is imported, as the HTML
// script registers `<auto-player>`. A build drops such a registration unless a hook says the
// file has effects, so this plugin says it for every file of `examples/`.
function keepExamples(): Plugin {
  return {
    name: 'keep-examples',
    transform: {
      filter: { id: /[\\/]examples[\\/]/ },
      handler: () => ({ moduleSideEffects: true }),
    },
  };
}

export default defineConfig({
  // The streams of the tests and their license server, served from this origin.
  plugins: [fixtureServer(), keepExamples()],
  // The pages import the package by its name, as your code does.
  resolve: { alias: packageAlias },
  build: {
    rolldownOptions: {
      input: {
        html: fileURLToPath(new URL('./index.html', import.meta.url)),
        react: fileURLToPath(new URL('./react.html', import.meta.url)),
      },
      onLog(level, log, handler) {
        // Video.js and this package mark their React files "use client" for server frameworks.
        // The React compiler runtime marks itself "use no memo". A browser bundle drops both without effect.
        const inDependency = /[\\/]node_modules[\\/]/.test(log.id ?? '');
        const expected =
          log.code === 'MODULE_LEVEL_DIRECTIVE' &&
          (log.message.includes('"use client"') ||
            (inDependency && log.message.includes('"use no memo"')));
        if (!expected) handler(level, log);
      },
    },
  },
});
