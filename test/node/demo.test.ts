// The code panel of the demo shows the files of `examples/` and packs them.
// These tests fail when a file it shows differs from the example, or when
// the archive is not one a zip tool reads.
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import type { MatteboxSource } from '@mattebox/videojs';
import { describe, expect, it } from 'vitest';
import { streamsOf } from '../../demo/src/catalogue.js';
import { htmlProject } from '../../demo/src/html-project.js';
import type { Composition } from '../../demo/src/presets.js';
import { DEFAULT_PRESET, suggestedPreset } from '../../demo/src/presets.js';
import type { Project } from '../../demo/src/project.js';
import { reactProject } from '../../demo/src/react-project.js';
import { readState, writeState } from '../../demo/src/state.js';
import { zip } from '../../demo/src/zip.js';

const read = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

/** A preset alone, or a preset with stages the page adds. */
function engine(preset: Composition['preset'], added: Composition['added'] = []): Composition {
  return { preset, presetStages: [], added, names: [], stages: () => [] };
}

const HLS: MatteboxSource = { src: 'https://example.com/a.m3u8?token=$&x' };
const PROTECTED: MatteboxSource = {
  src: 'https://example.com/a.mpd',
  drm: { 'com.widevine.alpha': { licenseUrl: 'https://example.com/license' } },
};

function textOf(files: Project, name: string): string {
  const file = files.files.find((entry) => entry.name === name);
  if (file === undefined) throw new Error(`The project has no ${name}.`);
  return file.text;
}

describe('the files of the code panel', () => {
  it('starts with the full preset in one file without optional controls', () => {
    expect(DEFAULT_PRESET).toBe('full');
    for (const generate of [htmlProject, reactProject]) {
      const files = generate(engine(DEFAULT_PRESET), HLS, false, 'basic').files;
      expect(files).toHaveLength(1);
      expect(files[0]?.text).not.toMatch(/auto-skin|dvr|clock|live-video/i);
      expect(files[0]?.text).toContain('/video/');
    }
  });
  it('escapes the URL in HTML and loads the player before the engine', () => {
    const page = textOf(htmlProject(engine('hls'), HLS, false, 'basic'), 'index.html');
    expect(page).toContain('src="https://example.com/a.m3u8?token=$&amp;x"');
    expect(page.indexOf('@videojs/html/video/player')).toBeLessThan(
      page.indexOf('@mattebox/videojs/html/hls'),
    );
  });
  it('selects the stock live skin and adds only the requested files', () => {
    for (const generate of [htmlProject, reactProject]) {
      const live = generate(engine('hls'), HLS, true, 'basic');
      expect(live.files).toHaveLength(1);
      expect(live.files[0]?.text).toContain('/live-video/');
      const dvr = generate(engine('hls'), HLS, true, 'dvr');
      expect(textOf(dvr, 'dvr.js')).toBe(read('examples/dvr.js'));
      expect(dvr.files[0]?.text).toContain('mountDvr');
      expect(dvr.files[0]?.text).not.toContain('auto-skin');
      const auto = generate(engine('hls'), HLS, false, 'auto');
      expect(auto.files).toHaveLength(2);
      const file = auto.files[1];
      expect(file?.text).toBe(read(String(file?.origin)));
    }
  });

  it('gives a source with a license server as an object, and leaves the attribute out', () => {
    const page = textOf(htmlProject(engine('dash-drm'), PROTECTED, false, 'basic'), 'index.html');
    expect(page).toContain("  media.source = {\n    src: 'https://example.com/a.mpd',");
    expect(page).toContain("      licenseUrl: 'https://example.com/license',");
    expect(page).toContain('<mattebox-video playsinline>');
  });

  it('builds the element from the preset and the stages the page adds', () => {
    const page = textOf(
      htmlProject(engine('hls', ['text-ttml']), HLS, false, 'basic'),
      'index.html',
    );
    expect(page).toContain("  import { defineMatteboxVideo } from '@mattebox/videojs/html';");
    expect(page).toContain("  import textTtml from 'mattebox/stages/text-ttml';");
    expect(page).toContain('    stages: () => hls.stages({ stages: [textTtml()] }),');
    expect(page).not.toContain("import '@mattebox/videojs/html/hls';");
  });

  it('gives the React component the preset of the engine and a source object', () => {
    const page = textOf(reactProject(engine('full'), PROTECTED, false, 'basic'), 'App.tsx');
    expect(page).toContain("import { MatteboxVideo } from '@mattebox/videojs/react/full';");

    expect(page).toContain('      <MatteboxVideo source={source} playsInline />');
  });
});

describe('zip', () => {
  const entries = [
    { name: 'player/index.html', text: '<p>Grüezi</p>\n' },
    { name: 'player/dvr-bar.js', text: 'const past = 60;\n' },
    { name: 'player/empty.txt', text: '' },
  ];
  const archive = zip(entries, new Date(2026, 11, 6, 14, 30, 22));
  const view = new DataView(archive.buffer);
  const decoder = new TextDecoder();
  /** The record at the end of the archive, which says where the directory is. */
  const end = archive.length - 22;

  it('ends with a directory that lists every file', () => {
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(entries.length);
  });

  it('stores each file under its name, with its bytes and their checksum', () => {
    let record = view.getUint32(end + 16, true);
    for (const entry of entries) {
      expect(view.getUint32(record, true)).toBe(0x02014b50);
      const bytes = new TextEncoder().encode(entry.text);
      const nameLength = view.getUint16(record + 28, true);
      expect(decoder.decode(archive.subarray(record + 46, record + 46 + nameLength))).toBe(
        entry.name,
      );
      expect(view.getUint32(record + 16, true)).toBe(crc32(bytes));
      expect(view.getUint32(record + 24, true)).toBe(bytes.length);

      // The directory points at the file, which has a header of its own before its bytes.
      const local = view.getUint32(record + 42, true);
      expect(view.getUint32(local, true)).toBe(0x04034b50);
      expect(view.getUint32(local + 14, true)).toBe(crc32(bytes));
      const data = local + 30 + view.getUint16(local + 26, true);
      expect(archive.subarray(data, data + bytes.length)).toEqual(bytes);
      record += 46 + nameLength;
    }
    expect(record).toBe(end);
  });

  it('marks the names as UTF-8 and the files as stored', () => {
    const record = view.getUint32(end + 16, true);
    expect(view.getUint16(record + 8, true)).toBe(0x0800);
    expect(view.getUint16(record + 10, true)).toBe(0);
  });

  it('gives each file the date it was asked for', () => {
    const record = view.getUint32(end + 16, true);
    expect(view.getUint16(record + 12, true)).toBe((14 << 11) | (30 << 5) | 11);
    expect(view.getUint16(record + 14, true)).toBe(((2026 - 1980) << 9) | (12 << 5) | 6);
  });
});

it('suggests a compatible preset for a selected stream', () => {
  expect(suggestedPreset(true, ['eme-core'])).toBe('dash-drm');
  expect(suggestedPreset(false, ['ts-transmux', 'eme-core'])).toBe('hls-ts-drm');
  expect(suggestedPreset(false, ['ts-transmux'])).toBe('hls-ts');
  expect(suggestedPreset(true, [])).toBe('dash');
});

it('keeps a closing tag in a structured URL inside the generated script', () => {
  const page = htmlProject(
    engine('hls'),
    { src: 'https://example.com/</script>', type: 'application/vnd.apple.mpegurl' },
    false,
    'basic',
  );
  expect(page.files[0]?.text.match(/<\/script>/g)).toHaveLength(1);
});

it('opens full by default and preserves an explicit HLS selection in links', () => {
  expect(readState('').preset).toBe('full');
  const selected = readState('?preset=hls');
  expect(selected.preset).toBe('hls');
  expect(readState(writeState(selected)).preset).toBe('hls');
});

describe('the streams of the chooser', () => {
  const live = (mode: string): number =>
    streamsOf(mode).filter((entry) => entry.url.startsWith('/live/')).length;

  it('lists the local live streams where the demo server writes their playlists', () => {
    expect(live('development')).toBe(2);
    expect(live('production')).toBe(2);
  });

  it('lists each URL once, and serves the playlists it lists as its own', () => {
    const urls = streamsOf('production').map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls.filter((each) => each.startsWith('/manifests/'))) {
      expect(read(`demo/public${url}`)).toMatch(/^#EXTM3U/);
    }
  });

  it('leaves the local live streams out of the published site, which has no server', () => {
    expect(live('pages')).toBe(0);
    expect(streamsOf('pages')[0]).toBe(streamsOf('production')[0]);
  });
});
