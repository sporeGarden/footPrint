# FootPrint · Wave G mathematical parity

**Law:** visual similarity ≠ mathematical parity. Fixtures first · then fossil JS · TS · Rust/primal · NUCLEUS scene · petalTongue.

## Class of math (honest)

| Layer | Class | Claim |
|---|---|---|
| FootPrint solar/jovian REAL TIME | **illustrative mean-longitude** (Meeus-class seeds + period_d) | Desk orrery · Laplace-ish periods |
| barraCuda / JPL-class | **scientific ephemeris** (future ladder) | Do not conflate with desk rings |

## Fixtures

| File | Covers |
|---|---|
| `fixtures/solar-mean-longitude-j2000.json` | heliocentric mean lon at fixed UTC |
| `fixtures/geo-latlon-identity.json` | lat/lon round-trip + compass seed |
| `fixtures/MANIFEST.json` | catalog · tolerances · provenance |

## Compare order (P1)

1. Fossil JS (if present under `wateringHole/fossils/`)
2. FootPrint TypeScript (`src/client/solar-orrery.ts` · `jovian-solar.ts`)
3. Nest Python checker (`scripts/footprint_parity_check.py`) — same formula, not a third chassis
4. Native Rust/primal — **only when measured**
5. Serialized NUCLEUS scene + petalTongue — Wave H

## Tolerances (desk mean-longitude)

- `mean_lon_deg`: abs ≤ **1e-6**°
- `phase_rad`: abs ≤ **1e-9** rad
- `latlon_deg` (schematic map): abs ≤ **1e-6**°

Tighten when ephemeris ladder lands.

## Prove

```bash
python scripts/footprint_parity_check.py
```
