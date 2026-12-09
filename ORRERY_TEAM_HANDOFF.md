# FootPrint orrery — team handoff (2026-12-09)

## What landed
Jupiter-centered **REAL TIME** orrery with Wikipedia/JPL km·AU rings. Kenshi = **Ganymede RING III** (tidally locked).

| Layer | Path |
|---|---|
| Live clock + labels | `src/client/jovian-solar.ts` |
| Sky poses bus | `src/client/jovian-sky.ts` |
| Globe / PIP / seat | `src/client/kenshi-dual.ts` |
| Seat / orrery camera | `src/client/kenshi-seat.ts` |
| GeoJSON source | `src/client/sources/jovian-system.ts` |
| Reality pack | `public/data/reality/jovian-*.json` · `jovian-system.geojson` |
| Scale wire (Gaia nest) | `N:\Gaia\scripts\wire_jovian_scale.py` + `data/reality/jovian-phys.json` |

## Law (do not break)
1. **Origin = Jupiter** (math). Camera is free.
2. Moons move on **wall-clock** mean longitude (J2000 + period_d).
3. Io:Europa:Ganymede ≈ Laplace **4:2:1**.
4. Kenshi globe rides **RING III**; dark tip → ♃ (+ Io/Europa); lit face → **Solaris**; living face → Callisto/Himalia.
5. Orrery UI: **field** = system · **left** GLOBE PIP · **right** Flatland mini · on-orbit tidal-lock seat.

## Extending to the rest of Sol
Pattern for Mercury…Neptune (+ Luna):

1. Add `*-phys.json` (semi_major_au/km, period_d, diameter_km, moons[]).
2. Wire script → `*-system.geojson` (orbit rings + bodies + overview bounds).
3. Clone `jovian-solar.ts` → `solar-orrery.ts` (or generalize `OrreryHost`):
   - `ORIGIN` body seat
   - `REAL_ORBITS` table
   - `publish*Sky()` for face/lighting
4. Register source in `source-registry.ts` + panel button.
5. Keep **REAL TIME** (`Date.now()` / period_d) — no fake turbo unless behind a debug flag.

## Desk
```bat
cd gardens\proto\footPrint
npm run build
desktop\footprint-ganymede.cmd          REM Jupiter orrery
desktop\footprint-ganymede.cmd --ganymede   REM Flatland dive
```

## Note
`public/data/game/biomemap.png` stays **local-only** (`.gitignore`). Sync reality geojson + phys JSON for the team.
