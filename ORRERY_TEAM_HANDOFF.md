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

## Sol extend (landed 2026-12-09)
Mercury…Neptune + Luna on Sol-centered REAL TIME rings (Jovian pattern cloned).

| Layer | Path |
|---|---|
| Phys pack | `N:\Gaia\data\reality\sol-phys.json` (+ FootPrint `public/data/reality/`) |
| Wire | `N:\Gaia\scripts\wire_solar_scale.py` → `solar-system.geojson` |
| Live clock + panel | `src/client/solar-orrery.ts` |
| Sky bus | `src/client/solar-sky.ts` |
| Source | `src/client/sources/solar-orrery.ts` · id `solar-orrery` |

Law: **ORIGIN = ☉**. Linear AU through Jupiter; Saturn…Neptune log-compressed (true AU in popup). Luna reparents around live Earth. ♃ button / dive → existing Jupiter orrery (Kenshi RING III). Desk: `#solar-orrery` or toolbar **Sol orrery**.

## Desk
```bat
cd gardens\proto\footPrint
npm run build
desktop\footprint-ganymede.cmd          REM Jupiter orrery
desktop\footprint-ganymede.cmd --ganymede   REM Flatland dive
```

## NPU · three-body (landed 2026-12-10)
Borrowed Costi et al. Drosophila connectome → **CR3BP** prediction · status plate only (no full graph in GIS).

| Layer | Path |
|---|---|
| Source id `cr3bp-connectome` | `src/client/sources/cr3bp-connectome.ts` |
| Reality pack | `public/data/reality/cr3bp-connectome.geojson` (+ nest `data/reality/`) |
| Sol panel | **CR3BP · NPU** button (also enables `akida-footprint`) |
| Gut / HUD | `data/gut/npu-threebody-connectome-pivot.json` · HUD `/npu-threebody.html` |
| Absorb | `ingested/snn/costi2025-drosophila-connectome-reservoir-rerun/` |

Ethic: **borrowed, never stolen.** Handoff `HANDOFF_NPU_THREEBODY_CONNECTOME_016.md`.

## flyBrain · HUD eyeball (concept 2026-12-10)
Gaia **IS** the flyBrain (software NPU). HUD = compound eyeball. bingoCube = saccade / A×C×I locator.  
Plan: `wateringHole/handoffs/HANDOFF_FLYBRAIN_HUD_EYEBALL_017.md` · gut `data/gut/flybrain-hud-eyeball.json`.

## Note
`public/data/game/biomemap.png` stays **local-only** (`.gitignore`). Sync reality geojson + phys JSON for the team.
