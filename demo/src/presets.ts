// The engine presets the package has an entry for, and the stages a page can add to one.
import type { Stage } from 'mattebox';
import type { Preset } from 'mattebox/presets/hls';

/** The presets, in the order of chapter 03 of the guide. */
export const PRESETS = [
  'hls',
  'hls-drm',
  'hls-ts',
  'hls-ts-drm',
  'dash',
  'dash-drm',
  'dual',
  'dual-drm',
  'dual-ts',
  'dual-ts-drm',
  'hls-ll',
  'dash-ll',
  'dual-ll',
  'full',
] as const;

export type PresetName = (typeof PRESETS)[number];

/** The demo starts with every stage so you can switch between stream formats. */
export const DEFAULT_PRESET: PresetName = 'full';

export function isPreset(name: string | null): name is PresetName {
  return (PRESETS as readonly string[]).includes(name ?? '');
}

// One literal import per preset, so the bundler makes one chunk for each and a page loads one.
const ENGINE_PRESETS: Record<PresetName, () => Promise<{ default: Preset }>> = {
  hls: () => import('mattebox/presets/hls'),
  'hls-drm': () => import('mattebox/presets/hls-drm'),
  'hls-ts': () => import('mattebox/presets/hls-ts'),
  'hls-ts-drm': () => import('mattebox/presets/hls-ts-drm'),
  dash: () => import('mattebox/presets/dash'),
  'dash-drm': () => import('mattebox/presets/dash-drm'),
  dual: () => import('mattebox/presets/dual'),
  'dual-drm': () => import('mattebox/presets/dual-drm'),
  'dual-ts': () => import('mattebox/presets/dual-ts'),
  'dual-ts-drm': () => import('mattebox/presets/dual-ts-drm'),
  'hls-ll': () => import('mattebox/presets/hls-ll'),
  'dash-ll': () => import('mattebox/presets/dash-ll'),
  'dual-ll': () => import('mattebox/presets/dual-ll'),
  full: () => import('mattebox/presets/full'),
};

/** Stages you can add to a preset on this page: two text formats only `full` has. */
const EXTRA_STAGES = {
  'text-ttml': () => import('mattebox/stages/text-ttml'),
  'text-cea708': () => import('mattebox/stages/text-cea708'),
} satisfies Record<string, () => Promise<{ default: () => Stage }>>;

export type ExtraStage = keyof typeof EXTRA_STAGES;

export const EXTRA_STAGE_NAMES = Object.keys(EXTRA_STAGES) as ExtraStage[];

export function isExtraStage(name: string): name is ExtraStage {
  return name in EXTRA_STAGES;
}

/** The engine of a page: a preset, and the stages the page adds to it. */
export interface Composition {
  readonly preset: PresetName;
  /** The stage names of the preset alone. */
  readonly presetStages: readonly string[];
  /** The stages the page adds. A stage the preset has is not listed. */
  readonly added: readonly ExtraStage[];
  /** Every stage name of the engine. */
  readonly names: readonly string[];
  /** New stage instances for one engine, as the factories of the package take them. */
  stages(): Stage[];
}

/** Loads the preset and the wanted extra stages, and nothing else of the engine. */
export async function compose(
  name: PresetName,
  wanted: readonly ExtraStage[],
): Promise<Composition> {
  const preset = (await ENGINE_PRESETS[name]()).default;
  const presetStages = preset.stages().map((stage) => stage.name);
  const added = wanted.filter((extra) => !presetStages.includes(extra));
  const factories = await Promise.all(
    added.map(async (extra) => (await EXTRA_STAGES[extra]()).default),
  );
  const stages = (): Stage[] => preset.stages({ stages: factories.map((create) => create()) });
  return { preset: name, presetStages, added, names: stages().map((stage) => stage.name), stages };
}

/** Suggest the smallest preset for the listed format, segments and encryption. */
export function suggestedPreset(dash: boolean, needs: readonly string[]): PresetName {
  if (needs.some((stage) => stage !== 'ts-transmux' && stage !== 'eme-core')) return 'full';
  const drm = needs.includes('eme-core');
  if (dash) return drm ? 'dash-drm' : 'dash';
  if (needs.includes('ts-transmux')) return drm ? 'hls-ts-drm' : 'hls-ts';
  return drm ? 'hls-drm' : 'hls';
}
