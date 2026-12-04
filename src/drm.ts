// DRM: `source.drm` in the Video.js shape, as the calls the engine's `eme-core` stage takes.
import type { DrmSystemsConfig } from '@videojs/media';
import { MediaError } from '@videojs/media';
import type { Mattebox } from 'mattebox';
// The type import also declares `engine.drm`.
import type { DrmApi } from 'mattebox/stages/eme-core';

import { deepEqual } from './utils.js';

const FAIRPLAY = 'com.apple.fps';

/** What `eme-core` takes at run time. */
export interface EngineDrm {
  /** A license server per key system, for `engine.drm.setLicenseUrls`. */
  licenseUrls: Record<string, string>;
  /** The FairPlay certificate, for `engine.drm.setCertificateUrl`, or null. */
  certificateUrl: string | null;
}

/** Maps `source.drm`. Returns null when it names no license server and no certificate. */
export function toEngineDrm(drm: DrmSystemsConfig | null | undefined): EngineDrm | null {
  const licenseUrls: Record<string, string> = {};
  let certificateUrl: string | null = null;
  for (const [keySystem, system] of Object.entries(drm ?? {})) {
    if (system === undefined || system === null) continue;
    if (system.licenseUrl) licenseUrls[keySystem] = system.licenseUrl;
    // The engine holds one certificate URL, and only FairPlay fetches one.
    if (keySystem.startsWith(FAIRPLAY) && system.serverCertificateUrl) {
      certificateUrl = system.serverCertificateUrl;
    }
  }
  if (Object.keys(licenseUrls).length === 0 && certificateUrl === null) return null;
  return { licenseUrls, certificateUrl };
}

/** The license servers of the sources, on one engine. */
export interface DrmLink {
  /**
   * Hands `source.drm` to the engine before a load. Returns an error when the
   * source has `drm` and the engine has no DRM stage, else null.
   */
  apply(drm: DrmSystemsConfig | null | undefined): MediaError | null;
}

function stageMissing(): MediaError {
  return new MediaError(
    'The source has `drm`, and the engine has no `eme-core` stage. Use a `-drm` preset or add the stage.',
    MediaError.MEDIA_ERR_ENCRYPTED,
    true,
    'DRM_STAGE_MISSING',
  );
}

export function linkDrm(engine: Mattebox): DrmLink {
  // What the engine was last given: `undefined` before the first source, null for a source without `drm`.
  let applied: EngineDrm | null | undefined;

  return {
    apply(drm) {
      const next = toEngineDrm(drm);
      if (applied !== undefined && deepEqual(next, applied)) return null;
      const api: DrmApi | undefined = engine.drm;
      if (next === null) {
        // The license servers of the last source must not answer for this one.
        if (applied) api?.setLicenseUrls({});
      } else if (api === undefined) {
        return stageMissing();
      } else {
        api.setLicenseUrls(next.licenseUrls);
        if (next.certificateUrl !== null) api.setCertificateUrl(next.certificateUrl);
      }
      applied = next;
      return null;
    },
  };
}
