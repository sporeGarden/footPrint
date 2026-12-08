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

## How to run (EXECUTE)

```bash
cd springs/rustChip
./target/release/examples/play_footprint_probe   # SW ESN + HW burst → pulse plates
./target/release/examples/play_burst /tmp/akida-play/footprint_classifier.fbz 5000
TOADSTOOL_SECURITY_WARNING_ACKNOWLEDGED=1 \
  ../../primals/toadStool/target/release/toadstool npu leverage
```

## Next hooks (not yet)

1. Wire `probes.ts` to POST/queue live RTT vectors → eastGate score → rewrite pulse
2. `paint-reach` / ZK anchors consume `sw_class` instead of hard RTT thresholds
3. toadStool JSON-RPC `npu.score` for nestGate / FootPrint API peel
4. Train ESN readout on real probe history (on-chip mutate / SW train)

## Plates

| Path | Role |
|------|------|
| `public/data/akida-footprint-pulse.json` | raw scores + HW metrics |
| `public/data/reality/akida-footprint.geojson` | map pins at BR / MY POINT |
| ecoPrimals `data/akida-footprint-pulse.json` | organism absorb mirror |
