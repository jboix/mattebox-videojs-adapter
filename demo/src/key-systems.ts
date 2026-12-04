// The key systems this browser grants, at the highest robustness each one
// grants. The page shows them, and the SRG SSR search sends them, so it gets
// the resource this browser can decrypt.

/** A key system the browser granted, and the level it granted. */
export interface KeySystemGrant {
  /** The key system, such as `com.widevine.alpha`. */
  readonly keySystem: string;
  /** The name the page shows, such as `Widevine`. */
  readonly name: string;
  /** The level, such as `L1`, `L3` or `SL3000`. Empty for a key system without levels. */
  readonly level: string;
}

interface Probe {
  readonly name: string;
  readonly keySystem: string;
  readonly initDataType: string;
  readonly levels: ReadonlyArray<readonly [robustness: string, label: string]>;
}

/** The key systems and robustness levels to probe, the highest level first. */
const PROBES: readonly Probe[] = [
  {
    name: 'Widevine',
    keySystem: 'com.widevine.alpha',
    initDataType: 'cenc',
    levels: [
      ['HW_SECURE_ALL', 'L1'],
      ['SW_SECURE_CRYPTO', 'L3'],
    ],
  },
  {
    name: 'PlayReady',
    keySystem: 'com.microsoft.playready',
    initDataType: 'cenc',
    levels: [
      ['3000', 'SL3000'],
      ['2000', 'SL2000'],
    ],
  },
  {
    name: 'FairPlay',
    keySystem: 'com.apple.fps',
    initDataType: 'cenc',
    levels: [['', '']],
  },
  {
    name: 'ClearKey',
    keySystem: 'org.w3.clearkey',
    initDataType: 'keyids',
    levels: [['', '']],
  },
];

// One configuration per codec. A browser without H.264 still grants its key systems for VP9.
const CONTENT_TYPES = ['video/mp4; codecs="avc1.42E01E"', 'video/mp4; codecs="vp09.00.10.08"'];

/** The first level the browser grants for the probe's key system, or null. */
async function levelOf(probe: Probe): Promise<string | null> {
  for (const [robustness, label] of probe.levels) {
    try {
      const access = await navigator.requestMediaKeySystemAccess(
        probe.keySystem,
        CONTENT_TYPES.map((contentType) => ({
          initDataTypes: [probe.initDataType],
          videoCapabilities: [{ contentType, robustness }],
        })),
      );
      // Some browsers grant the access and refuse the keys, so the probe creates them.
      await access.createMediaKeys();
      return label;
    } catch {
      // The next level, lower.
    }
  }
  return null;
}

// Firefox leaves the request pending for a key system it lists and has no module for.
// A request without an answer after this time counts as refused.
const PROBE_TIMEOUT_MS = 4000;

function unanswered(): Promise<null> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(null), PROBE_TIMEOUT_MS);
  });
}

let probed: Promise<readonly KeySystemGrant[]> | null = null;

/** The key systems of this browser. Probed once per page: the answer does not change. */
export function keySystems(): Promise<readonly KeySystemGrant[]> {
  if (probed !== null) return probed;
  if (typeof navigator.requestMediaKeySystemAccess !== 'function') {
    probed = Promise.resolve([]);
    return probed;
  }
  probed = Promise.all(
    PROBES.map(async (probe) => {
      const level = await Promise.race([levelOf(probe), unanswered()]);
      return level === null ? null : { keySystem: probe.keySystem, name: probe.name, level };
    }),
  ).then((found) => found.filter((grant) => grant !== null));
  return probed;
}
