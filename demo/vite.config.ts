import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { packageAlias } from '../test/fixtures/alias.js';
import { fixtureServer } from '../test/fixtures/server.js';

export default defineConfig({
  // The streams of the tests and their license server, served from this origin.
  plugins: [fixtureServer()],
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
