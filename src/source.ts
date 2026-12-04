// The shapes a page passes in: the source, the engine options and the stage declaration.
import type { DrmSystemsConfig, MediaResolution } from '@videojs/media';
import type { KernelConfig, Stage, TransportConfig } from 'mattebox';

/** The engine's own options for one source, under `source.engine.mattebox`. */
export interface MatteboxEngineOptions {
  /** Kernel options. They win over the `config` the adapter class was created with. */
  config?: Partial<KernelConfig> | undefined;
  /** Network hooks and retry policy. */
  transport?: TransportConfig | undefined;
}

/** A structured source: what to play, and how the engine plays it. */
export interface MatteboxSource {
  /** Manifest URL. Mirrors `src`. */
  src?: string | undefined;
  /** MIME type of the manifest, for a URL that does not end in `.m3u8` or `.mpd`. */
  type?: string | undefined;
  /** Presentation time to start from, in seconds. */
  start?: number | undefined;
  /** License servers by key system. The engine needs its `eme-core` stage for them. */
  drm?: DrmSystemsConfig | undefined;
  /** The highest resolution automatic quality reaches. The quality menu still offers the ones above. */
  maxAutoResolution?: MediaResolution | undefined;
  /**
   * Whether automatic quality stops at the smallest rendition that fills the
   * element, in device pixels. Default `true`.
   */
  capRenditionToPlayerSize?: boolean | undefined;
  /** How far down the size of the element can bring that cap. Default `'720p'`. */
  minAutoResolution?: MediaResolution | undefined;
  /** Playback options, keyed by the engine that reads them. */
  engine?: { mattebox?: MatteboxEngineOptions | undefined } | undefined;
}

/** One `<source>` child of the element, as data. */
export interface MatteboxSourceChild {
  /** Manifest URL. A child without one is passed over. */
  src?: string | undefined;
  /** MIME type of the manifest. The engine loads a child without one and reads the format from the response. */
  type?: string | undefined;
}

/** The properties a Video.js media component writes onto the adapter. */
export interface MatteboxAdapterProps {
  /** Manifest URL. Setting it keeps the other fields of `source`. */
  src: string;
  /** Structured source. Setting it derives `src`. */
  source: MatteboxSource | null;
}

/** How an adapter class builds its engines. */
export interface MatteboxAdapterOptions {
  /**
   * Returns the stages of one engine. It is a function because a stage
   * instance holds the state of the engine it is installed in. Each engine
   * needs new instances.
   */
  stages: () => readonly Stage[];
  /** Kernel options for every engine. `source.engine.mattebox.config` wins over them. */
  config?: Partial<KernelConfig> | undefined;
}
