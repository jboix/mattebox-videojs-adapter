// The enforced budgets, min+gzip. kB is 1000 bytes. Needs `pnpm build`.
// Budgets use 10 kB increments. Measurements keep their original precision.
//
// size-limit leaves every peer dependency out of a bundle. The first three
// budgets are therefore the code of this package alone. The remaining budgets put the
// engine back in, because the engine is what a preset entry adds to a page.
const withEngine = (config) => ({ ...config, external: ['@videojs/*', 'react', 'react/*'] });

module.exports = [
  {
    // The code of this package behind `@mattebox/videojs`.
    name: 'adapter',
    path: 'dist/index.js',
    gzip: true,
    // Measured 6.11 kB.
    limit: '10 kB',
  },
  {
    // The adapter, `defineMatteboxVideo` and `defineMatteboxAudio`.
    name: 'html',
    path: 'dist/html/index.js',
    gzip: true,
    // Measured 6.39 kB.
    limit: '10 kB',
  },
  {
    // The adapter, `createMatteboxVideo` and `createMatteboxAudio`.
    name: 'react',
    path: 'dist/react/index.js',
    gzip: true,
    // Measured 6.59 kB.
    limit: '10 kB',
  },
  {
    // What `<mattebox-video>` adds to a Video.js page with the smallest preset: the element and the engine.
    name: 'html/hls with the engine',
    path: 'dist/html/presets/hls.js',
    modifyEsbuildConfig: withEngine,
    gzip: true,
    // Measured 61.31 kB.
    limit: '70 kB',
  },
  {
    // The same with every stage of the engine.
    name: 'html/full with the engine',
    path: 'dist/html/presets/full.js',
    modifyEsbuildConfig: withEngine,
    gzip: true,
    // Measured 108.91 kB.
    limit: '110 kB',
  },
  ...['hls', 'full'].map((preset) => ({
    name: `react/${preset} with the engine`,
    path: `dist/react/presets/${preset}.js`,
    modifyEsbuildConfig: withEngine,
    gzip: true,
    limit: preset === 'hls' ? '70 kB' : '110 kB',
  })),
];
