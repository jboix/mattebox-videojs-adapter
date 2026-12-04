'use client';

// `<MatteboxVideo>` with the engine's `dual` preset.
import preset from 'mattebox/presets/dual';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dual` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
