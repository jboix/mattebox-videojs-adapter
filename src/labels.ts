// Labels: what a menu shows for a track the manifest did not name.
import type { Track } from 'mattebox';

/** The two fields of an engine track a label comes from. */
type Labelled = Pick<Track, 'name' | 'lang'>;

function languageName(tag: string, locales: Intl.LocalesArgument): string | undefined {
  try {
    return new Intl.DisplayNames(locales, { type: 'language' }).of(tag);
  } catch {
    // Not a language tag the browser knows. The caller shows the tag itself.
    return undefined;
  }
}

/**
 * The label of a track: its name, or the name of its language in the
 * viewer's locale, or the language tag. DASH manifests often name no track.
 * Returns an empty string for a track with no name and no language.
 */
export function trackLabel(track: Labelled, locales?: Intl.LocalesArgument): string {
  if (track.name) return track.name;
  if (!track.lang) return '';
  return languageName(track.lang, locales) ?? track.lang;
}

/**
 * The label of `track` in a menu that lists `tracks`. One track with no name
 * and no language has an empty label, and the menu of Video.js then writes its
 * own word for it, in the language of the player. Two such tracks would read
 * the same, so each gets its number among them. A number needs no translation.
 */
export function menuLabel<T extends Labelled>(
  track: T,
  tracks: readonly T[],
  locales?: Intl.LocalesArgument,
): string {
  const label = trackLabel(track, locales);
  if (label !== '') return label;
  const unnamed = tracks.filter((each) => !each.name && !each.lang);
  return unnamed.length < 2 ? '' : String(unnamed.indexOf(track) + 1);
}
