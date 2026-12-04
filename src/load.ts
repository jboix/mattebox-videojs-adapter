// What the engine loads: the URL of `source`, or a `<source>` child while the page gives no URL.
import type { MatteboxSource, MatteboxSourceChild } from './source.js';

/** One load of the engine. */
export interface LoadRequest {
  /** Manifest URL, as the page wrote it. */
  src: string;
  /** MIME type of the manifest, when the page gave one. */
  type: string | undefined;
  /** Presentation time to start from, in seconds. */
  start: number | undefined;
}

/**
 * Returns the first `<source>` child the engine can play, or null. A child
 * needs a URL. A child without a type passes, because the engine reads the
 * format from the response.
 */
export function firstPlayable(
  children: readonly MatteboxSourceChild[],
  accepts: (type: string) => boolean,
): MatteboxSourceChild | null {
  return children.find(({ src, type }) => !!src && (!type || accepts(type))) ?? null;
}

/**
 * Returns what to load for a source and the `<source>` child chosen for it,
 * or null when neither has a URL. The URL of the source wins over the child.
 */
export function toLoadRequest(
  source: MatteboxSource | null,
  child: MatteboxSourceChild | null,
): LoadRequest | null {
  const from = source?.src ? source : child;
  if (!from?.src) return null;
  return { src: from.src, type: from.type || undefined, start: source?.start };
}

/** The attribute can be absent even when the browser reports metadata. */
export function loadMode(
  element: HTMLMediaElement,
  playing: boolean,
): 'none' | 'metadata' | 'load' {
  const preload = element.getAttribute('preload');
  if (
    !playing &&
    element.paused &&
    !element.autoplay &&
    (preload === 'none' || preload === 'metadata')
  )
    return preload;
  return 'load';
}
