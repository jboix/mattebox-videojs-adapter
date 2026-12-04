'use client';

// `<MatteboxVideo>` with the engine's `hls-ll` preset.
import preset from 'mattebox/presets/hls-ll';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `hls-ll` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
