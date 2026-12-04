'use client';

// `<MatteboxVideo>` with the engine's `dash-ll` preset.
import preset from 'mattebox/presets/dash-ll';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dash-ll` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
