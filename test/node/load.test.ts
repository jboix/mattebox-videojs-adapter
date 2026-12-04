import { describe, expect, it } from 'vitest';

import { firstPlayable, toLoadRequest } from '../../src/load.js';

const HLS = 'application/vnd.apple.mpegurl';
const DASH = 'application/dash+xml';

describe('firstPlayable', () => {
  const onlyHls = (type: string): boolean => type === HLS;

  it('returns the first child with a type the engine accepts', () => {
    const children = [
      { src: 'a.mpd', type: DASH },
      { src: 'a.m3u8', type: HLS },
    ];
    expect(firstPlayable(children, onlyHls)).toBe(children[1]);
  });

  it('accepts a child without a type', () => {
    const children = [{ src: 'a.mpd', type: DASH }, { src: 'stream' }];
    expect(firstPlayable(children, onlyHls)).toBe(children[1]);
  });

  it('passes over a child without a URL', () => {
    expect(firstPlayable([{ type: HLS }, { src: '', type: HLS }], onlyHls)).toBeNull();
  });

  it('returns null for no children', () => {
    expect(firstPlayable([], onlyHls)).toBeNull();
  });
});

describe('toLoadRequest', () => {
  it('returns null when the source and the child have no URL', () => {
    expect(toLoadRequest(null, null)).toBeNull();
    expect(toLoadRequest({ type: HLS, start: 4 }, { type: HLS })).toBeNull();
  });

  it('takes the URL, the type and the start of the source', () => {
    expect(toLoadRequest({ src: 'a.m3u8', type: HLS, start: 4 }, null)).toEqual({
      src: 'a.m3u8',
      type: HLS,
      start: 4,
    });
  });

  it('takes the URL of the source over the child, with the type of the source', () => {
    const request = toLoadRequest({ src: 'a.m3u8' }, { src: 'b.mpd', type: DASH });
    expect(request).toEqual({ src: 'a.m3u8', type: undefined, start: undefined });
  });

  it('takes the URL and the type of the child while the source has no URL', () => {
    const request = toLoadRequest({ type: HLS, start: 4 }, { src: 'b.mpd', type: DASH });
    expect(request).toEqual({ src: 'b.mpd', type: DASH, start: 4 });
  });

  it('gives no type for an empty one', () => {
    expect(toLoadRequest({ src: 'a.m3u8', type: '' }, null)?.type).toBeUndefined();
  });
});
