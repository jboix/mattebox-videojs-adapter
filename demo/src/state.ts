// The state of the page in its URL: the preset, the added stages and what
// plays. A link opens the same page with the same stream.
import type { Drm } from './catalogue.js';
import {
  DEFAULT_PRESET,
  type ExtraStage,
  isExtraStage,
  isPreset,
  type PresetName,
} from './presets.js';

/** What plays: a manifest URL with its license servers, or an SRG SSR URN. */
export type Choice =
  | { readonly kind: 'url'; readonly src: string; readonly drm?: Drm | undefined }
  | { readonly kind: 'urn'; readonly urn: string };

export interface PageState {
  readonly preset: PresetName;
  /** The stages the page adds to the preset. */
  readonly stages: readonly ExtraStage[];
  /** Null on a page that names no stream. The page then plays the first one of its list. */
  readonly choice: Choice | null;
}

/** The key systems a link can name a license server for. */
export const KEY_SYSTEMS = {
  'com.widevine.alpha': 'Widevine',
  'com.microsoft.playready': 'PlayReady',
  'com.apple.fps': 'FairPlay',
  'org.w3.clearkey': 'ClearKey',
} as const satisfies Record<keyof Drm, string>;

export type KeySystem = keyof typeof KEY_SYSTEMS;

function isKeySystem(name: string | null): name is KeySystem {
  return name !== null && name in KEY_SYSTEMS;
}

/** Whether a typed or linked URL is one the page may load: a path of this origin, or HTTP. */
export function isLoadable(text: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(text, location.href).protocol);
  } catch {
    return false;
  }
}

/** Reads the state from a query string. What it cannot read falls back to the default. */
export function readState(search: string): PageState {
  const params = new URLSearchParams(search);
  const preset = params.get('preset');
  const stages = (params.get('stages') ?? '').split(',').filter(isExtraStage);
  const base = { preset: isPreset(preset) ? preset : DEFAULT_PRESET, stages };

  const urn = params.get('urn');
  if (urn !== null && /^urn:[\w.:-]+$/.test(urn)) {
    return { ...base, choice: { kind: 'urn', urn } };
  }
  const src = params.get('src');
  if (src === null || !isLoadable(src)) return { ...base, choice: null };
  const license = params.get('license');
  const keySystem = params.get('keysystem');
  if (license === null || !isLoadable(license) || !isKeySystem(keySystem)) {
    return { ...base, choice: { kind: 'url', src } };
  }
  const certificate = params.get('certificate');
  return {
    ...base,
    choice: {
      kind: 'url',
      src,
      drm: {
        [keySystem]: {
          licenseUrl: license,
          ...(certificate !== null && isLoadable(certificate)
            ? { serverCertificateUrl: certificate }
            : {}),
        },
      },
    },
  };
}

/** The query string of a state, with the leading `?`, or an empty string for the default page. */
export function writeState(state: PageState): string {
  const params = new URLSearchParams();
  if (state.preset !== DEFAULT_PRESET) params.set('preset', state.preset);
  if (state.stages.length > 0) params.set('stages', state.stages.join(','));
  const { choice } = state;
  if (choice?.kind === 'urn') params.set('urn', choice.urn);
  if (choice?.kind === 'url') {
    params.set('src', choice.src);
    // A link names one key system. Every listed stream and the form have one.
    const [entry] = Object.entries(choice.drm ?? {});
    if (entry !== undefined) {
      const [keySystem, system] = entry;
      params.set('license', system.licenseUrl);
      params.set('keysystem', keySystem);
      if (system.serverCertificateUrl) params.set('certificate', system.serverCertificateUrl);
    }
  }
  const query = params.toString();
  return query === '' ? '' : `?${query}`;
}
