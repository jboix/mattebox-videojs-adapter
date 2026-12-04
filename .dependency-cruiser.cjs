// The import rules of the package. Each entry family loads only what its users installed.
module.exports = {
  forbidden: [
    {
      name: 'adapter-needs-no-ui-package',
      comment:
        'The adapter entry imports `@videojs/media` and `mattebox` only. ' +
        '`@videojs/html`, `@videojs/react` and `react` are optional peers.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/(html|react)/' },
      to: { path: 'node_modules/(@videojs/(html|react)|react|react-dom)/' },
    },
    {
      name: 'html-needs-no-react',
      comment: 'A page that uses the HTML element installs no React.',
      severity: 'error',
      from: { path: '^src/html/' },
      to: { path: '(^src/react/|node_modules/(@videojs/react|react|react-dom)/)' },
    },
    {
      name: 'react-needs-no-html-package',
      comment: 'A React app installs no `@videojs/html`.',
      severity: 'error',
      from: { path: '^src/react/' },
      to: { path: '(^src/html/|node_modules/@videojs/html/)' },
    },
    {
      name: 'only-preset-entries-register',
      comment:
        'The files under `html/presets` register an element at import time. ' +
        'No other module imports them, so no other entry has that side effect.',
      severity: 'error',
      from: { path: '^src/' },
      to: { path: '^src/html/presets/' },
    },
    {
      name: 'text-track-view-is-isolated',
      comment:
        'Only the adapter uses the text track view. The module goes when the engine ' +
        'names its native text tracks itself.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/adapter\\.ts$' },
      to: { path: '^src/text-tracks\\.ts$' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'peers-only',
      comment: 'The package has no runtime dependency of its own. Every import is a peer.',
      severity: 'error',
      from: { path: '^src' },
      to: {
        dependencyTypes: ['npm', 'npm-dev', 'npm-optional', 'npm-no-pkg', 'npm-unknown'],
        pathNot: 'node_modules/(@videojs/(html|media|react)|mattebox|react)/',
      },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      from: { orphan: true, pathNot: '\\.d\\.ts$|^src/(html|react)/presets/' },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types', 'default'],
    },
  },
};
