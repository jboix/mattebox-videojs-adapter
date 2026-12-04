// The ceiling of automatic quality: `maxAutoResolution` and the size of the element, as one engine constraint.
import type { MediaResolution } from '@videojs/media';
import type { Mattebox, Rendition } from 'mattebox';

import type { Bridge } from './bridge.js';
import { deepEqual } from './utils.js';

/** The fields of `source` that bound automatic quality. */
export interface CapOptions {
  maxAutoResolution?: MediaResolution | undefined;
  minAutoResolution?: MediaResolution | undefined;
  capRenditionToPlayerSize?: boolean | undefined;
}

/** A picture size in device pixels. */
export interface Size {
  width: number;
  height: number;
}

type Sized = Pick<Rendition, 'width' | 'height'>;

// The engine's `abr-cap-size` stage writes this constraint at each resize,
// from the height alone and without a lower bound. Every preset has the
// stage. The adapter writes the same name after it, so one cap applies and
// `capRenditionToPlayerSize: false` removes it.
const CONSTRAINT = 'element-size';

/** How far down the size of the element can bring the cap, when `source` names no other bound. */
const DEFAULT_MIN: MediaResolution = '720p';

const area = ({ width, height }: Sized): number => (width ?? 0) * (height ?? 0);

/** The pixel count of a resolution name: its height at 16:9. */
function areaOf(resolution: MediaResolution): number {
  const height = Number.parseInt(resolution, 10);
  return Math.round((height * 16) / 9) * height;
}

/** The renditions that have a picture size, from the smallest to the largest. */
function bySize<T extends Sized>(renditions: readonly T[]): T[] {
  return renditions.filter((rendition) => area(rendition) > 0).sort((a, b) => area(a) - area(b));
}

/**
 * Returns the smallest rendition, or null when the stream has one size or
 * none. It is the ceiling for an `<audio>`, which shows no picture.
 */
export function smallestOf<T extends Sized>(renditions: readonly T[]): T | null {
  const [smallest, ...larger] = bySize(renditions);
  return smallest === undefined || larger.length === 0 ? null : smallest;
}

/**
 * Returns the largest rendition automatic quality may reach, or null for no
 * cap.
 *
 * - `maxAutoResolution` is a pixel count, so a wide picture counts by what it holds.
 * - The size cap is the smallest rendition that fills the element in one direction, which is how a `<video>` fits a picture.
 * - `minAutoResolution` bounds the size cap alone. It never raises `maxAutoResolution`.
 * - When every rendition is above the cap, the smallest one is the ceiling.
 */
export function ceilingOf<T extends Sized>(
  renditions: readonly T[],
  options: CapOptions,
  element: Size | null,
): T | null {
  const byArea = bySize(renditions);
  if (byArea.length === 0) return null;

  let limit = Number.POSITIVE_INFINITY;
  if (options.capRenditionToPlayerSize !== false && element !== null) {
    const { width, height } = element;
    const fills = byArea.find(
      (rendition) => (rendition.width ?? 0) >= width || (rendition.height ?? 0) >= height,
    );
    // No rendition fills the element: the largest one is the best picture, and no cap is needed.
    if (fills !== undefined) {
      limit = Math.max(area(fills), areaOf(options.minAutoResolution ?? DEFAULT_MIN));
    }
  }
  if (options.maxAutoResolution !== undefined) {
    limit = Math.min(limit, areaOf(options.maxAutoResolution));
  }
  if (limit === Number.POSITIVE_INFINITY) return null;

  const within = byArea.filter((rendition) => area(rendition) <= limit);
  const ceiling = within.at(-1) ?? byArea[0];
  // A ceiling at the largest rendition excludes nothing.
  return ceiling === undefined || ceiling === byArea.at(-1) ? null : ceiling;
}

/** The size of the element in device pixels, or null while it has no box. */
function sizeOf(element: HTMLElement): Size | null {
  const { width, height } = element.getBoundingClientRect();
  if (width === 0 || height === 0) return null;
  const ratio = globalThis.devicePixelRatio || 1;
  return { width: width * ratio, height: height * ratio };
}

/**
 * Keeps the engine's cap at what `source` asks for. `read` returns the
 * current options.
 */
export function bridgeRenditionCap(
  engine: Mattebox,
  element: HTMLMediaElement,
  read: () => CapOptions,
): Bridge {
  function apply(): void {
    const { renditions } = engine.quality;
    // The engine downloads the video of a stream for an `<audio>` too.
    const ceiling =
      element.localName === 'audio'
        ? smallestOf(renditions)
        : ceilingOf(renditions, read(), sizeOf(element));
    const held = engine.quality.constraints.get(CONSTRAINT);
    if (ceiling === null) {
      if (held !== undefined) engine.quality.release(CONSTRAINT);
      return;
    }
    // Numeric caps bound automatic quality alone. The quality menu still lists every rendition.
    const next = { maxWidth: ceiling.width ?? 0, maxHeight: ceiling.height ?? 0 };
    if (!deepEqual(held, next)) engine.quality.constrain(CONSTRAINT, next);
  }

  // Created after the engine attached, so it runs after the observer of the
  // engine's stage at each resize.
  const observer = new ResizeObserver(apply);
  observer.observe(element);
  const off = engine.on('tracks:changed', apply);
  apply();

  return {
    sync: apply,
    dispose() {
      off();
      observer.disconnect();
      engine.quality.release(CONSTRAINT);
    },
  };
}
