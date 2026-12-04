// The HTML elements: `defineMatteboxVideo` registers `<mattebox-video>` with the stages you name, `defineMatteboxAudio` registers `<mattebox-audio>`.
import { MediaAttachMixin } from '@videojs/html';
import { CustomMediaElement } from '@videojs/media/dom';

import {
  createMatteboxAdapter,
  createMatteboxAudioAdapter,
  type MatteboxAdapter,
  type MatteboxAudioAdapter,
  type MatteboxMedia,
} from '../adapter.js';
import type { MatteboxAdapterOptions } from '../source.js';

export type { MatteboxAdapter, MatteboxAudioAdapter } from '../adapter.js';
export type {
  MatteboxAdapterOptions,
  MatteboxAdapterProps,
  MatteboxEngineOptions,
  MatteboxSource,
  MatteboxSourceChild,
} from '../source.js';

export interface DefineMatteboxVideoOptions extends MatteboxAdapterOptions {
  /** The custom element name. Default `mattebox-video`. */
  tag?: string | undefined;
}

export interface DefineMatteboxAudioOptions extends MatteboxAdapterOptions {
  /** The custom element name. Default `mattebox-audio`. */
  tag?: string | undefined;
}

/**
 * A `<mattebox-video>` element. It has the members of the adapter, such as
 * `src`, `source` and `engine`, and those of the `<video>` it wraps.
 */
export type MatteboxVideoElement = HTMLElement &
  MatteboxAdapter & {
    /** The adapter that plays the inner `<video>`. */
    readonly adapter: MatteboxAdapter;
  };

/** The class of a `<mattebox-video>` element. */
export type MatteboxVideoElementClass = CustomElementConstructor & (new () => MatteboxVideoElement);

/**
 * A `<mattebox-audio>` element. It has the members of the adapter, such as
 * `src`, `source` and `engine`, and those of the `<audio>` it wraps.
 */
export type MatteboxAudioElement = HTMLElement &
  MatteboxAudioAdapter & {
    /** The adapter that plays the inner `<audio>`. */
    readonly adapter: MatteboxAudioAdapter;
  };

/** The class of a `<mattebox-audio>` element. */
export type MatteboxAudioElementClass = CustomElementConstructor & (new () => MatteboxAudioElement);

/**
 * Gives the adapter the `<source>` children of the element as data, and takes
 * their copies out of the inner `<video>` or `<audio>`.
 *
 * Video.js copies each `<source>` child into the inner element, in its constructor
 * and at every slot change. There the browser would load the copy itself, and
 * the engine refuses an element that has one. So this runs right after the
 * listener of Video.js.
 */
function syncSourceChildren(element: HTMLElement & { readonly adapter: MatteboxMedia }): void {
  // The mixin types `target` as the adapter's protected member.
  const { target } = element as unknown as { target: Element | null };
  for (const copy of target?.querySelectorAll(':scope > source') ?? []) copy.remove();
  const children = element.querySelectorAll<HTMLSourceElement>(':scope > source:not([slot])');
  element.adapter.sourceChildren = [...children].map(({ src, type }) => ({ src, type }));
}

/** An element class of Video.js around one of the adapters. */
type MediaElementClass = new (
  // biome-ignore lint/suspicious/noExplicitAny: TypeScript asks a class that others extend in a function for this signature.
  ...args: any[]
) => HTMLElement & { readonly adapter: MatteboxMedia };

/** Returns an element class that keeps the adapter's `sourceChildren` at the `<source>` children of the element. */
function withSourceChildren<Class extends MediaElementClass>(Base: Class): Class {
  return class extends Base {
    // biome-ignore lint/suspicious/noExplicitAny: the same signature as the class it extends.
    constructor(...args: any[]) {
      super(...args);
      const sync = (): void => syncSourceChildren(this);
      this.shadowRoot?.addEventListener('slotchange', sync);
      // A new `src` or `type` on a child changes no slot.
      new MutationObserver(sync).observe(this, { subtree: true, attributeFilter: ['src', 'type'] });
      sync();
    }
  };
}

/**
 * Registers an element class under a tag and returns it. The first
 * definition of a tag wins: the class that holds the tag is returned then,
 * and `create` does not run.
 */
function define(tag: string, create: () => CustomElementConstructor): CustomElementConstructor {
  // No registry on a server. The class is still returned, so the import does not throw there.
  const registry = globalThis.customElements;
  const taken = registry?.get(tag);
  if (taken !== undefined) return taken;
  const Element = create();
  registry?.define(tag, Element);
  return Element;
}

// Both elements have the composition of the media elements of Video.js:
// `CustomMediaElement` wraps the inner element and forwards the adapter's
// members, `MediaAttachMixin` registers the element with the player around it.

/**
 * Registers a media element for Video.js that plays a `<video>` through a
 * Mattebox engine with your stages. Returns the element class registered
 * under the tag.
 *
 * The first definition of a tag wins. A second call with the same tag
 * registers nothing and returns the class that holds the tag. Pass another
 * `tag` to register a second element.
 *
 * @example
 * defineMatteboxVideo({ stages: () => [hlsCmaf(), abr()] });
 */
export function defineMatteboxVideo(
  options: DefineMatteboxVideoOptions,
): MatteboxVideoElementClass {
  return define(options.tag ?? 'mattebox-video', () =>
    withSourceChildren(
      MediaAttachMixin(CustomMediaElement('video', createMatteboxAdapter(options))),
    ),
  ) as MatteboxVideoElementClass;
}

/**
 * Registers a media element for Video.js that plays an `<audio>` through a
 * Mattebox engine with your stages. Use it for a stream without video, in
 * the audio player of Video.js. The rules of `defineMatteboxVideo` apply.
 *
 * @example
 * defineMatteboxAudio({ stages: () => [hlsCmaf(), abr()] });
 */
export function defineMatteboxAudio(
  options: DefineMatteboxAudioOptions,
): MatteboxAudioElementClass {
  return define(options.tag ?? 'mattebox-audio', () =>
    withSourceChildren(
      MediaAttachMixin(CustomMediaElement('audio', createMatteboxAudioAdapter(options))),
    ),
  ) as MatteboxAudioElementClass;
}

declare global {
  interface HTMLElementTagNameMap {
    'mattebox-video': MatteboxVideoElement;
    'mattebox-audio': MatteboxAudioElement;
  }
}
