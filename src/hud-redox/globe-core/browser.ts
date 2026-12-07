//@ts-nocheck
// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Browser barrel — living TS only. esbuild emits IIFE artifact (not jelly).
 */
import { attachBrowserApi } from './index.js';
import { attach as attachBoot } from './boot-browser.js';
import { attach as attachPins } from './pins.js';
import { attach as attachProbes } from './probes.js';
import { attach as attachPaintGlass } from './paint-glass.js';
import { attach as attachPaintLife } from './paint-life.js';
import { attach as attachPaintReach } from './paint-reach.js';
import { attach as attachTick } from './tick.js';
import { attach as attachPointer } from './pointer.js';
import { attach as attachMembrane } from './membrane-io.js';

export function bootGaiaGlobeRedox(global: typeof globalThis = window as any): void {
  const g = global as any;
  attachBrowserApi();
  // peels register on GaiaGlobeRedox via their attach()
  attachBoot(g);
  attachPins(g);
  attachProbes(g);
  attachPaintGlass(g);
  attachPaintLife(g);
  attachPaintReach(g);
  attachTick(g);
  attachPointer(g);
  attachMembrane(g);
  g.__GAIA_GLOBE_TS_BOOT__ = {
    version: 'wave19.no-js-jelly',
    at: Date.now(),
  };
}

if (typeof window !== 'undefined') {
  bootGaiaGlobeRedox(window);
}
