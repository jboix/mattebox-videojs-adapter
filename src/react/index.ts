'use client';

// The React components: `createMatteboxVideo` returns a `<video>` component with the stages you name, `createMatteboxAudio` an `<audio>` component.
import {
  type MediaRefProps,
  useAttachMedia,
  useComposedRefs,
  useMediaInstance,
  useMediaRef,
} from '@videojs/react';
import {
  type AudioHTMLAttributes,
  createElement,
  type ForwardedRef,
  type ForwardRefExoticComponent,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type VideoHTMLAttributes,
} from 'react';

import {
  createMatteboxAdapter,
  createMatteboxAudioAdapter,
  type MatteboxAdapter,
  type MatteboxAudioAdapter,
} from '../adapter.js';
import type { MatteboxAdapterOptions, MatteboxSource } from '../source.js';
import { splitSources, useSourceProps } from './source-props.js';

export type { MatteboxAdapter, MatteboxAudioAdapter } from '../adapter.js';
export type {
  MatteboxAdapterOptions,
  MatteboxAdapterProps,
  MatteboxEngineOptions,
  MatteboxSource,
  MatteboxSourceChild,
} from '../source.js';

/** The props both components add to the ones of their element. */
interface MediaProps {
  /** Manifest URL. With `source`, it replaces the URL of `source`. */
  src?: string | undefined;
  /** Structured source: URL, type, start position, DRM and engine options. */
  source?: MatteboxSource | null | undefined;
  /**
   * `<track>` children go into the element. `<source>` children do not: while
   * `src` is empty, the engine loads the first one it can play.
   */
  children?: ReactNode;
}

export interface MatteboxVideoProps
  extends Omit<VideoHTMLAttributes<HTMLVideoElement>, 'src'>,
    MediaRefProps<MatteboxAdapter>,
    MediaProps {}

export interface MatteboxAudioProps
  extends Omit<AudioHTMLAttributes<HTMLAudioElement>, 'src'>,
    MediaRefProps<MatteboxAudioAdapter>,
    MediaProps {}

/** A `<video>` component that plays through a Mattebox engine. `ref` is the `<video>`, `mediaRef` the adapter. */
export type MatteboxVideoComponent = ForwardRefExoticComponent<
  MatteboxVideoProps & RefAttributes<HTMLVideoElement>
>;

/** An `<audio>` component that plays through a Mattebox engine. `ref` is the `<audio>`, `mediaRef` the adapter. */
export type MatteboxAudioComponent = ForwardRefExoticComponent<
  MatteboxAudioProps & RefAttributes<HTMLAudioElement>
>;

/**
 * Renders the element of one adapter class and plays it through an adapter.
 * Both components are this one render function.
 */
function useMatteboxMedia<
  Media extends MatteboxAdapter | MatteboxAudioAdapter,
  Element extends HTMLMediaElement,
>(
  Adapter: new () => Media,
  tag: 'video' | 'audio',
  { children, mediaRef, src, source, ...elementProps }: MediaProps & MediaRefProps<Media>,
  ref: ForwardedRef<Element>,
): ReactElement {
  const media = useMediaInstance(Adapter);
  const attachRef = useAttachMedia<Element>(media);
  // After the attach ref, so the page never receives an adapter that is not attached.
  const exposeRef = useMediaRef(media, mediaRef);
  const composedRef = useComposedRefs(attachRef, exposeRef, ref);
  const { rest, sources } = splitSources(children);
  useSourceProps(media, { src, source, children: sources });
  // `src` stays off the element: the engine feeds it through Media Source.
  return createElement(tag, { ...elementProps, ref: composedRef }, ...rest);
}

/**
 * Returns a media component for Video.js that plays a `<video>` through a
 * Mattebox engine with your stages. Call it once, outside your components.
 *
 * @example
 * const MatteboxVideo = createMatteboxVideo({ stages: () => [hlsCmaf(), abr()] });
 */
export function createMatteboxVideo(options: MatteboxAdapterOptions): MatteboxVideoComponent {
  const Adapter = createMatteboxAdapter(options);
  // biome-ignore lint/correctness/noComponentHookFactories: the factory runs once per module, outside a component.
  return forwardRef<HTMLVideoElement, MatteboxVideoProps>(function MatteboxVideo(props, ref) {
    return useMatteboxMedia(Adapter, 'video', props, ref);
  });
}

/**
 * Returns a media component for Video.js that plays an `<audio>` through a
 * Mattebox engine with your stages. Use it for a stream without video, in
 * the audio player of Video.js. Call it once, outside your components.
 *
 * @example
 * const MatteboxAudio = createMatteboxAudio({ stages: () => [hlsCmaf(), abr()] });
 */
export function createMatteboxAudio(options: MatteboxAdapterOptions): MatteboxAudioComponent {
  const Adapter = createMatteboxAudioAdapter(options);
  // biome-ignore lint/correctness/noComponentHookFactories: the factory runs once per module, outside a component.
  return forwardRef<HTMLAudioElement, MatteboxAudioProps>(function MatteboxAudio(props, ref) {
    return useMatteboxMedia(Adapter, 'audio', props, ref);
  });
}
