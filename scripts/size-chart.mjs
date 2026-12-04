#!/usr/bin/env node
// Renders docs/size-chart-{dark,light}.svg: what `<mattebox-video>` adds to a
// page that already has Video.js, for each preset. A row is the preset entry
// of this package bundled with the engine preset it loads, Video.js left
// out, min+gzip. The first row is the adapter alone, without an engine.
//
//   pnpm run build && pnpm run size-chart
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs');

/** The packages of Video.js, which the page has already. */
const VIDEOJS = ['@videojs/*'];

/** The chart rows: the built entry, its label, what it holds, and what the bundle leaves out. */
const ROWS = [
  {
    entry: 'index.js',
    label: 'adapter',
    detail: 'no engine',
    external: [...VIDEOJS, 'mattebox', 'mattebox/*'],
  },
  { entry: 'html/presets/hls.js', label: 'hls', detail: 'HLS line + base' },
  { entry: 'html/presets/hls-drm.js', label: 'hls-drm', detail: '+ EME' },
  { entry: 'html/presets/hls-ts.js', label: 'hls-ts', detail: '+ MPEG-TS' },
  { entry: 'html/presets/hls-ts-drm.js', label: 'hls-ts-drm', detail: '+ MPEG-TS + EME' },
  { entry: 'html/presets/dash.js', label: 'dash', detail: 'DASH line + base' },
  { entry: 'html/presets/dash-drm.js', label: 'dash-drm', detail: '+ EME' },
  { entry: 'html/presets/dual.js', label: 'dual', detail: 'both lines + base' },
  { entry: 'html/presets/dual-drm.js', label: 'dual-drm', detail: '+ EME' },
  { entry: 'html/presets/dual-ts.js', label: 'dual-ts', detail: '+ MPEG-TS' },
  { entry: 'html/presets/dual-ts-drm.js', label: 'dual-ts-drm', detail: '+ MPEG-TS + EME' },
  { entry: 'html/presets/hls-ll.js', label: 'hls-ll', detail: 'low-latency HLS + base' },
  { entry: 'html/presets/dash-ll.js', label: 'dash-ll', detail: 'low-latency DASH + base' },
  { entry: 'html/presets/dual-ll.js', label: 'dual-ll', detail: 'both low-latency lines + base' },
  { entry: 'html/presets/full.js', label: 'full', detail: '+ accessories', highlight: true },
];

/** min+gzip bytes of one built entry, bundled without the packages in `external`. */
async function bundleBytes(entry, external = VIDEOJS) {
  const result = await build({
    entryPoints: [join(ROOT, 'dist', entry)],
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    external,
    write: false,
    logLevel: 'silent',
  }).catch(() => {
    throw new Error(`cannot bundle dist/${entry}; run pnpm build first`);
  });
  const code = Buffer.concat(result.outputFiles.map((file) => Buffer.from(file.contents)));
  return gzipSync(code, { level: 9 }).length;
}

const THEMES = {
  dark: {
    bg: '#0b0b0d',
    text: '#f4f4f5',
    muted: '#8a8a93',
    track: '#18181c',
    bar: '#9a9aa2',
    accent: '#f5a524',
    axis: '#3a3a42',
  },
  light: {
    bg: '#ffffff',
    text: '#111114',
    muted: '#6b6b74',
    track: '#f0f0f3',
    bar: '#a1a1aa',
    accent: '#e8930c',
    axis: '#d4d4d9',
  },
};

const kb = (bytes) => bytes / 1000;
const fmt = (bytes) => `${kb(bytes).toFixed(1)} kB`;

function render(rows, theme, { title, subtitle, ariaLabel, tick }) {
  const t = THEMES[theme];
  const width = 1100;
  const left = 290;
  const right = 900;
  const rowH = 84;
  const barH = 54;
  const top = 150;
  const maxKb = Math.ceil(Math.max(...rows.map((r) => kb(r.bytes))) / tick) * tick;
  const scale = (right - left) / maxKb;
  const height = top + rows.length * rowH + 80;
  const font = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const mono = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

  const bars = rows
    .map((row, i) => {
      const y = top + i * rowH;
      const w = Math.max(3, kb(row.bytes) * scale);
      const fill = row.highlight ? t.accent : t.bar;
      const weight = row.highlight ? 700 : 400;
      const valueSize = row.highlight ? 30 : 26;
      return `
  <text x="44" y="${y + 26}" font-family="${font}" font-size="26" font-weight="${weight}" fill="${t.text}">${row.label}</text>
  <text x="44" y="${y + 50}" font-family="${mono}" font-size="15" fill="${t.muted}">${row.detail}</text>
  <rect x="${left}" y="${y}" width="${right - left}" height="${barH}" fill="${t.track}"/>
  <rect x="${left}" y="${y}" width="${w.toFixed(1)}" height="${barH}" fill="${fill}"/>
  <text x="${width - 44}" y="${y + 36}" text-anchor="end" font-family="${mono}" font-size="${valueSize}" font-weight="${weight}" fill="${row.highlight ? t.text : t.muted}">${fmt(row.bytes)}</text>`;
    })
    .join('');

  const ticks = [];
  for (let v = 0; v <= maxKb; v += tick) {
    const x = left + v * scale;
    ticks.push(
      `<line x1="${x.toFixed(1)}" y1="${height - 62}" x2="${x.toFixed(1)}" y2="${height - 54}" stroke="${t.axis}" stroke-width="2"/>`,
      `<text x="${x.toFixed(1)}" y="${height - 30}" text-anchor="middle" font-family="${mono}" font-size="15" fill="${t.muted}">${v}</text>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${ariaLabel}">
  <rect width="${width}" height="${height}" rx="18" fill="${t.bg}"/>
  <text x="44" y="60" font-family="${font}" font-size="34" font-weight="700" fill="${t.text}">${title}</text>
  <text x="44" y="98" font-family="${font}" font-size="22" fill="${t.muted}">${subtitle}</text>${bars}
  <line x1="${left}" y1="${height - 62}" x2="${right}" y2="${height - 62}" stroke="${t.axis}" stroke-width="2"/>
  ${ticks.join('\n  ')}
</svg>
`;
}

const rows = [];
for (const { entry, label, detail, external, highlight } of ROWS) {
  rows.push({
    label,
    detail,
    highlight: highlight === true,
    bytes: await bundleBytes(entry, external),
  });
}

const chart = {
  title: 'What &lt;mattebox-video&gt; adds to a Video.js page',
  subtitle: 'min+gzip · kB · the element and the engine preset, Video.js not counted',
  ariaLabel:
    'Bundle size that the mattebox-video element adds to a Video.js page, for each engine preset, min+gzip',
  tick: 10,
};
mkdirSync(OUT, { recursive: true });
for (const theme of Object.keys(THEMES)) {
  const path = join(OUT, `size-chart-${theme}.svg`);
  const svg = render(rows, theme, chart);
  if (process.argv.includes('--check')) {
    if (readFileSync(path, 'utf8') !== svg)
      throw new Error(`Run pnpm run size-chart to update ${path}`);
    continue;
  }
  writeFileSync(path, svg);
  console.log(`wrote ${path}`);
}
for (const row of rows) {
  console.log(`${row.label.padEnd(12)} ${fmt(row.bytes).padStart(10)}  (${row.detail})`);
}
