import { describe, expect, it } from 'vitest';

import { chapterCues, thumbnailCues } from '../../src/cue-tracks.js';

describe('chapterCues', () => {
  it('makes one cue per chapter, with the title as its text', () => {
    const chapters = [
      { id: '1', start: 0, end: 16, title: 'Opening' },
      { id: '2', start: 16, end: 48, title: '' },
    ];
    expect(chapterCues(chapters)).toEqual([
      { start: 0, end: 16, text: 'Opening' },
      { start: 16, end: 48, text: '' },
    ]);
  });
});

describe('thumbnailCues', () => {
  it('names the sheet and the rectangle of each tile', () => {
    const tile = { url: 'https://example.com/sheet.jpg', start: 4, end: 8, width: 160, height: 90 };
    expect(thumbnailCues([{ ...tile, x: 160, y: 90 }])).toEqual([
      { start: 4, end: 8, text: 'https://example.com/sheet.jpg#xywh=160,90,160,90' },
    ]);
  });

  it('rounds a tile position that is not a whole pixel', () => {
    // A sheet of 2048 pixels in 10 columns has tiles 204.8 pixels wide.
    const tile = { url: 'sheet.jpg', start: 0, end: 2, y: 0, width: 204.8, height: 115.2 };
    expect(thumbnailCues([{ ...tile, x: 409.6 }])[0]?.text).toBe('sheet.jpg#xywh=410,0,205,115');
  });
});
