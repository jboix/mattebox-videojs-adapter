'use client';

// `<MatteboxVideo>` with the engine's `hls-ts` preset.
import preset from 'mattebox/presets/hls-ts';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `hls-ts` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
