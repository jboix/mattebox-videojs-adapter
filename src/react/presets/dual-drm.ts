'use client';

// `<MatteboxVideo>` with the engine's `dual-drm` preset.
import preset from 'mattebox/presets/dual-drm';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dual-drm` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
