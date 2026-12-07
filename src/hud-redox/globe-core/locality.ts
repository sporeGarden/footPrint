// SPDX-License-Identifier: AGPL-3.0-or-later
/** Wave 18 peel — locality fingerprint + tab membrane channels (≤1000). */

import type { LocalityFingerprint, LocalityTier, SiblingTab } from './types.js';

export function senseLocality(
  seed: number,
  isLocal: boolean,
  fromUrl: boolean,
): LocalityFingerprint {
  const tabId = crypto.getRandomValues(new Uint32Array(1))[0]!;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string; downlink?: number; rtt?: number };
  };
  const locality: LocalityFingerprint = {
    tabId,
    seed,
    born: Date.now(),
    loadMs: Math.round(performance.now()),
    screenX: typeof window.screenX !== 'undefined' ? window.screenX : 0,
    screenY: typeof window.screenY !== 'undefined' ? window.screenY : 0,
    screenW: screen.width,
    screenH: screen.height,
    screenAvailW: screen.availWidth,
    screenAvailH: screen.availHeight,
    windowW: window.innerWidth,
    windowH: window.innerHeight,
    outerW: window.outerWidth,
    outerH: window.outerHeight,
    cores: navigator.hardwareConcurrency || 1,
    deviceMemory: nav.deviceMemory || 0,
    maxTouch: navigator.maxTouchPoints || 0,
    connection: nav.connection?.effectiveType || 'unknown',
    downlink: nav.connection?.downlink || 0,
    rtt: nav.connection?.rtt || 0,
    dpr: window.devicePixelRatio || 1,
    colorDepth: screen.colorDepth,
    tzOffset: new Date().getTimezoneOffset(),
    isLocal,
  };

  locality.multiScreen =
    screen.availWidth > screen.width || window.screenX < 0 || window.screenX > screen.width;
  locality.monitorGuess = Math.floor(Math.abs(window.screenX) / screen.width);
  locality.seedHex = (seed >>> 0).toString(16).padStart(8, '0');
  locality.seedGeneration = fromUrl ? 'shared' : 'fresh';
  return locality;
}

export function computeLocalityDepth(locality: LocalityFingerprint): {
  depth: number;
  tier: LocalityTier;
  isLocal: boolean;
} {
  const host = location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1';

  if (isLocal) {
    return { depth: 0.0, tier: 'hyper-local', isLocal: true };
  }
  if (host.includes('.local') || host.startsWith('192.168.') || host.startsWith('10.')) {
    return { depth: 0.35, tier: 'local', isLocal: false };
  }

  const rttDepth = locality.rtt > 0 ? Math.min(1, locality.rtt / 200) : 0.8;
  const tzDepth = Math.min(1, Math.abs(locality.tzOffset + 300) / 720);
  const depth = 0.5 + rttDepth * 0.25 + tzDepth * 0.25;
  const tier: LocalityTier = depth < 0.6 ? 'meta-local' : 'remote';
  return { depth, tier, isLocal: false };
}

export function bootLocalityChannels(opts: {
  seed: number;
  locality: LocalityFingerprint;
  isLocalHost: boolean;
}): Record<number, SiblingTab> {
  const { seed, locality, isLocalHost } = opts;
  const siblingTabs: Record<number, SiblingTab> = {};
  const tabId = locality.tabId;

  try {
    const gaiaChannel = new BroadcastChannel('gaia-membrane');

    const announceLocality = () => {
      locality.screenX = window.screenX;
      locality.screenY = window.screenY;
      locality.windowW = window.innerWidth;
      locality.windowH = window.innerHeight;
      gaiaChannel.postMessage({
        type: 'locality',
        from: tabId,
        seed,
        locality,
        ts: Date.now(),
      });
    };

    gaiaChannel.onmessage = (e: MessageEvent) => {
      const msg = e.data as {
        type?: string;
        from?: number;
        seed?: number;
        locality?: LocalityFingerprint;
        ts?: number;
        rotX?: number;
        rotY?: number;
        face?: string;
      };
      if (!msg || msg.from === tabId) return;

      if (msg.type === 'locality' && msg.locality && msg.seed != null && msg.ts != null) {
        const other = msg.locality;
        const screenDist = Math.sqrt(
          Math.pow(
            locality.screenX + locality.windowW / 2 - (other.screenX + other.windowW / 2),
            2,
          ) +
            Math.pow(
              locality.screenY + locality.windowH / 2 - (other.screenY + other.windowH / 2),
              2,
            ),
        );
        const latencyDist = Math.abs(locality.loadMs - other.loadMs);
        const seedDist = Math.abs(seed - msg.seed) / 4294967296;
        const dist = screenDist + latencyDist * 0.1 + seedDist * 1000;
        siblingTabs[msg.from!] = {
          locality: other,
          seed: msg.seed,
          lastSeen: msg.ts,
          distance: dist,
          screenDist,
          latencyDist,
          seedDist,
          monitorGuess: other.monitorGuess,
        };
      }

      if (msg.type === 'rotation' && isLocalHost) {
        (window as Window & { _syncRotX?: number; _syncRotY?: number; _syncFace?: string })._syncRotX =
          msg.rotX;
        (window as Window & { _syncRotX?: number; _syncRotY?: number; _syncFace?: string })._syncRotY =
          msg.rotY;
        (window as Window & { _syncRotX?: number; _syncRotY?: number; _syncFace?: string })._syncFace =
          msg.face;
      }
    };

    announceLocality();
    setInterval(announceLocality, 5000);
    window.addEventListener('beforeunload', () => {
      gaiaChannel.postMessage({ type: 'departure', from: tabId, ts: Date.now() });
    });
  } catch {
    /* BroadcastChannel unsupported */
  }

  try {
    const gutBrainChannel = new BroadcastChannel('gaia-gut-brain');
    gutBrainChannel.onmessage = (e: MessageEvent) => {
      const sig = e.data as { type?: string; payload?: unknown };
      if (!sig) return;
      const w = window as Window & {
        GAIA_INTERLAYER?: { push: (a: string, b: string, c: unknown) => void };
        thymus?: { gutBrainSignals?: number; lastHumanMessage?: number };
      };
      if (sig.type === 'human-msg' && w.GAIA_INTERLAYER) {
        w.GAIA_INTERLAYER.push('gut-brain-Na', 'Na', sig.payload);
      }
      if (w.thymus) {
        w.thymus.gutBrainSignals = (w.thymus.gutBrainSignals || 0) + 1;
        if (sig.type === 'human-msg') w.thymus.lastHumanMessage = Date.now();
      }
    };
  } catch {
    /* ignore */
  }

  requestAnimationFrame(() => {
    const t0 = performance.now();
    requestAnimationFrame(() => {
      window.GAIA_HARDWARE_LATENCY = performance.now() - t0;
    });
  });

  try {
    localStorage.setItem('gaia-locality-' + tabId, JSON.stringify(locality));
    for (const k of Object.keys(localStorage)) {
      if (k.indexOf('gaia-locality-') === 0 && k !== 'gaia-locality-' + tabId) {
        try {
          const old = JSON.parse(localStorage.getItem(k) || 'null') as { born?: number } | null;
          if (old && Date.now() - (old.born || 0) > 300000) localStorage.removeItem(k);
        } catch {
          localStorage.removeItem(k);
        }
      }
    }
  } catch {
    /* ignore */
  }

  return siblingTabs;
}
