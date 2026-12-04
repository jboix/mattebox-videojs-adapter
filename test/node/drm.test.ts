import { MediaError } from '@videojs/media';
import type { Mattebox } from 'mattebox';
import { describe, expect, it } from 'vitest';

import { linkDrm, toEngineDrm } from '../../src/drm.js';

describe('toEngineDrm', () => {
  it('returns null when the source names no license server and no certificate', () => {
    expect(toEngineDrm(undefined)).toBeNull();
    expect(toEngineDrm(null)).toBeNull();
    expect(toEngineDrm({})).toBeNull();
    expect(toEngineDrm({ 'com.widevine.alpha': { licenseUrl: '' } })).toBeNull();
  });

  it('maps one license server per key system', () => {
    expect(
      toEngineDrm({
        'com.widevine.alpha': { licenseUrl: 'https://license.example/widevine' },
        'com.microsoft.playready': { licenseUrl: 'https://license.example/playready' },
        'org.w3.clearkey': { licenseUrl: 'https://license.example/clearkey' },
      }),
    ).toEqual({
      licenseUrls: {
        'com.widevine.alpha': 'https://license.example/widevine',
        'com.microsoft.playready': 'https://license.example/playready',
        'org.w3.clearkey': 'https://license.example/clearkey',
      },
      certificateUrl: null,
    });
  });

  it('maps the FairPlay certificate, and no certificate of another key system', () => {
    expect(
      toEngineDrm({
        'com.apple.fps': {
          licenseUrl: 'https://license.example/fairplay',
          serverCertificateUrl: 'https://license.example/fairplay.cer',
        },
        'com.widevine.alpha': {
          licenseUrl: 'https://license.example/widevine',
          serverCertificateUrl: 'https://license.example/widevine.cer',
        },
      }),
    ).toEqual({
      licenseUrls: {
        'com.apple.fps': 'https://license.example/fairplay',
        'com.widevine.alpha': 'https://license.example/widevine',
      },
      certificateUrl: 'https://license.example/fairplay.cer',
    });
  });
});

describe('linkDrm', () => {
  const WIDEVINE = { 'com.widevine.alpha': { licenseUrl: '/license' } };

  function fakeEngine(withStage = true) {
    const calls: Array<[string, unknown]> = [];
    const drm = {
      setLicenseUrls: (urls: unknown) => calls.push(['setLicenseUrls', urls]),
      setCertificateUrl: (url: unknown) => calls.push(['setCertificateUrl', url]),
    };
    return { engine: (withStage ? { drm } : {}) as unknown as Mattebox, calls };
  }

  it('gives the engine the license servers and the certificate', () => {
    const { engine, calls } = fakeEngine();
    const refused = linkDrm(engine).apply({
      'com.apple.fps': { licenseUrl: '/license', serverCertificateUrl: '/certificate' },
    });
    expect(refused).toBeNull();
    expect(calls).toEqual([
      ['setLicenseUrls', { 'com.apple.fps': '/license' }],
      ['setCertificateUrl', '/certificate'],
    ]);
  });

  it('sets no certificate when the source names none', () => {
    const { engine, calls } = fakeEngine();
    linkDrm(engine).apply(WIDEVINE);
    expect(calls).toEqual([['setLicenseUrls', { 'com.widevine.alpha': '/license' }]]);
  });

  it('gives the engine the same license servers once', () => {
    const { engine, calls } = fakeEngine();
    const link = linkDrm(engine);
    link.apply(WIDEVINE);
    link.apply({ 'com.widevine.alpha': { licenseUrl: '/license' } });
    expect(calls).toHaveLength(1);
    link.apply({ 'com.widevine.alpha': { licenseUrl: '/other' } });
    expect(calls).toHaveLength(2);
  });

  it('clears the license servers of the last source when the next one has none', () => {
    const { engine, calls } = fakeEngine();
    const link = linkDrm(engine);
    link.apply(WIDEVINE);
    expect(link.apply(undefined)).toBeNull();
    expect(calls.at(-1)).toEqual(['setLicenseUrls', {}]);
  });

  it('leaves the license servers of the stage options alone when no source set any', () => {
    const { engine, calls } = fakeEngine();
    const link = linkDrm(engine);
    expect(link.apply(undefined)).toBeNull();
    expect(link.apply({})).toBeNull();
    expect(calls).toEqual([]);
  });

  it('returns an encrypted-media error when the engine has no DRM stage', () => {
    const { engine } = fakeEngine(false);
    const error = linkDrm(engine).apply(WIDEVINE);
    expect(error).toBeInstanceOf(MediaError);
    expect(error?.code).toBe(MediaError.MEDIA_ERR_ENCRYPTED);
    expect(error?.context).toBe('DRM_STAGE_MISSING');
  });

  it('returns the error again for the same source, which the engine never took', () => {
    const { engine } = fakeEngine(false);
    const link = linkDrm(engine);
    expect(link.apply(WIDEVINE)).toBeInstanceOf(MediaError);
    expect(link.apply(WIDEVINE)).toBeInstanceOf(MediaError);
  });

  it('accepts a source without drm on an engine without a DRM stage', () => {
    const { engine } = fakeEngine(false);
    const link = linkDrm(engine);
    expect(link.apply(undefined)).toBeNull();
    expect(link.apply({})).toBeNull();
  });
});
