// The adapter: the media object Video.js drives, and the life of the engine behind it.
import type {
  CommonMediaEvents,
  EngineAdapter,
  MediaAudioTrackCapability,
  MediaError,
  MediaStreamType,
  MediaVideoRenditionCapability,
  MediaVideoTrackCapability,
} from '@videojs/media';
import {
  HTMLAudioAdapter,
  type HTMLMediaAdapter,
  type HTMLMediaTargetLike,
  HTMLVideoAdapter,
} from '@videojs/media/dom';
import { MediaTracksMixin } from '@videojs/media/media-tracks';
import { type Mattebox, mattebox } from 'mattebox';
import type {} from 'mattebox/stages/pdt';
import { bridgeAudioTracks } from './audio-tracks.js';
import type { Bridge } from './bridge.js';
import { bridgeCueTracks } from './cue-tracks.js';
import { type DrmLink, linkDrm } from './drm.js';
import { EngineLifecycle } from './engine-lifecycle.js';
import { bridgeErrors, fromThrown } from './errors.js';
import { bridgeLive, type LiveBridge } from './live.js';
import { firstPlayable, type LoadRequest, loadMode, toLoadRequest } from './load.js';
import { bridgeRenditionCap } from './rendition-cap.js';
import { bridgeRenditions } from './renditions.js';
import type {
  MatteboxAdapterOptions,
  MatteboxAdapterProps,
  MatteboxEngineOptions,
  MatteboxSource,
  MatteboxSourceChild,
} from './source.js';
import { createTextTrackView, type TextTrackView } from './text-tracks.js';
import { deepEqual, defined } from './utils.js';

/** Builds one engine from the options of the current source. */
type EngineFactory = (options: MatteboxEngineOptions) => Mattebox;

/** An engine, and what goes with it for its whole life. */
interface Built {
  readonly engine: Mattebox;
  /** The `source.engine.mattebox` it was built with. Other options build another engine. */
  readonly options: MatteboxEngineOptions;
  readonly drm: DrmLink;
}

/**
 * Runs an engine call that empties the element, then puts the `<track>`
 * children back. Video.js reads a storyboard and chapters from them.
 */
async function keepingTracks(element: HTMLMediaElement, run: () => Promise<void>): Promise<void> {
  const tracks = [...element.children].filter((child) => child.localName === 'track');
  try {
    await run();
  } finally {
    for (const track of tracks) if (track.parentNode === null) element.append(track);
  }
}

/** An `emptied` or `loadstart` the adapter dispatches itself, told apart from the element's. */
class LoadEvent extends Event {}

/** The track lists the bridges fill. */
type TrackLists = MediaVideoTrackCapability &
  MediaVideoRenditionCapability &
  MediaAudioTrackCapability;

/** A media class of Video.js with its track lists: the one of a `<video>` or the one of an `<audio>`. */
type MediaClass = new (
  // biome-ignore lint/suspicious/noExplicitAny: TypeScript asks a class that others extend in a function for this signature.
  ...args: any[]
) => HTMLMediaAdapter<HTMLMediaTargetLike, CommonMediaEvents> & TrackLists;

/**
 * What an adapter adds to the media class of Video.js it extends.
 *
 * @fires sourcechange - `source` was set. Read `source` for the new value.
 */
export interface MatteboxMedia
  extends EngineAdapter<Mattebox, HTMLMediaElement>,
    MatteboxAdapterProps {
  /** The engine, or null before the first attach and after `destroy`. New engine options replace it. */
  readonly engine: Mattebox | null;
  /** Broadcast time at the playhead, or null when the stream has no date. */
  readonly wallClockTime: Date | null;
  /**
   * The `<source>` children of the element, as data. While `src` is empty, the
   * engine loads the first one it can play. The element and the component
   * write this list.
   */
  sourceChildren: readonly MatteboxSourceChild[];
  /** The last fatal error of the current source, or null. A new source clears it. */
  readonly error: MediaError | null;
  /** The text tracks of the stream and of the page. One list for the life of the adapter. */
  readonly textTracks: TextTrackList;
}

/** The static side of an adapter class. */
interface MatteboxMediaClass {
  // biome-ignore lint/suspicious/noExplicitAny: the signature of a class that `withStages` extends.
  new (...args: any[]): MatteboxMedia;
  readonly defaultProps: MatteboxAdapterProps;
  /** The engine name Video.js reports to analytics. */
  readonly engineName: string;
  /** Set by `createMatteboxAdapter` and `createMatteboxAudioAdapter`. */
  readonly createEngine: EngineFactory | null;
}

/**
 * Returns `Parent` with a Mattebox engine behind it. The video adapter and
 * the audio adapter are this one class body, on two media classes of Video.js.
 */
function withEngine<Base extends MediaClass>(Parent: Base): Base & MatteboxMediaClass {
  /**
   * The adapter whose engine holds each element. A detach frees the element
   * one microtask later, so an adapter that takes an element asks its holder
   * to let go first.
   */
  const holders = new WeakMap<HTMLMediaElement, WithEngine>();

  class WithEngine extends Parent implements MatteboxMedia {
    static readonly defaultProps: MatteboxAdapterProps = { src: '', source: null };
    /** The engine name Video.js reports to analytics. */
    static readonly engineName: string = 'mattebox';
    /** Set by `createMatteboxAdapter`. */
    static readonly createEngine: EngineFactory | null = null;

    // What the page asked for.
    #source: MatteboxSource | null = null;
    #children: readonly MatteboxSourceChild[] = [];
    /** The element the page wants attached. */
    #wanted: HTMLMediaElement | null = null;
    /** Whether `load()` asked for the source again. */
    #reload = false;
    #userStreamType: MediaStreamType = 'unknown';
    /** Whether the adapter was destroyed. An attach revives it. */
    #retired = false;

    // What the engine has.
    #built: Built | null = null;
    /** The element the engine holds. */
    #held: HTMLMediaElement | null = null;
    /** The source of the current load. */
    #loaded: LoadRequest | null = null;
    /** Whether the engine has not received `#loaded` yet. `preload` holds it until playback is asked for. */
    #pending = false;
    /** Whether the manifest of a held source was fetched ahead. */
    #warmed = false;
    /** The `<source>` child chosen at the last load, while the page gives no URL. */
    #child: MatteboxSourceChild | null = null;
    #error: MediaError | null = null;

    // The links from the engine to the lists and the state Video.js reads.
    #bridges: Bridge[] = [];
    #cap: Bridge | null = null;
    #preloadWatch: MutationObserver | null = null;
    #stopErrors: (() => void) | null = null;
    #live: LiveBridge | null = null;
    #text: TextTrackView | null = null;

    // The pass that moves the engine to what the page asked for.
    #lifecycle = new EngineLifecycle(
      () => this.#pass(),
      (error) => this.#setError(fromThrown(error)),
    );

    // biome-ignore lint/suspicious/noExplicitAny: TypeScript asks a class that extends its parameter for this signature.
    constructor(...args: any[]) {
      super(...args);
      // Added before any listener of the player, so it runs before them.
      this.addEventListener('emptied', this.#dropElementLoadEvent);
      this.addEventListener('loadstart', this.#dropElementLoadEvent);
    }

    // The element fires `emptied` and `loadstart` one task after the engine
    // resets the MediaSource. An error the engine raises inside `load()` comes
    // before them, and Video.js clears its error on `emptied`. So the adapter
    // announces each load itself, in order, and drops the element's late pair.
    #dropElementLoadEvent = (event: Event): void => {
      if (!(event instanceof LoadEvent)) event.stopImmediatePropagation();
    };

    // -- EngineAdapter ---------------------------------------------------------

    /** The engine, or null before the first attach and after `destroy`. New engine options replace it. */
    get engine(): Mattebox | null {
      // The engine of a destroyed adapter lets go of the element one step later.
      return this.#retired ? null : (this.#built?.engine ?? null);
    }

    get wallClockTime(): Date | null {
      const seconds = this.engine?.pdt?.toWallClock(this.currentTime);
      return seconds == null ? null : new Date(seconds * 1000);
    }

    override attach(target: HTMLMediaElement): void {
      if (!target || this.#wanted === target) return;
      super.attach(target);
      this.#wanted = target;
      this.#retired = false;
      this.#lifecycle.schedule();
    }

    override detach(): void {
      if (this.#wanted === null) return;
      this.#wanted = null;
      // The bridges read the track lists, which the base `detach` drops.
      this.#unbridge();
      super.detach();
      // The engine releases the element one microtask later, as `attach` takes
      // it. React StrictMode detaches and attaches the same element in one task,
      // and the engine then keeps the element and its source.
      this.#lifecycle.schedule();
    }

    override destroy(): void {
      this.#retired = true;
      this.detach();
      void this.#lifecycle.run();
      super.destroy();
    }

    // -- Source ----------------------------------------------------------------

    override get src(): string {
      return this.#source?.src ?? '';
    }

    /** Manifest URL. Setting it keeps the other fields of `source`. */
    override set src(value: string) {
      const next: MatteboxSource = defined({ ...this.#source, src: value || undefined });
      // One path stores the source, loads it and dispatches `sourcechange`.
      this.source = Object.keys(next).length > 0 ? next : null;
    }

    get source(): MatteboxSource | null {
      return this.#source;
    }

    /**
     * Structured source. A new URL, `type` or `start` loads in the same engine.
     * New `engine.mattebox` options build a new engine.
     */
    set source(value: MatteboxSource | null) {
      const source = value ?? null;
      if (source === this.#source) return;
      this.#source = source;
      this.dispatchEvent(new Event('sourcechange'));
      this.#lifecycle.schedule();
    }

    /**
     * The `<source>` children of the element, as data. While `src` is empty, the
     * engine loads the first one it can play. The element and the component
     * write this list.
     */
    get sourceChildren(): readonly MatteboxSourceChild[] {
      return this.#children;
    }

    set sourceChildren(value: readonly MatteboxSourceChild[]) {
      this.#children = value ?? [];
      this.#lifecycle.schedule();
    }

    /** The URL the engine has loaded: `src`, or the `<source>` child it chose. The `<video>` holds a Media Source instead. */
    override get currentSrc(): string {
      return this.#loaded === null ? '' : new URL(this.#loaded.src, document.baseURI).href;
    }

    /**
     * Loads the current source again, and chooses among the `<source>` children
     * again. The element's own `load()` would drop the MediaSource.
     */
    override load(): void {
      this.#reload = true;
      this.#lifecycle.schedule();
    }

    /**
     * Starts playback. A source that `preload` holds goes to the engine first,
     * so the element has it when it starts to play.
     */
    override play(): Promise<void> {
      this.#feed(true);
      return super.play();
    }

    // -- Errors, live, text ----------------------------------------------------

    /** The last fatal error of the current source, or null. A new source clears it. */
    override get error(): MediaError | null {
      return this.#error;
    }

    /** What the engine detected, or the value the page set. Set `'unknown'` to return to detection. */
    override get streamType(): MediaStreamType {
      if (this.#userStreamType !== 'unknown') return this.#userStreamType;
      return this.#live?.streamType ?? 'unknown';
    }

    override set streamType(value: MediaStreamType) {
      const before = this.streamType;
      this.#userStreamType = value ?? 'unknown';
      if (this.streamType !== before) this.dispatchEvent(new Event('streamtypechange'));
    }

    /** The position the engine plays a live stream at, or NaN. */
    override get liveEdgeStart(): number {
      return this.#live?.liveEdgeStart ?? Number.NaN;
    }

    /** 0 for a sliding live window, Infinity for one that keeps its past, NaN when not live. */
    override get targetLiveWindow(): number {
      return this.#live?.targetLiveWindow ?? Number.NaN;
    }

    override get currentTime(): number {
      return super.currentTime;
    }

    override set currentTime(value: number) {
      // The live button of Video.js seeks to the end of `seekable`. That is past
      // the hold-back, where playback stalls. The engine's edge takes the seek.
      if (this.#live?.seekPastEdge(value)) return;
      super.currentTime = value;
    }

    override get textTracks(): TextTrackList {
      // One list for the adapter's life: Video.js keeps listening to the list
      // it read first, and reads it after a detach.
      this.#text ??= createTextTrackView();
      return this.#text.list;
    }

    // -- Engine life -----------------------------------------------------------

    /**
     * One pass. The engine lets go of an element the page no longer wants, then
     * takes the wanted one and loads the source. The pass returns after a step
     * that waited when the page asked for something else meanwhile. The next
     * pass then starts from the new state.
     */
    async #pass(): Promise<void> {
      const element = this.#wanted;
      const options = this.#source?.engine?.mattebox ?? {};
      const outdated = this.#built !== null && !deepEqual(options, this.#built.options);

      if (this.#built !== null && this.#held !== null && (this.#held !== element || outdated)) {
        await this.#release(this.#built.engine, this.#held);
        if (this.#lifecycle.stale) return;
      }
      if (outdated || this.#retired) this.#built = null;
      if (element === null) return;

      this.#built ??= this.#build(options);
      const { engine } = this.#built;
      if (this.#held === null) {
        await this.#take(engine, element);
        if (this.#lifecycle.stale) return;
      }
      if (this.#bridges.length === 0) this.#bridge(engine, element);
      this.#load(this.#built);
      this.#feed();
      // A new cap in `source` loads nothing, so it is applied here.
      this.#cap?.sync();
    }

    #build(options: MatteboxEngineOptions): Built {
      const create = (this.constructor as unknown as MatteboxMediaClass).createEngine;
      if (create === null) {
        throw new Error(
          'The adapter has no stages. Create the adapter class with createMatteboxAdapter or createMatteboxAudioAdapter.',
        );
      }
      const engine = create(options);
      return { engine, options, drm: linkDrm(engine) };
    }

    /** The engine unloads, and lets go of the element it holds. */
    async #release(engine: Mattebox, held: HTMLMediaElement): Promise<void> {
      this.#unbridge();
      this.#held = null;
      if (holders.get(held) === this) holders.delete(held);
      this.#loaded = null;
      this.#pending = false;
      this.#child = null;
      await keepingTracks(held, () => {
        engine.unload();
        return engine.detach();
      });
    }

    /** The engine takes the element. */
    async #take(engine: Mattebox, element: HTMLMediaElement): Promise<void> {
      // An adapter that detached this element in the same task has not let go of it yet.
      const holder = holders.get(element);
      if (holder !== undefined && holder !== this) void holder.#lifecycle.run();
      await keepingTracks(element, () => engine.attach(element));
      this.#held = element;
      holders.set(element, this);
    }

    /** Starts a load when the page asked for another source, or for none. `#feed` gives it to the engine. */
    #load({ engine, drm }: Built): void {
      const again = this.#reload;
      this.#reload = false;
      // A `<video>` chooses among its `<source>` children when a load starts,
      // and keeps its choice until the next load. The adapter does the same.
      if (this.#source?.src) {
        this.#child = null;
      } else if (this.#child === null || again) {
        this.#child = firstPlayable(this.#children, (type) => engine.accepts(type));
      }
      const request = toLoadRequest(this.#source, this.#child);
      // A `load()` with nothing to load changes nothing.
      const changed = !deepEqual(request, this.#loaded) || (again && request !== null);
      // New license servers apply to the next license request, so a change of
      // `drm` alone loads nothing again.
      const refused = request === null ? null : drm.apply(this.#source?.drm);
      if (!changed && refused === null) return;

      // Unload first, so the element is empty when Video.js reads it on `emptied`.
      if (this.#loaded !== null) engine.unload();
      this.#loaded = request;
      this.#pending = false;
      this.#warmed = false;
      // A refused source never reached the engine, so the next pass loads it even with the same URL.
      this.#reload = refused !== null;
      this.#setError(null);
      // The engine has no event for an unload, so the lists are read again here.
      this.#sync();
      this.dispatchEvent(new LoadEvent('emptied'));
      this.dispatchEvent(new LoadEvent('loadstart'));
      if (refused !== null) {
        this.#setError(refused);
        return;
      }
      this.#pending = request !== null;
    }

    /**
     * Gives the engine the source of the current load. `preload="none"` and
     * `preload="metadata"` hold it until the page asks for playback. The engine
     * has no load that stops at the metadata, so `metadata` fetches the
     * manifest and waits too.
     */
    #feed(playing = false): void {
      const [built, element, request] = [this.#built, this.#held, this.#loaded];
      if (!this.#pending || built === null || element === null || request === null) return;
      const options = defined({ mimeType: request.type, start: request.start });
      const mode = loadMode(element, playing);
      if (mode !== 'load') {
        if (mode === 'metadata' && !this.#warmed) {
          this.#warmed = true;
          // A manifest that fails here fails again at the load, which reports it.
          built.engine.preload(request.src, options).catch(() => {});
        }
        return;
      }
      this.#pending = false;
      built.engine.load(request.src, options);
    }

    #bridge(engine: Mattebox, element: HTMLMediaElement): void {
      this.#live = bridgeLive(engine, element, (type) => {
        // A stream type the page set hides the detected one.
        if (type === 'streamtypechange' && this.#userStreamType !== 'unknown') return;
        this.dispatchEvent(new Event(type));
      });
      this.#text ??= createTextTrackView();
      this.#text.bind(engine, element);
      this.#cap = bridgeRenditionCap(engine, element, () => this.#source ?? {});
      this.#bridges = [
        bridgeRenditions(this, engine, element),
        bridgeAudioTracks(this, engine),
        this.#live,
        this.#cap,
        bridgeCueTracks(engine, element, () => this.#text?.sync()),
      ];
      // A new `preload` or `autoplay` can end the hold of a source.
      this.#preloadWatch = new MutationObserver(() => this.#feed());
      this.#preloadWatch.observe(element, { attributeFilter: ['preload', 'autoplay'] });
      this.#stopErrors = bridgeErrors(engine, (error) => {
        // A failed load leaves the engine without tracks, and without an event for it.
        this.#sync();
        this.#setError(error);
      });
    }

    #sync(): void {
      for (const bridge of this.#bridges) bridge.sync();
      this.#text?.sync();
    }

    #unbridge(): void {
      for (const bridge of this.#bridges) bridge.dispose();
      this.#bridges = [];
      this.#cap = null;
      this.#preloadWatch?.disconnect();
      this.#preloadWatch = null;
      this.#stopErrors?.();
      this.#stopErrors = null;
      const before = this.streamType;
      this.#live = null;
      this.#text?.unbind();
      if (this.streamType !== before) this.dispatchEvent(new Event('streamtypechange'));
    }

    /** Stores the error of the current source, or clears it. A new error dispatches `error`. */
    #setError(error: MediaError | null): void {
      if (this.#error === error) return;
      this.#error = error;
      if (error !== null) {
        this.dispatchEvent(new ErrorEvent('error', { error, message: error.message }));
      }
    }
  }
  return WithEngine;
}

// The mixin of Video.js adds the track lists to the prototype it is given.
// Classes of this package take them, so `HTMLVideoAdapter` and
// `HTMLAudioAdapter` stay as Video.js made them.
class VideoAdapterWithTracks extends HTMLVideoAdapter {}
class AudioAdapterWithTracks extends HTMLAudioAdapter {}

/** A class with the track lists. Named here, so the types of this package name no type of Video.js they cannot import. */
// biome-ignore lint/suspicious/noExplicitAny: the constructor signature of a class with a mixin applied.
type WithTracks<Class> = Class & (new (...args: any[]) => TrackLists);

const VideoBase: WithTracks<typeof VideoAdapterWithTracks> =
  MediaTracksMixin(VideoAdapterWithTracks);
const AudioBase: WithTracks<typeof AudioAdapterWithTracks> =
  MediaTracksMixin(AudioAdapterWithTracks);

/**
 * Plays a `<video>` through a Mattebox engine, in the shape Video.js drives.
 *
 * The class has no stages. `createMatteboxAdapter` returns a subclass that
 * has them. The class itself is exported for types and `instanceof`.
 */
export class MatteboxAdapter extends withEngine(VideoBase) {}

/**
 * Plays an `<audio>` through a Mattebox engine, in the shape Video.js drives.
 *
 * The class has no stages. `createMatteboxAudioAdapter` returns a subclass
 * that has them.
 */
export class MatteboxAudioAdapter extends withEngine(AudioBase) {}

/** The class `createMatteboxAdapter` returns: a `MatteboxAdapter` you can construct. */
export type MatteboxAdapterClass = typeof MatteboxAdapter;

/** The class `createMatteboxAudioAdapter` returns: a `MatteboxAudioAdapter` you can construct. */
export type MatteboxAudioAdapterClass = typeof MatteboxAudioAdapter;

/** Returns a subclass of an adapter class whose engines have the stages of `options`. */
function withStages<Class extends MatteboxMediaClass>(
  Adapter: Class,
  options: MatteboxAdapterOptions,
): Class {
  const { stages, config } = options;
  return class extends Adapter {
    static override readonly createEngine: EngineFactory = (source) =>
      mattebox({
        stages: stages(),
        config: { ...config, ...source.config },
        ...defined({ transport: source.transport }),
      });
  };
}

/**
 * Returns a video adapter class whose engines have the stages you name.
 *
 * @example
 * const Adapter = createMatteboxAdapter({ stages: () => [hlsCmaf(), abr()] });
 */
export function createMatteboxAdapter(options: MatteboxAdapterOptions): MatteboxAdapterClass {
  return withStages(MatteboxAdapter, options);
}

/**
 * Returns an audio adapter class whose engines have the stages you name.
 *
 * @example
 * const Adapter = createMatteboxAudioAdapter({ stages: () => [hlsCmaf(), abr()] });
 */
export function createMatteboxAudioAdapter(
  options: MatteboxAdapterOptions,
): MatteboxAudioAdapterClass {
  return withStages(MatteboxAudioAdapter, options);
}
