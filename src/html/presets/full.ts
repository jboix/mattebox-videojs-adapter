// `<mattebox-video>` with the engine's `full` preset. Importing this file registers the element.
import preset from 'mattebox/presets/full';

import { defineMatteboxVideo, type MatteboxVideoElement as Element } from '../index.js';

/** The class registered as `<mattebox-video>`. */
export const MatteboxVideoElement = defineMatteboxVideo({ stages: () => preset.stages() });
/** A `<mattebox-video>` element. */
export type MatteboxVideoElement = Element;
