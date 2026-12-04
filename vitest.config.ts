import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { packageAlias } from './test/fixtures/alias.js';
import { fixtureServer } from './test/fixtures/server.js';

/**
 * The development build of Video.js prints this each time a player store
 * attaches to a media element before a container has registered.
 */
const NO_CONTAINER = 'controlsFeature requires a container element';

export default defineConfig({
  test: {
    // Most browser tests mount a player with no skin, so it has no container.
    // They read the store and need no activity tracking. Every other log prints.
    onConsoleLog: (log) => !log.includes(NO_CONTAINER),
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      // A preset entry is one call. Its stages run only for the presets the tests play.
      exclude: ['src/*/presets/**'],
      // `test:coverage` merges the Node tests and the Chromium browser tests.
      // v8 instruments Chromium only.
      // The measured figures on 2026-12-04 minus two points. Raise them when
      // coverage rises. Do not lower them to pass.
      thresholds: { statements: 96, branches: 92, functions: 98, lines: 98 },
      // json-summary and json feed the coverage comment on a pull request.
      reporter: ['text', 'json-summary', 'json'],
    },
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['test/node/**/*.test.{ts,tsx}'],
        },
      },
      {
        // The browser project runs its own Vite server, so the streams ride with it.
        plugins: [fixtureServer()],
        // The examples import the package by its name.
        resolve: { alias: packageAlias },
        // Named here so Vite bundles them before the first test. A dependency
        // it finds later reloads the page under a running test.
        optimizeDeps: {
          include: [
            '@videojs/html',
            '@videojs/html/audio/player',
            '@videojs/html/i18n/locales/de/register',
            '@videojs/html/live-video',
            '@videojs/html/live-video/player',
            '@videojs/html/live-video/skin',
            '@videojs/html/ui/slider-buffer',
            '@videojs/html/ui/time-slider',
            '@videojs/html/video/player',
            '@videojs/html/video/skin',
            '@videojs/media',
            '@videojs/media/dom',
            '@videojs/media/media-tracks',
            '@videojs/react',
            '@videojs/react/audio',
            '@videojs/react/live-video',
            '@videojs/react/video',
            'mattebox',
            'mattebox/presets/dash',
            'mattebox/presets/dual',
            'mattebox/presets/hls',
            'mattebox/presets/hls-drm',
            'mattebox/stages/transcript',
            'react',
            'react-dom',
            'react-dom/client',
            'react-dom/server',
            'react/jsx-dev-runtime',
          ],
        },
        test: {
          name: 'browser',
          include: ['test/browser/**/*.test.{ts,tsx}'],
          // The tests play media against a clock. One file at a time keeps
          // the decoders from missing it.
          fileParallelism: false,
          testTimeout: 60_000,
          hookTimeout: 30_000,
          retry: process.env.CI ? 2 : 0,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            // Room for the player the tests mount.
            viewport: { width: 800, height: 600 },
            // A screenshot of a test pattern says nothing about a missed deadline.
            screenshotFailures: false,
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
          },
        },
      },
    ],
  },
});
