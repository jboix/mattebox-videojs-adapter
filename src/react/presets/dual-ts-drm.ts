'use client';

// `<MatteboxVideo>` with the engine's `dual-ts-drm` preset.
import preset from 'mattebox/presets/dual-ts-drm';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dual-ts-drm` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
