'use client';

// `<MatteboxVideo>` with the engine's `hls-drm` preset.
import preset from 'mattebox/presets/hls-drm';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `hls-drm` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
