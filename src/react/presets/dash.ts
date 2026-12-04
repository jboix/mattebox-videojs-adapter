'use client';

// `<MatteboxVideo>` with the engine's `dash` preset.
import preset from 'mattebox/presets/dash';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dash` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
