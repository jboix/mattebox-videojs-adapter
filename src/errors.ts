// Errors: a fatal engine error as a Video.js `MediaError`.
import { MediaError } from '@videojs/media';
import type { Mattebox, MatteboxError } from 'mattebox';

function codeOf(error: MatteboxError): number {
  switch (error.category) {
    case 'network':
      return MediaError.MEDIA_ERR_NETWORK;
    case 'manifest':
      // A live playlist that stops answering is a network failure, not a bad source.
      return error.code === 'MANIFEST_REFRESH_FAILED'
        ? MediaError.MEDIA_ERR_NETWORK
        : MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;
    case 'media':
      return error.code === 'MEDIA_CODEC_UNSUPPORTED'
        ? MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
        : MediaError.MEDIA_ERR_DECODE;
    case 'drm':
      return MediaError.MEDIA_ERR_ENCRYPTED;
    default:
      return MediaError.MEDIA_ERR_CUSTOM;
  }
}

/**
 * Maps an engine error to a `MediaError`. The engine's code is in `context`
 * and the whole engine error is in `data`.
 */
export function toMediaError(error: MatteboxError): MediaError {
  const code = codeOf(error);
  // A standard code keeps its default message, which the error dialog can translate.
  const message =
    code === MediaError.MEDIA_ERR_CUSTOM ? `${error.category}: ${error.code}` : undefined;
  const mapped = new MediaError(message, code, true, error.code);
  mapped.data = error;
  return mapped;
}

/** Maps a value thrown by the engine, such as an `attach` on an element another engine holds. */
export function fromThrown(thrown: unknown): MediaError {
  const error = (thrown ?? {}) as { message?: unknown; code?: unknown };
  const message = typeof error.message === 'string' ? error.message : String(thrown);
  const context = typeof error.code === 'string' ? error.code : undefined;
  const mapped = new MediaError(message, MediaError.MEDIA_ERR_CUSTOM, true, context);
  mapped.data = thrown;
  return mapped;
}

/** Reports each fatal engine error. Returns the function that stops it. */
export function bridgeErrors(engine: Mattebox, report: (error: MediaError) => void): () => void {
  return engine.on('error', (payload) => {
    const error = payload as MatteboxError | undefined;
    if (error?.fatal === true) report(toMediaError(error));
  });
}
