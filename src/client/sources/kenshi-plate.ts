// SPDX-License-Identifier: AGPL-3.0-or-later
/** Kenshi plate bounty — labels only. No lat/lon on Earth. House stays off. */
import { dataSourceId, hexColorUnchecked } from '../../types/brands.js';
import { registerSource } from '../datasources.js';

declare global {
  interface Window {
    KenshiPlate?: { remaining: number; choice: string; majors: string[] };
  }
}

export function registerKenshiPlateSource(): void {
  registerSource({
    id: dataSourceId('kenshi-plate'),
    name: 'Kenshi plate (HUD bounty)',
    category: 'Game',
    color: hexColorUnchecked('#f2d48a'),
    minZoom: 0,
    fetch: async () => {
      const urls = ['/data/game/kenshi-plate.json', '/api/kenshi/plate'];
      for (const url of urls) {
        try {
          const r = await fetch(url, { cache: 'no-store' });
          if (!r.ok) continue;
          const d = (await r.json()) as {
            choice?: string;
            layers?: { cities?: { features?: Array<{ label?: string; kind?: string }> }; circuit?: { remaining?: number } };
          };
          const majors = (d.layers?.cities?.features ?? [])
            .filter((c) => c.kind === 'major' && c.label)
            .map((c) => String(c.label));
          window.KenshiPlate = {
            remaining: d.layers?.circuit?.remaining ?? 0,
            choice: d.choice ?? 'Ganymede',
            majors,
          };
          break;
        } catch {
          /* next */
        }
      }
      return [];
    },
  });
}
