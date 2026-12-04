// The source props of the component: `src`, `source` and the `<source>` children, written onto the adapter.
import { Children, isValidElement, type ReactNode, useLayoutEffect, useRef } from 'react';

import type { MatteboxMedia } from '../adapter.js';
import type { MatteboxSource, MatteboxSourceChild } from '../source.js';
import { deepEqual } from '../utils.js';

/** What one render passes to the adapter. */
export interface SourceProps {
  src: string | undefined;
  source: MatteboxSource | null | undefined;
  /** The `<source>` children of the component, as data. */
  children: MatteboxSourceChild[];
}

/**
 * Takes the `<source>` children out of the children of the component. In the
 * `<video>` the browser would load them itself, and the engine refuses a
 * `<video>` that has one.
 */
export function splitSources(children: ReactNode): {
  rest: ReactNode[];
  sources: MatteboxSourceChild[];
} {
  const sources: MatteboxSourceChild[] = [];
  const rest = Children.toArray(children).filter((child) => {
    if (!isValidElement<MatteboxSourceChild>(child) || child.type !== 'source') return true;
    sources.push({ src: child.props.src, type: child.props.type });
    return false;
  });
  return { rest, sources };
}

/** Writes the props onto the adapter. `before` is what the last write passed to the same adapter. */
function write(media: MatteboxMedia, before: SourceProps | null, now: SourceProps): void {
  // The array is new at each render, so it is written only when its data changed.
  if (!deepEqual(before?.children ?? [], now.children)) media.sourceChildren = now.children;

  if (now.source !== undefined && now.src !== undefined) {
    // Both props: `src` replaces the URL of `source`. The merged object is new
    // at each render, so it is written only when a prop changed.
    if (before === null || before.src !== now.src || before.source !== now.source) {
      media.source = { ...now.source, src: now.src };
    }
    return;
  }
  if (now.source !== undefined) {
    if (media.source !== now.source) media.source = now.source;
    return;
  }
  // A prop the page stopped passing returns to its default, as React removes
  // an attribute. Clearing `source` clears `src` too, so it comes first.
  const dropped =
    before !== null &&
    (before.source !== undefined || (before.src !== undefined && now.src === undefined));
  if (dropped && media.source !== null) media.source = null;
  if (now.src !== undefined && media.src !== now.src) media.src = now.src;
}

/** Keeps `src`, `source` and the `<source>` children of the adapter equal to the props. */
export function useSourceProps(media: MatteboxMedia, now: SourceProps): void {
  const written = useRef<{ media: MatteboxMedia; props: SourceProps } | null>(null);
  const committed = useRef(false);
  const apply = (): void => {
    const before = written.current?.media === media ? written.current.props : null;
    write(media, before, now);
    written.current = { media, props: now };
  };
  // Before the first commit, the adapter belongs to this render alone, and the
  // ref attaches it at commit. Writing now gives the engine its source before
  // the attach, so it loads once. On a server the write builds no engine,
  // because no element is ever attached there.
  if (!committed.current) apply();
  // Later renders write at commit. React can drop a render it started, and a
  // write during render would load a source that was never shown.
  useLayoutEffect(() => {
    if (committed.current) apply();
    committed.current = true;
  });
}
