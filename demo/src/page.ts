// The page around the player, shared by the HTML page and the React page: the
// masthead, the chooser with the streams and the SRG SSR search, the code
// panel, the event log and the engine panel.
// Each page adds its own player.
import type { MatteboxAdapter, MatteboxSource } from '@mattebox/videojs';
import type { Mattebox, MatteboxError } from 'mattebox';
import { mountDvr } from '../../examples/dvr.js';
import {
  GROUP_HINTS,
  GROUPS,
  isDash,
  playable,
  STREAMS,
  type StreamEntry,
  tagsOf,
} from './catalogue.js';
import { codePanel } from './code-panel.js';
import { enginePanel } from './engine-panel.js';
import { eventLog, type Level } from './event-log.js';
import {
  type Composition,
  compose,
  EXTRA_STAGE_NAMES,
  type ExtraStage,
  PRESETS,
  type PresetName,
  suggestedPreset,
} from './presets.js';
import type { Generator } from './project.js';
import {
  BUSINESS_UNITS,
  type BusinessUnit,
  EXAMPLES,
  type Programme,
  resolve,
  search,
} from './srgssr.js';
import {
  type Choice,
  isLoadable,
  KEY_SYSTEMS,
  type KeySystem,
  type PageState,
  readState,
  writeState,
} from './state.js';
import { wireTheme } from './theme.js';

/** Which page this is. The two differ in their player and in the code they show. */
export type Family = 'html' | 'react';

/** What the shared page needs from the player of a page. */
export interface PlayerPort {
  /** Gives the player its source. Null unloads the stream. */
  load(source: MatteboxSource | null): void;
}

export interface Demo {
  /** The engine of this page: the preset of the URL and the stages added to it. */
  readonly composition: Composition;
  /** Where the page puts its player. */
  readonly stage: HTMLElement;
  /** Starts the page once its player exists. It then loads the stream of the URL. */
  start(port: PlayerPort): void;
  /** Gives the page the element or the adapter to read the engine from. Null takes it away. */
  attach(media: MatteboxAdapter | null): void;
}

const MARKUP = `
  <header class="masthead">
    <a class="home" href="https://mattebox.ch/"><img class="logo" src="/logo.svg" alt="Mattebox, the website"></a>
    <h1>Mattebox for Video.js</h1>
    <button type="button" id="open-content" class="chooser">
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.8 12.8L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
      <span>Load content</span>
    </button>
    <nav class="segments" aria-label="Demo pages">
      <a id="page-html" class="segment" href="./">HTML</a>
      <a id="page-react" class="segment" href="./react.html">React</a>
    </nav>
    <button type="button" id="theme-toggle" class="theme-toggle"></button>
    <a class="github" href="https://github.com/jboix/mattebox-videojs-adapter">
      <svg viewBox="0 0 16 16" role="img"><title>The repository on GitHub</title><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" /></svg>
    </a>
  </header>

  <dialog id="content-dialog" aria-labelledby="content-title">
    <div class="flag-head">
      <h2 id="content-title">Content</h2>
      <div class="segments" role="tablist" aria-label="Content source">
        <button type="button" class="segment" role="tab" data-route="streams" aria-selected="true">Streams</button>
        <button type="button" class="segment" role="tab" data-route="srgssr" aria-selected="false">SRG SSR</button>
      </div>
      <button type="button" id="close-content" aria-label="Close">✕</button>
    </div>

    <div id="route-streams" role="tabpanel">
      <section id="stream-list" class="picks" aria-label="Streams"></section>
      <div class="row">
        <input id="stream-url" class="grow" placeholder="https://…/master.m3u8  or  manifest.mpd" aria-label="Stream URL" />
        <button type="button" id="load-url">Load</button>
      </div>
      <div class="row wraps">
        <input id="license-url" class="grow" placeholder="License server URL, for an encrypted stream" aria-label="License server URL" />
        <select id="key-system" aria-label="Key system of the license server"></select>
        <input id="certificate-url" class="grow" placeholder="FairPlay certificate URL" aria-label="FairPlay certificate URL" hidden />
      </div>
    </div>

    <div id="route-srgssr" role="tabpanel" hidden>
      <div class="row">
        <select id="srg-unit" aria-label="Business unit"></select>
        <input id="srg-query" class="grow" type="search" placeholder="Search a title" autocomplete="off" aria-label="Search" />
      </div>
      <form id="srg-form" class="row">
        <input id="srg-urn" class="grow" autocomplete="off" placeholder="A URN, such as urn:rts:video:…" aria-label="URN" />
        <button type="submit">Play</button>
      </form>
      <p id="srg-state" class="hint" aria-live="polite"></p>
      <ol id="srg-list" class="picks" aria-label="Programmes"></ol>
    </div>
  </dialog>

  <main class="rig">
    <div class="frame">
      <section aria-label="Player">
        <div id="watch" class="watch"></div>
        <div id="dvr"></div>
        <p id="status" class="status" aria-live="polite"></p>
        <p id="note" class="hint"></p>
      </section>
      <section class="flag flag-bottom" aria-labelledby="code-title">
        <div class="flag-head">
          <h2 id="code-title">Integration</h2>
          <select id="example" aria-label="Integration example">
            <option value="basic">Basic playback</option>
            <option value="dvr" disabled>Live clock and DVR</option>
            <option value="auto">Switch skins automatically</option>
          </select>
        </div>
        <p class="hint">Use your own manifest URL in your app. Local streams run on the demo server.</p>
        <div class="install-line">
          <span aria-hidden="true">$</span>
          <code id="install"></code>
          <button id="copy-install" type="button" aria-label="Copy install command" title="Copy install command">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
              <g><rect x="8" y="8" width="13" height="13" rx="1"/><path d="M16 5V3H3v13h2"/></g>
              <path d="m4 12 5 5L20 6"/>
            </svg>
          </button>
        </div>
        <div id="install-feedback" role="status"></div>
        <div id="code"></div>
      </section>
      <section class="flag flag-bottom" aria-labelledby="log-title">
        <details class="fold"><summary id="log-title">Playback events</summary>
        <p class="hint">Events of the engine, of the video and of the element, in order.</p>
        <div id="log"></div></details>
      </section>
    </div>

    <aside class="flag flag-right" aria-label="Video.js and the engine">
      <div class="flag-head">
        <h2>Video.js</h2>
      </div>
      <p class="hint">The demo switches skins when you change streams. Basic playback shows the stock player for the current stream. Select a live stream to try the clock and DVR slider.</p>
      <div class="flag-head flag-next">
        <h2>The engine</h2>
      </div>
      <label class="field">
        <span>Preset</span>
        <select id="preset"></select>
      </label>
      <details class="fold"><summary>Advanced configuration</summary><div class="field">
        <span>Stages added to the preset</span>
        <div id="extra-stages" class="checks"></div>
      </div>
      <p class="hint">An element name is registered once per page. The page loads again when you change the preset or a stage, and it opens the same stream.</p>
      <details class="fold" id="stages-fold">
        <summary><svg class="chevron" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" /></svg><span>Stages</span><span id="stages-count" class="fold-note"></span></summary>
        <div id="stages" class="tags fold-body"></div>
      </details>
      </details><details class="fold"><summary>Playback statistics</summary>
      <dl id="readout" class="readout"></dl></details>
    </aside>
  </main>
`;

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`The page has no #${id}.`);
  return element as T;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className !== '') node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** The engine events the log lists, and the level of the ones that are not plain information. */
const ENGINE_EVENTS: Readonly<Record<string, Level>> = {
  error: 'error',
  'lifecycle:loading': 'info',
  'presentation:changed': 'info',
  'tracks:changed': 'info',
  'tracks:selected': 'info',
  'playback:stalled': 'warn',
  'playback:ended': 'info',
  'command:rejected': 'warn',
  'kernel:slice-error': 'error',
  'quality:constraints-unsatisfiable': 'warn',
  'quality:coupling-unsatisfiable': 'warn',
  'quality:pin-unsatisfiable': 'warn',
  'quota:exhausted': 'warn',
  'recovery:excluded': 'warn',
  'recovery:flush': 'warn',
  'recovery:gap-jump': 'warn',
  'recovery:nudge': 'warn',
  'recovery:skip': 'warn',
  'recovery:readmitted': 'info',
  'steering:failover': 'warn',
  'drm:encrypted': 'info',
  'drm:keysystem': 'info',
  'drm:keystatus': 'info',
  'drm:renewing': 'info',
  'codecprobe:detected': 'info',
  'presentation:protection': 'info',
};

/** The events of the video, and the ones the adapter adds, with their level. */
const MEDIA_EVENTS: Readonly<Record<string, Level>> = {
  sourcechange: 'info',
  emptied: 'info',
  loadstart: 'info',
  loadedmetadata: 'info',
  canplay: 'info',
  play: 'info',
  playing: 'info',
  pause: 'info',
  waiting: 'warn',
  seeking: 'info',
  seeked: 'info',
  ended: 'info',
  error: 'error',
  durationchange: 'info',
  resize: 'info',
  encrypted: 'info',
  waitingforkey: 'warn',
  streamtypechange: 'info',
  targetlivewindowchange: 'info',
};

/** A payload as one short line. Bytes and nested lists become their length. */
function brief(payload: unknown): string {
  if (payload === undefined || payload === null) return '';
  if (typeof payload !== 'object') return String(payload);
  try {
    const text = JSON.stringify(payload, (key, value: unknown) => {
      // The trace of a fatal error is long, and the panel has the error.
      if (key === 'trace') return undefined;
      if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) {
        return `${value.byteLength} bytes`;
      }
      if (value instanceof Map || value instanceof Set) return `${value.size} entries`;
      if (Array.isArray(value) && value.length > 8) return `${value.length} items`;
      if (typeof value === 'bigint') return String(value);
      return value;
    });
    return text.length > 240 ? `${text.slice(0, 240)}…` : text;
  } catch {
    return 'a value that is not JSON';
  }
}

/** Builds the page for a family. The player comes from the page itself, through `start`. */
export async function createDemo(family: Family, project: Generator): Promise<Demo> {
  const app = byId<HTMLElement>('app');
  app.innerHTML = MARKUP;
  wireTheme(byId<HTMLButtonElement>('theme-toggle'));

  let state: PageState = readState(location.search);
  const composition = await compose(state.preset, state.stages);
  const has = (stage: string): boolean => composition.names.includes(stage);
  const reads = {
    hls: has('hls-cmaf') || has('hls-ll'),
    dash: has('dash-cmaf') || has('dash-ll'),
  };

  const status = byId<HTMLElement>('status');
  const note = byId<HTMLElement>('note');
  const dialog = byId<HTMLDialogElement>('content-dialog');
  const code = codePanel(byId<HTMLElement>('code'), say);
  const log = eventLog(byId<HTMLElement>('log'), 'Events');
  const panel = enginePanel(byId<HTMLElement>('readout'), composition);

  let port: PlayerPort | null = null;
  let media: MatteboxAdapter | null = null;
  /** What the status calls the stream on the page. */
  let playing = '';
  let source: MatteboxSource | null = null;
  /** What plays. The page that names no stream plays one and keeps its URL short. */
  let current: Choice | null = null;
  let resolving: AbortController | null = null;

  function say(text: string, level: '' | 'ok' | 'bad' = ''): void {
    status.textContent = text;
    status.className = `status ${level}`.trim();
  }

  // ---- the URL, and the two pages ------------------------------------------

  /** Puts the state in the address bar and in the links to the two pages. */
  function reflect(): void {
    const query = writeState(state);
    history.replaceState(null, '', `${location.pathname}${query}`);
    const pages = {
      html: byId<HTMLAnchorElement>('page-html'),
      react: byId<HTMLAnchorElement>('page-react'),
    };
    pages.html.href = `./${query}`;
    pages.react.href = `./react.html${query}`;
    pages[family].setAttribute('aria-current', 'page');
  }

  /** Opens the page again with another engine. An element name takes one definition per page. */
  function reopen(preset: PresetName, stages: readonly ExtraStage[]): void {
    location.assign(`${location.pathname}${writeState({ ...state, preset, stages })}`);
  }

  // ---- the code, and the player ---------------------------------------------

  const install = byId<HTMLElement>('install');
  install.textContent = `npm install @mattebox/videojs mattebox @videojs/${family}@~10.9.0`;
  const copyInstall = byId<HTMLButtonElement>('copy-install');
  const feedback = byId<HTMLElement>('install-feedback');
  let resetCopy: number | undefined;
  copyInstall.onclick = async () => {
    try {
      await navigator.clipboard.writeText(install.textContent ?? '');
      window.clearTimeout(resetCopy);
      copyInstall.classList.add('copied');
      feedback.textContent = 'Install command copied.';
      resetCopy = window.setTimeout(() => {
        copyInstall.classList.remove('copied');
        feedback.textContent = '';
      }, 2000);
    } catch {
      window.clearTimeout(resetCopy);
      copyInstall.classList.remove('copied');
      feedback.textContent = 'Select the install command and copy it manually.';
    }
  };
  const example = byId<HTMLSelectElement>('example');
  const dvr = byId<HTMLElement>('dvr');
  let disposeDvr: (() => void) | undefined;
  let live = false;
  example.onchange = renderCode;
  function renderCode(): void {
    const mode =
      example.value === 'auto' ? 'auto' : example.value === 'dvr' && live ? 'dvr' : 'basic';
    example.value = mode;
    example.querySelector('option[value=dvr]')?.toggleAttribute('disabled', !live);
    disposeDvr?.();
    disposeDvr = media && mode === 'dvr' ? mountDvr(media, dvr) : undefined;
    code.show(project(composition, source, live, mode));
  }

  /** Gives the player the source of the page. */
  function show(): void {
    live = false;
    renderCode();
    port?.load(source);
  }

  // ---- loading ---------------------------------------------------------------

  /** Says which stages a stream needs and the engine on the page lacks. */
  function missing(needs: readonly string[], dash: boolean): string {
    const lacks = needs.filter((stage) => !has(stage));
    if (dash ? !reads.dash : !reads.hls) lacks.unshift(dash ? 'a DASH stage' : 'an HLS stage');
    if (lacks.length === 0) return '';
    return `This stream needs ${lacks.join(' and ')}. Select the ${suggestedPreset(dash, needs)} preset to play it.`;
  }

  /** Gives the player a source and shows what the page now plays. */
  function give(
    next: MatteboxSource,
    stream: { label: string; about: string; bad: boolean },
  ): void {
    source = next;
    playing = stream.label;
    note.textContent = stream.about;
    note.classList.toggle('bad', stream.bad);
    panel.note(null);
    say(`loading ${stream.label}…`);
    show();
  }

  function loadUrl(choice: Extract<Choice, { kind: 'url' }>, entry: StreamEntry | undefined): void {
    const lacks = missing(
      [...(entry?.needs ?? []), ...(choice.drm !== undefined ? ['eme-core'] : [])].filter(
        (stage, index, all) => all.indexOf(stage) === index,
      ),
      isDash(choice.src),
    );
    const about = lacks !== '' ? lacks : (entry?.note ?? '');
    give(
      { src: playable(choice.src), ...(choice.drm !== undefined ? { drm: choice.drm } : {}) },
      {
        label: entry?.label ?? choice.src,
        about,
        bad: lacks !== '',
      },
    );
  }

  async function loadUrn(urn: string, title: string): Promise<void> {
    resolving = new AbortController();
    say(`resolving ${title}…`);
    note.textContent = '';
    try {
      const resolved = await resolve(urn, reads, resolving.signal);
      const lacks = missing(resolved.source.drm !== undefined ? ['eme-core'] : [], resolved.dash);
      give(resolved.source, {
        label: resolved.title,
        about: lacks !== '' ? lacks : `${urn}, resource: ${resolved.resource}`,
        bad: lacks !== '',
      });
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
      source = null;
      show();
      say(`could not play ${urn}: ${String((error as Error).message)}`, 'bad');
    }
  }

  /**
   * One way in for every choice: a listed stream, a typed URL, a search result or the page URL.
   *
   * @param from.title - What to call an SRG SSR programme until its title arrives.
   * @param from.named - Whether the choice goes in the page URL. The stream a page plays by default does not.
   */
  function play(choice: Choice, from: { title?: string; named?: boolean } = {}): void {
    const { title, named = true } = from;
    resolving?.abort();
    resolving = null;
    const entry = choice.kind === 'url' ? STREAMS.find((s) => s.url === choice.src) : undefined;
    current = choice;
    if (named) state = { ...state, choice };
    reflect();
    markCurrent();
    if (dialog.open) dialog.close();
    if (choice.kind === 'url') loadUrl(choice, entry);
    else void loadUrn(choice.urn, title ?? choice.urn);
  }

  // ---- the chooser: streams --------------------------------------------------

  const streamList = byId<HTMLElement>('stream-list');
  const streamUrl = byId<HTMLInputElement>('stream-url');
  const licenseUrl = byId<HTMLInputElement>('license-url');
  const keySystem = byId<HTMLSelectElement>('key-system');
  const certificateUrl = byId<HTMLInputElement>('certificate-url');

  function pick(
    title: string,
    meta: string,
    tags: readonly string[],
  ): [HTMLLIElement, HTMLButtonElement] {
    const item = document.createElement('li');
    const button = element('button', '');
    button.type = 'button';
    const list = element('span', 'tags');
    for (const text of tags) {
      list.append(element('span', 'tag', text));
    }
    button.append(
      element('span', 'result-title', title),
      list,
      element('span', 'result-meta', meta),
    );
    item.append(button);
    return [item, button];
  }

  for (const group of GROUPS) {
    const entries = STREAMS.filter((stream) => stream.group === group);
    const heading = element('h3', 'picks-group', group);
    heading.append(element('span', '', GROUP_HINTS[group]));
    const list = document.createElement('ol');
    list.setAttribute('aria-label', group);
    for (const entry of entries) {
      const [item, button] = pick(entry.label, entry.url, tagsOf(entry));
      item.dataset.key = entry.url;
      button.addEventListener('click', () => {
        play({ kind: 'url', src: entry.url, drm: entry.drm });
      });
      list.append(item);
    }
    streamList.append(heading, list);
  }

  for (const [value, name] of Object.entries(KEY_SYSTEMS)) {
    keySystem.append(new Option(name, value));
  }
  keySystem.addEventListener('change', () => {
    certificateUrl.hidden = keySystem.value !== 'com.apple.fps';
  });

  function loadTyped(): void {
    const src = streamUrl.value.trim();
    if (src === '') return;
    const license = licenseUrl.value.trim();
    const certificate = certificateUrl.hidden ? '' : certificateUrl.value.trim();
    if (!isLoadable(src) || (license !== '' && !isLoadable(license))) {
      say('not a URL the page can load', 'bad');
      dialog.close();
      return;
    }
    play({
      kind: 'url',
      src,
      ...(license !== ''
        ? {
            drm: {
              [keySystem.value as KeySystem]: {
                licenseUrl: license,
                ...(certificate !== '' ? { serverCertificateUrl: certificate } : {}),
              },
            },
          }
        : {}),
    });
  }
  byId<HTMLButtonElement>('load-url').addEventListener('click', loadTyped);
  for (const input of [streamUrl, licenseUrl, certificateUrl]) {
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') loadTyped();
    });
  }

  /** Marks the pick that plays, and shows the choice in the form. */
  function markCurrent(): void {
    const choice = current;
    const key = choice === null ? '' : choice.kind === 'url' ? choice.src : choice.urn;
    for (const item of dialog.querySelectorAll<HTMLElement>('li[data-key]')) {
      item.classList.toggle('current', item.dataset.key === key);
    }
    if (choice?.kind !== 'url') return;
    streamUrl.value = choice.src;
    const [system] = Object.entries(choice.drm ?? {});
    licenseUrl.value = system?.[1].licenseUrl ?? '';
    certificateUrl.value = system?.[1].serverCertificateUrl ?? '';
    if (system !== undefined) keySystem.value = system[0];
    certificateUrl.hidden = keySystem.value !== 'com.apple.fps';
  }

  // ---- the chooser: SRG SSR --------------------------------------------------

  {
    const unit = byId<HTMLSelectElement>('srg-unit');
    const query = byId<HTMLInputElement>('srg-query');
    const form = byId<HTMLFormElement>('srg-form');
    const urn = byId<HTMLInputElement>('srg-urn');
    const tell = byId<HTMLElement>('srg-state');
    const list = byId<HTMLOListElement>('srg-list');
    let inflight: AbortController | null = null;
    let debounce = 0;

    for (const name of BUSINESS_UNITS) {
      unit.append(new Option(name.toUpperCase(), name, false, name === 'rts'));
    }

    function render(programmes: readonly Programme[]): void {
      list.replaceChildren();
      for (const programme of programmes) {
        const [item, button] = pick(programme.title, `${programme.urn} · ${programme.note}`, []);
        item.dataset.key = programme.urn;
        button.addEventListener('click', () => {
          urn.value = programme.urn;
          play({ kind: 'urn', urn: programme.urn }, { title: programme.title });
        });
        list.append(item);
      }
      markCurrent();
    }

    function examples(): void {
      inflight?.abort();
      render(EXAMPLES);
      tell.textContent = 'Programmes to try. Type a title to search.';
      tell.classList.remove('bad');
    }

    async function find(words: string): Promise<void> {
      inflight?.abort();
      inflight = new AbortController();
      tell.textContent = 'searching…';
      tell.classList.remove('bad');
      try {
        const found = await search(unit.value as BusinessUnit, words, inflight.signal);
        render(found);
        tell.textContent = found.length === 0 ? 'nothing found' : `${found.length} programmes`;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        list.replaceChildren();
        tell.textContent = `the search failed: ${String((error as Error).message)}`;
        tell.classList.add('bad');
      }
    }

    function submit(): void {
      clearTimeout(debounce);
      const words = query.value.trim();
      // An emptied search goes back to the programmes to try.
      if (words === '') examples();
      else debounce = window.setTimeout(() => void find(words), 300);
    }

    query.addEventListener('input', submit);
    unit.addEventListener('change', submit);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = urn.value.trim();
      if (value === '') return;
      if (!/^urn:[\w.:-]+$/.test(value)) {
        tell.textContent = 'not a URN';
        tell.classList.add('bad');
        return;
      }
      play({ kind: 'urn', urn: value });
    });
    examples();
  }

  // ---- the chooser: the dialog and its two tabs ------------------------------

  byId<HTMLButtonElement>('open-content').addEventListener('click', () => {
    dialog.showModal();
    dialog.querySelector('li.current')?.scrollIntoView({ block: 'center' });
  });
  byId<HTMLButtonElement>('close-content').addEventListener('click', () => dialog.close());
  // A click on the backdrop, which is the dialog itself and not its content, closes it.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  const tabs = [...dialog.querySelectorAll<HTMLButtonElement>('[data-route]')];
  function showRoute(route: string): void {
    for (const tab of tabs) tab.setAttribute('aria-selected', String(tab.dataset.route === route));
    for (const tabPanel of dialog.querySelectorAll<HTMLElement>('[role="tabpanel"]')) {
      tabPanel.hidden = tabPanel.id !== `route-${route}`;
    }
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => showRoute(tab.dataset.route ?? 'streams'));
  }

  // ---- the engine: the preset, the added stages, the stage list ---------------

  {
    const preset = byId<HTMLSelectElement>('preset');
    for (const name of PRESETS) preset.append(new Option(name, name, false, name === state.preset));
    preset.addEventListener('change', () => reopen(preset.value as PresetName, state.stages));

    const extras = byId<HTMLElement>('extra-stages');
    for (const name of EXTRA_STAGE_NAMES) {
      const label = element('label', 'check');
      const box = document.createElement('input');
      box.type = 'checkbox';
      // A stage of the preset is on and stays on.
      const inPreset = composition.presetStages.includes(name);
      box.checked = inPreset || composition.added.includes(name);
      box.disabled = inPreset;
      if (inPreset) label.title = `The ${composition.preset} preset has this stage.`;
      box.addEventListener('change', () => {
        const stages = composition.added.filter((stage) => stage !== name);
        reopen(state.preset, box.checked ? [...stages, name] : stages);
      });
      label.append(box, element('span', '', name));
      extras.append(label);
    }

    const stages = byId<HTMLElement>('stages');
    for (const name of composition.names) {
      const added = (composition.added as readonly string[]).includes(name);
      stages.append(element('span', added ? 'tag added' : 'tag', name));
    }
    byId<HTMLElement>('stages-count').textContent = `${composition.names.length} in this engine`;
  }

  // ---- the engine and the video, in the log and in the status ----------------

  let engine: Mattebox | null = null;
  let offEngine: Array<() => void> = [];
  /** The last presentation line of the log, so the same one is not written again. */
  let lastPresentation = '';

  /** Listens to the engine of the player. A source with new engine options builds a new one. */
  function follow(): void {
    const next = media?.engine ?? null;
    if (next === engine) return;
    for (const off of offEngine) off();
    engine = next;
    offEngine = [];
    if (next === null) return;
    for (const [name, level] of Object.entries(ENGINE_EVENTS)) {
      offEngine.push(
        next.on(name, (payload) => {
          const error = name === 'error' ? (payload as MatteboxError) : null;
          if (error !== null) panel.note(error);
          // An error the engine recovers from is a warning.
          const shown = error !== null && !error.fatal ? 'warn' : level;
          const line = `${name} ${brief(payload)}`.trim();
          // A live stream reports its presentation at each reload of the playlist. Once is enough.
          if (name === 'presentation:changed' && line === lastPresentation) return;
          if (name === 'presentation:changed' || name === 'lifecycle:loading') {
            lastPresentation = name === 'presentation:changed' ? line : '';
          }
          log.write('engine', line, shown);
        }),
      );
    }
  }

  const onMedia = (event: Event): void => {
    const target = media;
    if (target === null) return;
    follow();
    let detail = '';
    if (event.type === 'error') {
      const error = target.error;
      if (error !== null) {
        const context = typeof error.context === 'string' ? ` ${error.context}` : '';
        detail = `code ${error.code}${context}: ${error.message}`;
        say(`${playing}: ${detail}`, 'bad');
      }
    }
    if (event.type === 'sourcechange') detail = target.src;
    if (event.type === 'streamtypechange' || event.type === 'loadedmetadata') {
      const next = target.streamType === 'live';
      if (live !== next) {
        live = next;
        renderCode();
      }
      detail = target.streamType;
    }
    if (event.type === 'durationchange') detail = String(target.duration);
    if (event.type === 'loadedmetadata' && target.error === null) {
      say(`${playing}, through the ${composition.preset} preset`, 'ok');
    }
    // A stream the engine recovered plays after its error.
    if (event.type === 'playing' && target.error === null && !status.classList.contains('ok')) {
      say(`${playing}, through the ${composition.preset} preset`, 'ok');
    }
    log.write('media', `${event.type} ${detail}`.trim(), MEDIA_EVENTS[event.type] ?? 'info');
    panel.refresh();
  };

  // The engine has no event for a change of the playing rendition or of the buffer.
  window.setInterval(() => {
    follow();
    panel.refresh();
  }, 500);

  reflect();
  renderCode();

  return {
    composition,
    stage: byId<HTMLElement>('watch'),
    start(player) {
      port = player;
      // A programme takes a moment to resolve. The page has an empty player until then.
      if (state.choice?.kind === 'urn') show();
      // The page plays on arrival: the stream of the URL, or the first one of the list.
      const first = STREAMS[0];
      if (state.choice !== null) play(state.choice);
      else if (first !== undefined) {
        play({ kind: 'url', src: first.url }, { named: false });
      }
    },
    attach(next) {
      if (next === media) return;
      for (const type of Object.keys(MEDIA_EVENTS)) {
        media?.removeEventListener(type, onMedia);
        next?.addEventListener(type, onMedia);
      }
      media = next;
      live = next?.streamType === 'live';
      renderCode();
      panel.attach(next);
      follow();
    },
  };
}
