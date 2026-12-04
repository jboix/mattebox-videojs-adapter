import { MediaError } from '@videojs/media';
import type { Mattebox, MatteboxError } from 'mattebox';
import { describe, expect, it } from 'vitest';

import { bridgeErrors, fromThrown, toMediaError } from '../../src/errors.js';

function engineError(category: string, code: string, fatal = true): MatteboxError {
  return { category, code, fatal, recoverable: !fatal } as MatteboxError;
}

describe('toMediaError', () => {
  it.each([
    ['network', 'NETWORK_HTTP_STATUS', MediaError.MEDIA_ERR_NETWORK],
    ['manifest', 'MANIFEST_PARSE_FAILED', MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED],
    ['manifest', 'MANIFEST_REFRESH_FAILED', MediaError.MEDIA_ERR_NETWORK],
    ['media', 'MEDIA_APPEND_FAILED', MediaError.MEDIA_ERR_DECODE],
    ['media', 'MEDIA_CODEC_UNSUPPORTED', MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED],
    ['drm', 'DRM_LICENSE_FAILED', MediaError.MEDIA_ERR_ENCRYPTED],
    ['config', 'CONFIG_INVALID', MediaError.MEDIA_ERR_CUSTOM],
    ['internal', 'INTERNAL', MediaError.MEDIA_ERR_CUSTOM],
  ])('maps a %s error with code %s to MediaError code %i', (category, code, expected) => {
    expect(toMediaError(engineError(category, code)).code).toBe(expected);
  });

  it('keeps the engine code in context and the engine error in data', () => {
    const source = engineError('network', 'NETWORK_HTTP_STATUS');
    const mapped = toMediaError(source);
    expect(mapped).toBeInstanceOf(MediaError);
    expect(mapped.context).toBe('NETWORK_HTTP_STATUS');
    expect(mapped.data).toBe(source);
    expect(mapped.fatal).toBe(true);
  });

  it('keeps the default message of a standard code', () => {
    const standard = new MediaError(undefined, MediaError.MEDIA_ERR_NETWORK);
    expect(toMediaError(engineError('network', 'NETWORK_TIMEOUT')).message).toBe(standard.message);
  });

  it('names the category and the code in the message of a custom error', () => {
    expect(toMediaError(engineError('config', 'CONFIG_INVALID')).message).toBe(
      'config: CONFIG_INVALID',
    );
  });
});

describe('fromThrown', () => {
  it('maps a thrown error to a custom MediaError with its message and code', () => {
    const thrown = Object.assign(new Error('The element is taken.'), { code: 'ATTACH_CONFLICT' });
    const mapped = fromThrown(thrown);
    expect(mapped.code).toBe(MediaError.MEDIA_ERR_CUSTOM);
    expect(mapped.message).toBe('The element is taken.');
    expect(mapped.context).toBe('ATTACH_CONFLICT');
    expect(mapped.data).toBe(thrown);
  });

  it('maps a thrown value that is not an error', () => {
    expect(fromThrown('stopped').message).toBe('stopped');
    expect(fromThrown(undefined).code).toBe(MediaError.MEDIA_ERR_CUSTOM);
  });
});

describe('bridgeErrors', () => {
  function fakeEngine() {
    const listeners = new Set<(payload: unknown) => void>();
    const engine = {
      on(_type: string, listener: (payload: unknown) => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    } as unknown as Mattebox;
    const emit = (payload: unknown): void => {
      for (const listener of listeners) listener(payload);
    };
    return { engine, emit };
  }

  it('reports a fatal error and leaves out one the engine recovers from', () => {
    const { engine, emit } = fakeEngine();
    const reported: MediaError[] = [];
    bridgeErrors(engine, (error) => reported.push(error));
    emit(engineError('network', 'NETWORK_HTTP_STATUS', false));
    expect(reported).toEqual([]);
    emit(engineError('network', 'NETWORK_HTTP_STATUS', true));
    expect(reported.map((error) => error.code)).toEqual([MediaError.MEDIA_ERR_NETWORK]);
  });

  it('stops reporting after the returned function runs', () => {
    const { engine, emit } = fakeEngine();
    const reported: MediaError[] = [];
    const stop = bridgeErrors(engine, (error) => reported.push(error));
    stop();
    emit(engineError('network', 'NETWORK_HTTP_STATUS', true));
    expect(reported).toEqual([]);
  });
});
