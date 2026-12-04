'use client';

// `<MatteboxVideo>` with the engine's `hls-ts-drm` preset.
import preset from 'mattebox/presets/hls-ts-drm';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `hls-ts-drm` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
