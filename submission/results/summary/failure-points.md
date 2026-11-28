# Failure points (Phase 7)

Operational rules (steady state after ramp):

- Mean loss > 5%, or
- Mesh: capped-peer median uplink < `(N−1) × 25 kbps`, or
- SFU: capped-peer median uplink < ~15 kbps (one-stream floor)
- If mean client CPU ≥ 90% → classify as CPU-bound / inconclusive when that is the only signal

| mode | cap | status | failure N | notes |
| --- | --- | --- | --- | --- |
| mesh | 1Mbps | no-failure-observed | — | — |
| mesh | 5Mbps | no-failure-observed | — | — |
| sfu | 1Mbps | failed | 2 | capped peer median uplink 0.0 kbps < SFU min ~15 kbps |
| sfu | 5Mbps | failed | 2 | capped peer median uplink 0.0 kbps < SFU min ~15 kbps |

## Per-run detail

- **mesh** N=2 `1Mbps` → ok (loss=0.00%, uplinkMed=351.4 kbps, cpu=1%)
- **mesh** N=3 `1Mbps` → ok (loss=0.00%, uplinkMed=690.2 kbps, cpu=1%)
- **mesh** N=4 `1Mbps` → ok (loss=0.00%, uplinkMed=779.2 kbps, cpu=1%)
- **mesh** N=5 `1Mbps` → ok (loss=0.00%, uplinkMed=867.5 kbps, cpu=1%)
- **mesh** N=6 `1Mbps` → ok (loss=0.00%, uplinkMed=863.2 kbps, cpu=1%)
- **sfu** N=2 `1Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=3 `1Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=4 `1Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=5 `1Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=6 `1Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **mesh** N=2 `5Mbps` → ok (loss=0.00%, uplinkMed=365.5 kbps, cpu=1%)
- **mesh** N=3 `5Mbps` → ok (loss=0.00%, uplinkMed=730.2 kbps, cpu=1%)
- **mesh** N=4 `5Mbps` → ok (loss=0.00%, uplinkMed=1093.9 kbps, cpu=0%)
- **mesh** N=5 `5Mbps` → ok (loss=0.00%, uplinkMed=1482.5 kbps, cpu=0%)
- **mesh** N=6 `5Mbps` → ok (loss=0.00%, uplinkMed=1849.2 kbps, cpu=0%)
- **sfu** N=2 `5Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=3 `5Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=4 `5Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=5 `5Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps
- **sfu** N=6 `5Mbps` → FAIL (loss=0.00%, uplinkMed=0.0 kbps, cpu=1%) — capped peer median uplink 0.0 kbps < SFU min ~15 kbps

