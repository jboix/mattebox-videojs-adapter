import { describe, expect, it } from 'vitest';

import { deepEqual, defined, listen } from '../../src/utils.js';

describe('deepEqual', () => {
  it('compares objects member by member, at any depth', () => {
    expect(deepEqual({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 })).toBe(true);
    expect(deepEqual({ a: 1, b: { c: [1, 2] } }, { a: 1, b: { c: [1, 3] } })).toBe(false);
    expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });

  it('takes a missing key for one that holds undefined', () => {
    expect(deepEqual({ a: 1 }, { a: 1, b: undefined })).toBe(true);
  });

  it('tells an array from an object with the same members', () => {
    expect(deepEqual(['a'], { 0: 'a' })).toBe(false);
    expect(deepEqual([], {})).toBe(false);
  });

  it('tells null from an empty object', () => {
    expect(deepEqual(null, {})).toBe(false);
    expect(deepEqual(null, null)).toBe(true);
  });

  it('takes a function as equal to itself only', () => {
    const hook = (): void => {};
    expect(deepEqual({ hook }, { hook })).toBe(true);
    expect(deepEqual({ hook }, { hook: (): void => {} })).toBe(false);
  });
});

describe('defined', () => {
  it('leaves out the keys that hold undefined, and keeps null, 0 and an empty string', () => {
    expect(defined({ a: 1, b: undefined, c: null, d: 0, e: '' })).toEqual({
      a: 1,
      c: null,
      d: 0,
      e: '',
    });
    expect(Object.keys(defined({ a: undefined }))).toEqual([]);
  });
});

describe('listen', () => {
  it('calls the listener for each type, until the returned function runs', () => {
    const target = new EventTarget();
    const seen: string[] = [];
    const off = listen(target, ['play', 'pause'], (event) => seen.push(event.type));
    target.dispatchEvent(new Event('play'));
    target.dispatchEvent(new Event('pause'));
    target.dispatchEvent(new Event('ended'));
    off();
    target.dispatchEvent(new Event('play'));
    expect(seen).toEqual(['play', 'pause']);
  });
});
