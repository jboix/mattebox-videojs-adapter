// The React preset entries of the package, by preset name.
import type { MatteboxVideoComponent } from '@mattebox/videojs/react';

import type { PresetName } from './presets.js';

// One literal import per entry, so the bundler makes one chunk for each and the page loads one.
export const REACT_ENTRIES: Record<
  PresetName,
  () => Promise<{ MatteboxVideo: MatteboxVideoComponent }>
> = {
  hls: () => import('@mattebox/videojs/react/hls'),
  'hls-drm': () => import('@mattebox/videojs/react/hls-drm'),
  'hls-ts': () => import('@mattebox/videojs/react/hls-ts'),
  'hls-ts-drm': () => import('@mattebox/videojs/react/hls-ts-drm'),
  dash: () => import('@mattebox/videojs/react/dash'),
  'dash-drm': () => import('@mattebox/videojs/react/dash-drm'),
  dual: () => import('@mattebox/videojs/react/dual'),
  'dual-drm': () => import('@mattebox/videojs/react/dual-drm'),
  'dual-ts': () => import('@mattebox/videojs/react/dual-ts'),
  'dual-ts-drm': () => import('@mattebox/videojs/react/dual-ts-drm'),
  'hls-ll': () => import('@mattebox/videojs/react/hls-ll'),
  'dash-ll': () => import('@mattebox/videojs/react/dash-ll'),
  'dual-ll': () => import('@mattebox/videojs/react/dual-ll'),
  full: () => import('@mattebox/videojs/react/full'),
};
