# Project 23 — Submission Contents

**Authors:** Faizan Basheer (24K0571), Pankaj Lal (24K0805)  
**Title:** WebRTC Group Calling — Mesh vs SFU Architecture and Bandwidth Scaling

## What to hand in

| Item | Path in this package | Notes |
|------|----------------------|-------|
| **Lab report** | `report/REPORT.md` | Primary written deliverable (§4–6 + Appendix C) with **embedded live screenshots** |
| **Live screenshots** | `report/screenshots/` | POC UIs, plot PNGs, Wireshark `ss-ws-0*.png` |
| **Plots (optional SVG)** | `report/figures/*.svg` | Same curves as PNGs if graders want vector |
| **Packet captures** | `captures/*.pcapng` | Five key exchanges for deliverable 4 |
| **Scaling CSV** | `results/summary/bitrate-vs-n.csv` | Uncapped mesh/SFU summary |
| **Network eval CSV** | `results/summary/network-rtt.csv` | RTT 20/100/200 ms × 3 runs (mean±stdev in report) |
| **Raw fixture runs** | `results/fixtures/{mesh,sfu}/*.json` | Schema-v1 trial JSON |
| **README** | `readmes/README.md` (also `README.md`) | How to run mesh, SFU, automation, captures |
| **Supporting docs** | `docs/` | Architecture, addressing plan, experiment plan, setup |

## Full source code

Submit the **entire repository** (excluding `node_modules/`) alongside this package, or zip the repo root:

```bash
# From repo root
zip -r Project23-Mesh-vs-SFU-source.zip . \
  -x 'node_modules/*' -x '*/node_modules/*' -x '.git/*' -x 'submission/*'
```

Include `docs/captures/*.pcapng` and `docs/captures/screenshots/` in the source zip (or upload them with the report).

## Suggested LMS / portal uploads

1. `report/REPORT.md` (or export to PDF — screenshots already linked)
2. `report/screenshots/` (live POC + Wireshark + plot PNGs)
3. `captures/*.pcapng` (five traces)
4. `results/summary/*.csv`
5. `readmes/README.md` (same content as package `README.md`)
6. Source zip of the full project
7. Optional: `docs/ADDRESSING_PLAN.md` if topology/addressing is graded separately

## Regenerate report after new experiments

```bash
npm run summarize
npm run plot
npm run fill-report
npm run verify:phase8
```
