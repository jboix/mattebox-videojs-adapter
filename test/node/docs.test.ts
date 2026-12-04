// The documentation shows the pages of `examples/` that the browser tests and the demo run.
// These tests fail when a page of the documentation and the files differ.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { htmlProject } from '../../demo/src/html-project.js';
import { reactProject } from '../../demo/src/react-project.js';

const read = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').trimEnd();

/** A fenced HTML page: a script with these imports, then the markup of the example. */
const page = (...imports: string[]): string => {
  const script = imports.map((specifier) => `  import '${specifier}';\n`).join('');
  return `\`\`\`html\n<script type="module">\n${script}</script>\n\n${read('examples/html/auto-skin.html')}\n\`\`\`\n`;
};

it('shows the page of the stock skin example with the player before the engine', () => {
  const expected = page('./auto-skin.js', '@mattebox/videojs/html/hls');
  expect(read('examples/README.md')).toContain(expected);
});

it('shows the generated live integrations in the guide', () => {
  const guide = read('docs/guide/09-live-seek-bar.md');
  for (const generate of [htmlProject, reactProject]) {
    const project = generate(
      { preset: 'hls', presetStages: [], added: [], names: [], stages: () => [] },
      { src: 'https://example.com/live/master.m3u8' },
      true,
      'dvr',
    );
    expect(guide).toContain(project.files[0]?.text.trim());
  }
});
