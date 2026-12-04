// The HTML preset entries of the package, by preset name.
import type { PresetName } from './presets.js';

// One literal import per entry, so the bundler makes one chunk for each and the page loads one.
export const HTML_ENTRIES: Record<PresetName, () => Promise<unknown>> = {
  hls: () => import('@mattebox/videojs/html/hls'),
  'hls-drm': () => import('@mattebox/videojs/html/hls-drm'),
  'hls-ts': () => import('@mattebox/videojs/html/hls-ts'),
  'hls-ts-drm': () => import('@mattebox/videojs/html/hls-ts-drm'),
  dash: () => import('@mattebox/videojs/html/dash'),
  'dash-drm': () => import('@mattebox/videojs/html/dash-drm'),
  dual: () => import('@mattebox/videojs/html/dual'),
  'dual-drm': () => import('@mattebox/videojs/html/dual-drm'),
  'dual-ts': () => import('@mattebox/videojs/html/dual-ts'),
  'dual-ts-drm': () => import('@mattebox/videojs/html/dual-ts-drm'),
  'hls-ll': () => import('@mattebox/videojs/html/hls-ll'),
  'dash-ll': () => import('@mattebox/videojs/html/dash-ll'),
  'dual-ll': () => import('@mattebox/videojs/html/dual-ll'),
  full: () => import('@mattebox/videojs/html/full'),
};
