import { describe, expect, it } from 'vitest';

import { ceilingOf, smallestOf } from '../../src/rendition-cap.js';

const size = (width: number, height: number) => ({ width, height });

const LADDER = [
  size(320, 180),
  size(640, 360),
  size(1280, 720),
  size(1920, 1080),
  size(3840, 2160),
];

describe('ceilingOf', () => {
  it('returns null without a cap', () => {
    expect(ceilingOf(LADDER, { capRenditionToPlayerSize: false }, null)).toBeNull();
  });

  it('returns the largest rendition within maxAutoResolution', () => {
    expect(ceilingOf(LADDER, { maxAutoResolution: '720p' }, null)).toEqual(size(1280, 720));
  });

  it('counts pixels, so a wide picture of the same height is above the cap', () => {
    const ladder = [size(1280, 720), size(1920, 1080), size(2560, 1080)];
    expect(ceilingOf(ladder, { maxAutoResolution: '1080p' }, null)).toEqual(size(1920, 1080));
  });

  it('returns the smallest rendition when every rendition is above the cap', () => {
    const ladder = [size(1280, 720), size(1920, 1080)];
    expect(ceilingOf(ladder, { maxAutoResolution: '360p' }, null)).toEqual(size(1280, 720));
  });

  it('returns null when the cap is at the largest rendition', () => {
    expect(ceilingOf(LADDER, { maxAutoResolution: '2160p' }, null)).toBeNull();
  });

  it('keeps the size cap at 720p or more by default', () => {
    expect(ceilingOf(LADDER, {}, size(640, 360))).toEqual(size(1280, 720));
  });

  it('brings the size cap down to minAutoResolution', () => {
    expect(ceilingOf(LADDER, { minAutoResolution: '360p' }, size(640, 360))).toEqual(
      size(640, 360),
    );
  });

  it('takes the smallest rendition that fills the element in one direction', () => {
    // A tall box shows a wide picture at the width of the box.
    expect(ceilingOf(LADDER, { minAutoResolution: '270p' }, size(600, 900))).toEqual(
      size(640, 360),
    );
  });

  it('returns null when no rendition fills the element', () => {
    expect(ceilingOf(LADDER, {}, size(5000, 3000))).toBeNull();
  });

  it('ignores the element when capRenditionToPlayerSize is false', () => {
    expect(ceilingOf(LADDER, { capRenditionToPlayerSize: false }, size(320, 180))).toBeNull();
  });

  it('never raises maxAutoResolution to minAutoResolution', () => {
    expect(ceilingOf(LADDER, { maxAutoResolution: '360p' }, size(320, 180))).toEqual(
      size(640, 360),
    );
  });

  it('returns null when no rendition has a picture size', () => {
    expect(ceilingOf([{}, {}], { maxAutoResolution: '360p' }, size(320, 180))).toBeNull();
  });
});

describe('smallestOf', () => {
  it('returns the smallest rendition, whatever the order', () => {
    expect(smallestOf([...LADDER].reverse())).toEqual(size(320, 180));
  });

  it('returns null for one size, because a cap would exclude nothing', () => {
    expect(smallestOf([size(1280, 720)])).toBeNull();
  });

  it('returns null for a stream without video', () => {
    expect(smallestOf([])).toBeNull();
    expect(smallestOf([size(0, 0)])).toBeNull();
  });
});
