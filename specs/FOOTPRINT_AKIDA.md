# FootPrint × Akida NPU

**Law:** NPU silicon stays on **eastGate**. FootPrint **absorbs** scored plates. Water lock holds — OSINT in, inference local, nothing seeps to provider.

## Why

FootPrint already measures the membrane (`probes.ts` RTT / ok / locality depth). Akida turns those vectors into **neuromorphic scores** at ~7 kHz / ~130 µs — cheap enough to score every probe tick without waking the GPU.

## Pipeline

```
probes.ts  →  feature[8]  →  eastGate Akida (toadStool AkidaNpuDispatch / rustChip KernelBackend)
                ↓
     akida-footprint-pulse.json  +  reality/akida-footprint.geojson
                ↓
     FootPrint source `akida-footprint` (map pins at MY POINT)
```

Feature layout (membrane):

`[rtt_self, rtt_state, rtt_manifest, ok_self, ok_state, ok_manifest, depth, tier_code]`

Classes: `hyper-local` · `sub-local` · `local` · `remote/null` (ZK edge).

## How to run (EVOLVE · DIRECT — no new cron)

```bash
# One-shot organism evolve: probe → score → history → geojson → absorb
springs/rustChip/scripts/akida-footprint-evolve.sh

# Or via toadStool
toadstool npu evolve
```

`probes.ts` absorbs pulse → `window.GAIA_AKIDA_SCORE`.  
`paint-reach.ts` paints **AKIDA** readout on the globe (class · Hz · p50).

History: `/tmp/akida-play/history/membrane-scores.jsonl` + `akida-membrane-ema.json`.

Live proof: RTTs ~0.4–3 ms → **hyper-local** · HW **~8 kHz** · p50 **~122 µs**.

## Next hooks

1. toadStool JSON-RPC `npu.score` for nestGate peel
2. Train ESN readout on membrane-scores.jsonl (on-chip mutate)
3. paint-glass ZK anchors tint from dominant EMA class

## Plates

| Path | Role |
|------|------|
| `public/data/akida-footprint-pulse.json` | raw scores + HW metrics |
| `public/data/reality/akida-footprint.geojson` | map pins at BR / MY POINT |
| ecoPrimals `data/akida-footprint-pulse.json` | organism absorb mirror |
