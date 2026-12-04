'use client';

// `<MatteboxVideo>` with the engine's `dual-ll` preset.
import preset from 'mattebox/presets/dual-ll';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dual-ll` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
