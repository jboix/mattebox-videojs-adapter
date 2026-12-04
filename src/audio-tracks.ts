// Audio tracks: the engine's tracks as `audioTracks`, both ways.
import type { MediaAudioTrackCapability } from '@videojs/media';
import { isAudioDescription, type Mattebox, type Track } from 'mattebox';

import type { Bridge } from './bridge.js';
import { menuLabel } from './labels.js';
import { deepEqual, listen } from './utils.js';

/**
 * The `kind` of an audio track, in the names of HTML's `AudioTrack.kind`.
 *
 * For a track without a label and a language, the menu of Video.js writes the
 * kind. It writes its own word for an audio track only when the kind is empty
 * too. So a track that is not `labelled` has no kind, unless it is an audio
 * description.
 */
export function audioKind(track: Pick<Track, 'role' | 'characteristics'>, labelled = true): string {
  if (isAudioDescription(track as Track)) return 'descriptions';
  if (!labelled) return '';
  return track.role === undefined || track.role === 'main' ? 'main' : 'alternative';
}

export function bridgeAudioTracks(host: MediaAudioTrackCapability, engine: Mattebox): Bridge {
  /** The ids of the tracks in the list. */
  let listed: string[] = [];

  function clear(): void {
    for (const track of [...host.audioTracks]) host.removeAudioTrack(track);
  }

  function sync(): void {
    const offer = engine.tracks.available.filter(
      (track) => track.contentType === 'audio' && engine.tracks.selectable(track.id),
    );
    const ids = offer.map((track) => track.id);
    if (!deepEqual(ids, listed)) {
      listed = ids;
      clear();
      for (const track of offer) {
        const label = menuLabel(track, offer);
        host.addAudioTrack(audioKind(track, label !== ''), label, track.lang ?? '').id = track.id;
      }
    }
    const active = engine.tracks.active('audio')?.id;
    for (const track of host.audioTracks) track.enabled = track.id === active;
  }

  // `enabled` is not exclusive: the newly enabled track wins over the playing one.
  function pick(): void {
    const active = engine.tracks.active('audio')?.id;
    const enabled = [...host.audioTracks].filter((track) => track.enabled);
    const picked = enabled.find((track) => track.id !== active) ?? enabled[0];
    if (picked?.id !== undefined && picked.id !== active) engine.tracks.select(picked.id);
    // The engine's answer decides the flags, also when it refused the pick.
    sync();
  }

  const offs = [
    engine.on('tracks:changed', sync),
    engine.on('tracks:selected', sync),
    listen(host.audioTracks, ['change'], pick),
  ];
  sync();

  return {
    sync,
    dispose() {
      for (const off of offs) off();
      clear();
    },
  };
}
