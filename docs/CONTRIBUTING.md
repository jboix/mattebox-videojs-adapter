# Contributing to @mattebox/videojs

Thanks for contributing. Agents working in this repository also follow
[AGENTS.md](../AGENTS.md). Participation is governed by the
[Code of Conduct](./CODE_OF_CONDUCT.md).

## Setup

```sh
corepack enable
pnpm install
pnpm exec playwright install chromium firefox webkit   # browser tests (Vitest browser mode)
pnpm run verify    # everything CI checks
```

`verify` runs:

| Step                          | Tool                          | Checks                                                        |
| ----------------------------- | ----------------------------- | ------------------------------------------------------------- |
| `pnpm run lint`               | Biome                         | Formatting and lint rules                                     |
| `pnpm run docs:check`         | remark                        | Markdown formatting, broken links and anchors                 |
| `pnpm run typecheck`          | tsc                           | Type errors                                                   |
| `pnpm run depcruise`          | dependency-cruiser            | Which entry may import which package, cycles                  |
| `pnpm run knip`               | knip                          | Dead code, unused exports and dependencies                    |
| `pnpm run build`              | tsc                           | ESM and types in `dist/`                                      |
| `pnpm run check:emit`         | scripts/check-emit.mjs        | Banned TS constructs, imports that are not peers              |
| `pnpm run check:side-effects` | scripts/side-effect-audit.mjs | Every entry imports in Node, only preset entries register     |
| `pnpm exec size-limit`        | size-limit                    | The budgets in `.size-limit.cjs`, min+gzip                    |
| `pnpm run check:package`      | scripts/check-package.mjs     | Checks entry points and bundles isolated consumer apps        |
| `pnpm run demo:build`         | Vite                          | The demo builds                                               |
| `pnpm run check:demo`         | Playwright                    | Checks the built HTML and React pages against local streams   |
| `pnpm run test`               | Vitest                        | Node tests, and browser tests in Chromium, Firefox and WebKit |

`pnpm run demo` serves the demo: an HTML page and a React page with the same
content. Vite prints the address. Each page plays a list of public streams, the
test streams of this repository, an SRG SSR programme you search for, or a URL
you type. You choose the preset on the page, and the page shows what the engine
reports. The test streams play without a network.

The GitHub Page workflow publishes the demo at
[videojs.mattebox.ch](https://videojs.mattebox.ch/) on each push to `main`.
The site is static, so it builds with `--mode pages`, which leaves out the
two local live streams. The demo server writes their playlists at each request.

The code panel starts with one file. `demo/src/html-project.ts` and
`demo/src/react-project.ts` generate the page for the selected stream.
Only the optional examples add files from `examples/`.

`pnpm run check:package` packs the library and bundles three temporary apps.
Each app gets only the peers for its entry. The check runs esbuild with tree
shaking on and off. It needs `tar` on your path.

`pnpm run fixtures` generates the test streams again. It needs ffmpeg, and you need it only to
change the streams: they are committed.

Requirements: Node 26.13 or later, pnpm via corepack (version pinned in
`packageManager`).

## Rules

Each of these is checked automatically or in review:

1. **No dependency of its own.** The package imports its peers only:
   `mattebox`, `@videojs/media`, `@videojs/html`, `@videojs/react` and
   `react`. `dependency-cruiser` and the emit check enforce this.
2. **Each entry loads what its users installed.** The adapter entry imports
   no `@videojs/html`, `@videojs/react` or `react`. The HTML entries import
   no React. The React entries import no `@videojs/html`.
3. **Only `src/html/presets/` has import-time effects.** Every other module
   registers nothing. The `sideEffects` field of `package.json` names those
   files, and the side-effect audit checks it.
4. **Every entry imports in plain Node.** People render Video.js on a
   server. Nothing at module level may need a DOM.
5. **No code from Video.js.** Video.js is Apache-2.0 and this package is MIT.
   Write from the behaviour, not from the source.
6. **The engine is not worked around in silence.** Where the engine lacks an
   event or a fact, the code says why in one line next to the workaround.
7. **The text track view stays in `src/text-tracks.ts`.** Only the adapter
   imports it. A change in the engine may make it unnecessary.
8. **Banned TypeScript:** non-const `enum`, `namespace`, parameter properties,
   decorators.
9. **Tests need no network.** They play the streams in `test/fixtures/`.
   Each behaviour has a test that fails without it.

## The examples

The browser tests and the demo run the files of `examples/`.
`examples/README.md` and chapter 09 of the guide show the pages that import
them.

A page imports `auto-skin.js` before the preset entry. A browser test loads
a page with that order, and fails when the script imports the engine itself.

1. Change the file.
2. Run `pnpm run test:node`. `test/node/docs.test.ts` fails when a page of the documentation differs from `examples/html/auto-skin.html`, or imports in another order.

## Commits

Conventional Commits. semantic-release reads the history when the Release
workflow is run, so the type is the version bump:

- `fix:` patch, `feat:` minor, `feat!:` or `BREAKING CHANGE:` major.
- `docs:`, `chore:`, `test:`, `refactor:` produce no release.

The subject is for the changelog. A body is required.

`pnpm install` sets up the git hooks through husky. `commit-msg` runs
commitlint, `pre-commit` runs Biome on the staged files and the docs check, and `pre-push` runs
`pnpm run verify`.

## A new Video.js minor

The peer range covers one minor line of Video.js, because the package uses
exports that Video.js marks internal. To follow a new minor:

1. Set the three `@videojs/*` dev dependencies to the new version.
2. Run `pnpm run verify`. A removed internal export fails the typecheck.
3. Widen the three peer ranges, and say so in a `feat:` commit.

## Style

If `pnpm run verify` passes, the style is right. If you disagree with a
check, open an issue rather than arguing in the pull request.
