'use client';

// `<MatteboxVideo>` with the engine's `full` preset.
import preset from 'mattebox/presets/full';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `full` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
