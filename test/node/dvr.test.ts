import { expect, it } from 'vitest';
import { liveWindow } from '../../examples/dvr.js';

it('excludes earlier ranges and gaps from the sliding window', () => {
  const seekable = {
    length: 2,
    start: (i: number) => (i ? 120 : 20),
    end: (i: number) => (i ? 420 : 100),
  };
  const media = { streamType: 'live' as const, liveEdgeStart: 414, seekable };
  expect(liveWindow(media)).toEqual({ start: 120, edge: 414 });
  expect(liveWindow({ ...media, liveEdgeStart: 110 })).toBeNull();
  expect(liveWindow({ ...media, liveEdgeStart: 90 })).toEqual({ start: 20, edge: 90 });
});
