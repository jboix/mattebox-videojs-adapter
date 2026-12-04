// `<mattebox-video>` with the engine's `dash-drm` preset. Importing this file registers the element.
import preset from 'mattebox/presets/dash-drm';

import { defineMatteboxVideo, type MatteboxVideoElement as Element } from '../index.js';

/** The class registered as `<mattebox-video>`. */
export const MatteboxVideoElement = defineMatteboxVideo({ stages: () => preset.stages() });
/** A `<mattebox-video>` element. */
export type MatteboxVideoElement = Element;
