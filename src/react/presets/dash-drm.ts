'use client';

// `<MatteboxVideo>` with the engine's `dash-drm` preset.
import preset from 'mattebox/presets/dash-drm';

import { createMatteboxVideo } from '../index.js';

/** A `<video>` component for Video.js that plays through the `dash-drm` preset. */
export const MatteboxVideo = createMatteboxVideo({ stages: () => preset.stages() });
