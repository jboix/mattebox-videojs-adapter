// `<mattebox-video>` with the engine's `hls` preset. Importing this file registers the element.
import preset from 'mattebox/presets/hls';

import { defineMatteboxVideo, type MatteboxVideoElement as Element } from '../index.js';

/** The class registered as `<mattebox-video>`. */
export const MatteboxVideoElement = defineMatteboxVideo({ stages: () => preset.stages() });
/** A `<mattebox-video>` element. */
export type MatteboxVideoElement = Element;
