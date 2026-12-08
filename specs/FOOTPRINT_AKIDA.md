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

## How to run (EXECUTE · UTILIZE)

```bash
# 1) sample live membrane RTTs → /tmp/akida-play/live-probes.json
# 2) score + HW burst → pulse plates
cd springs/rustChip
./target/release/examples/play_footprint_probe
./target/release/examples/play_burst /tmp/akida-play/footprint_classifier.fbz 2000
```

`probes.ts` **absorbs** `/data/akida-footprint-pulse.json` every 20s into `window.GAIA_AKIDA_SCORE` and tints locality when remote.

Live proof (2026-12-08): membrane RTTs ~0.6–3 ms → class **hyper-local** · HW **~8 kHz** · p50 **~123 µs**.

## Next hooks

1. Cron-free eastGate loop: probe → score → rewrite pulse (Gaia does it directly)
2. `paint-reach` tint from `GAIA_AKIDA_SCORE`
3. toadStool JSON-RPC `npu.score`
4. Train ESN readout on probe history (on-chip mutate)

## Plates

| Path | Role |
|------|------|
| `public/data/akida-footprint-pulse.json` | raw scores + HW metrics |
| `public/data/reality/akida-footprint.geojson` | map pins at BR / MY POINT |
| ecoPrimals `data/akida-footprint-pulse.json` | organism absorb mirror |
