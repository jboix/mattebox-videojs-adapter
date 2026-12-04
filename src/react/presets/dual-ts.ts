'use client';

// `<MatteboxVideo>` with the engine's `dual-ts` preset.
import preset from 'mattebox/presets/dual-ts';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dual-ts` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
