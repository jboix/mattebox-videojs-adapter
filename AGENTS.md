# AGENTS.md: standing instructions for @mattebox/videojs

This file applies to every task in this repository.

---

## What this project is

`@mattebox/videojs` lets Video.js 10 play through the Mattebox streaming
engine. It is a media element for HTML and a media component for React. The
player, the store and the skins of Video.js drive them. The package adds no
player interface.

The engine is the `mattebox` package. This repository does not change it.

## Non-negotiable rules

1. **No dependency of its own.** The package imports its peers only: `mattebox`, `@videojs/media`, `@videojs/html`, `@videojs/react` and `react`. `dependency-cruiser` and the emit check enforce this. Do not add a dependency to work around a problem.

2. **Each entry loads what its users installed.** The adapter entry imports no `@videojs/html`, `@videojs/react` or `react`. The HTML entries import no React. The React entries import no `@videojs/html`.

3. **Only `src/html/presets/` has import-time effects.** A preset entry registers `<mattebox-video>`. Every other module exports a factory and registers nothing. The `sideEffects` field of `package.json` names the preset files.

4. **Every entry imports in plain Node.** People render Video.js on a server. Nothing at module level may need a DOM, and a server render builds no engine.

5. **No code from Video.js.** Video.js is Apache-2.0 and this package is MIT. Read how Video.js behaves, then write your own code. If you cannot do without copied code, stop and say so.

6. **Never shadow a standard `HTMLMediaElement` member without a reason in a comment.** The adapter overrides `currentTime`, `currentSrc`, `textTracks`, `error`, `src`, `load()` and `play()` for stated reasons. Everything else keeps working as the browser defines it.

7. **A workaround for the engine says why.** Where the engine lacks an event or a fact, keep the workaround small and put the reason in one line next to it. Do not change the engine from here.

8. **The text track view stays in `src/text-tracks.ts`.** Only the adapter imports it. A change in the engine may make it unnecessary.

9. **Banned TypeScript:** non-const `enum`, `namespace`, parameter properties, decorators. The emit check enforces this.

10. **The browser floor is the one of Video.js 10.** Chrome and Edge 111, Firefox 121, Safari 16.4. Do not call a web API newer than those.

## Before writing code

- Read the guide chapter for the part you change, in `docs/guide/`.
- Read `docs/guide/08-limits.md`. It lists the internal exports of Video.js the package uses and the places where the adapter guesses.
- Check the types in `src/source.ts` before you add one.

## While writing code

- Explicit `.js` extensions in all import specifiers.
- `import type` for type-only imports.
- Comments explain **why**.
- Never cite a document that is not in the repository. State the reason itself.
- A preset entry is one call. Put logic in the factories.

## Tests

- The Node tests cover pure logic and the import of every entry without a DOM.
- The browser tests run in Chromium, Firefox and WebKit through Vitest browser mode.
- Tests play the streams in `test/fixtures/streams/`. No test uses a stream from the network.
- Playwright's Chromium decodes no H.264, so each stream exists as H.264 and as VP9.
- Each behaviour has a test that fails without it.

## Writing

Documentation, comments, commit messages, test names and user-facing strings use direct language.

- Write plain declarative sentences. State the fact, then at most one sentence of why.
- Write subject, verb, object. Address the reader as "you" and say what they can do.
- No em-dashes. Use commas, colons, parentheses, periods.
- No rambling, aphorisms, or clever turns.
- No idioms or unusual verbs. Name things for what they are. No cute jargon.
- One fact per bullet. Paragraphs of one to three short sentences.
- Reference docs carry no essays. A one-line table entry is the documentation.
- The README and the guide state the sizes and the behaviour of this package. They do not compare it with other playback engines.

## Before declaring a task complete

Run every gate and report the actual output:

```bash
pnpm biome ci .
pnpm run docs:check
pnpm tsc --noEmit
pnpm depcruise src
pnpm knip
pnpm build && pnpm run check:emit && pnpm run check:side-effects
pnpm size-limit
pnpm run check:size-chart              # after pnpm run size-chart, when bundle sizes changed
pnpm run check:package
pnpm vitest run --project=node
pnpm vitest run --project=browser
```

`pnpm run verify` runs them all.

## Scope discipline

Do the task you were given. If you believe its scope is wrong, say so and stop. Do not expand scope on your own.

The README lists what the package does not do yet under "Not yet". Remove an entry there when you add the feature.
