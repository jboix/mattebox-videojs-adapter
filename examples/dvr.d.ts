import type { MatteboxAdapter } from '@mattebox/videojs';
export function liveWindow(
  media: Pick<MatteboxAdapter, 'streamType' | 'seekable' | 'liveEdgeStart'>,
): { start: number; edge: number } | null;
export function mountDvr(media: MatteboxAdapter, host: HTMLElement): () => void;
