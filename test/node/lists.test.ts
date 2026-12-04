import { describe, expect, it } from 'vitest';

import { audioKind } from '../../src/audio-tracks.js';
import { menuLabel, trackLabel } from '../../src/labels.js';
import { keepsItsPast } from '../../src/live.js';
import { sortRenditions } from '../../src/renditions.js';

describe('sortRenditions', () => {
  it('orders the renditions from the lowest bitrate to the highest', () => {
    const sorted = sortRenditions([
      { id: 'top', bitrate: 600_000, width: 640, height: 360 },
      { id: 'low', bitrate: 150_000, width: 320, height: 180 },
      { id: 'mid', bitrate: 300_000, width: 480, height: 270 },
    ]);
    expect(sorted.map((rendition) => rendition.id)).toEqual(['low', 'mid', 'top']);
  });

  it('orders equal bitrates from the smallest picture to the largest', () => {
    const sorted = sortRenditions([
      { id: 'large', bitrate: 300_000, width: 640, height: 360 },
      { id: 'unknown', bitrate: 300_000 },
      { id: 'small', bitrate: 300_000, width: 320, height: 180 },
    ]);
    expect(sorted.map((rendition) => rendition.id)).toEqual(['unknown', 'small', 'large']);
  });

  it('returns a new array and leaves the engine list as it was', () => {
    const offered = [
      { id: 'top', bitrate: 2, width: 2, height: 2 },
      { id: 'low', bitrate: 1, width: 1, height: 1 },
    ];
    expect(sortRenditions(offered)).not.toBe(offered);
    expect(offered.map((rendition) => rendition.id)).toEqual(['top', 'low']);
  });
});

describe('trackLabel', () => {
  it('returns the name of the manifest when there is one', () => {
    expect(trackLabel({ name: 'Director commentary', lang: 'en' }, 'en')).toBe(
      'Director commentary',
    );
  });

  it('returns the name of the language in the locale of the viewer', () => {
    expect(trackLabel({ lang: 'fr' }, 'en')).toBe('French');
    expect(trackLabel({ lang: 'fr' }, 'fr')).toBe('français');
    expect(trackLabel({ lang: 'pt-BR' }, 'en')).toBe('Brazilian Portuguese');
  });

  it('returns the tag when it is not a language tag', () => {
    expect(trackLabel({ lang: 'not a tag' }, 'en')).toBe('not a tag');
  });

  it('returns an empty string for a track with no name and no language', () => {
    expect(trackLabel({})).toBe('');
  });
});

describe('menuLabel', () => {
  const labels = (tracks: Array<{ name?: string; lang?: string }>): string[] =>
    tracks.map((track) => menuLabel(track, tracks, 'en'));

  it('prefers the name, then the language', () => {
    expect(labels([{ name: 'Commentary', lang: 'en' }, { lang: 'de' }])).toEqual([
      'Commentary',
      'German',
    ]);
  });

  it('leaves the label of one track with no name and no language empty', () => {
    expect(labels([{ lang: 'en' }, {}])).toEqual(['English', '']);
  });

  it('numbers two tracks with no name and no language, and writes no word', () => {
    expect(labels([{}, { lang: 'en' }, {}])).toEqual(['1', 'English', '2']);
  });
});

describe('audioKind', () => {
  it('reports the main track and a track without a role as main', () => {
    expect(audioKind({ role: 'main' })).toBe('main');
    expect(audioKind({})).toBe('main');
  });

  it('reports another role as alternative', () => {
    expect(audioKind({ role: 'alternate' })).toBe('alternative');
  });

  it('reports an audio description as descriptions', () => {
    expect(
      audioKind({ role: 'alternate', characteristics: ['public.accessibility.describes-video'] }),
    ).toBe('descriptions');
  });

  it('reports no kind for a track without a label, so that Video.js writes its own word', () => {
    expect(audioKind({ role: 'main' }, false)).toBe('');
    expect(audioKind({ role: 'alternate' }, false)).toBe('');
  });

  it('keeps descriptions for an audio description without a label', () => {
    expect(audioKind({ characteristics: ['public.accessibility.describes-video'] }, false)).toBe(
      'descriptions',
    );
  });
});

describe('keepsItsPast', () => {
  it('is false while the window has not moved', () => {
    expect(keepsItsPast({ start: 0, end: 12 }, { start: 0, end: 12 })).toBe(false);
  });

  it('is false when the start of the window moved with its end', () => {
    expect(keepsItsPast({ start: 0, end: 12 }, { start: 2, end: 14 })).toBe(false);
  });

  it('is true when the end moved and the start stayed', () => {
    expect(keepsItsPast({ start: 0, end: 12 }, { start: 0, end: 14 })).toBe(true);
  });
});
