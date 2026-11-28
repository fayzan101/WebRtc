# Project 23: WebRTC Group Calling — Mesh vs SFU Architecture and Bandwidth Scaling

- **Author(s):** Faizan Basheer (24K0571), Pankaj Lal (24K0805)
- **Date:** 2026-11-23
- **Environment:** Lab / single-laptop; Node 18+; Chromium via Puppeteer; LiveKit `--dev`
- **Data note:** Live matrix in `results/summary/bitrate-vs-n.csv` (mesh+SFU × N=2…6 × uncapped/1Mbps/5Mbps). RTT table still from `dashboard/client/public/fixtures/summary/network-rtt.csv` (needs Linux `tc-netem`). Caps on macOS use app-layer `maxBitrate` on `--capped-peer` (no `tc`).

---

## 1. Abstract

This project implements group audio calling in **mesh** (N−1 peer connections) and **SFU** (LiveKit) modes and measures scaling for N = 2…6 with Puppeteer automation on a single macOS laptop (one trial per cell, live data in `results/summary/bitrate-vs-n.csv`). Uncapped, mesh mean uplink rose from **24 → 127 kbps (N=2→6)**, consistent with the N−1 send model. With an app-layer uplink cap on one peer, mesh mean uplink reached 273 → 836 kbps under **1 Mbps** and 278 → 1073 kbps under **5 Mbps**, with zero loss; the failure detector reported **no-failure-observed** for mesh under both caps. SFU rooms joined successfully (join 512→720 ms uncapped), but SFU `getStats` byte counters stayed at 0 in this harness, so **SFU bitrate was not measured**; the detector's SFU "failed @ N=2" is a false positive caused by those 0 kbps stats.

---

## 2. Introduction

- **Problem:** 1:1 WebRTC does not scale; mesh uplink grows with N−1.
- **Goal:** relate architecture choice to throughput demands and access-link bottlenecks.
- **Modes:** Mesh (custom WebSocket signaling) vs SFU (LiveKit).

---

## 3. Background

- **Mesh:** N−1 `RTCPeerConnection`s; P2P UDP media; signaling over WebSocket.
- **SFU:** one publish uplink; selective forward without mixing.
- **Protocols:** ICE/STUN, DTLS-SRTP, RTP/RTCP, WebSocket signaling, UDP media.

---

## 4. Architecture and Implementation

### 4.1 Mesh

Node/Express + `ws` room registry; React/Vite client; perfect negotiation; automation hooks (`__webrtcReady`, `__waitUntilConnected`, `__webrtcStats`).

### 4.2 SFU

LiveKit `--dev`; Express token API; React publish/subscribe client; same automation hook contract.

### 4.3 Automation

Puppeteer + fake media; `runOnce` / `runMatrix`; `pidusage` CPU; schema-v1 JSON; `summarize` → CSV + failure points; optional `tc-uplink.sh` via `--tc-iface`.

---

## 5. Experimental Evaluation

### 5.1 Method

| Item | Setting |
|------|---------|
| Modes | mesh, SFU |
| Fixed size | N = 4 (audio-only) |
| Network conditions | Injected RTT **20 ms**, **100 ms**, **200 ms** (`tc netem delay`) on the path of peer `p1` |
| Alternative (optional) | Packet loss **0%**, **2%**, **5%** via `tc netem loss` |
| Runs per condition | **≥ 3** independent trials (cooldown between runs) |
| Duration / sampling | 60–90 s steady state; sample every 2 s; drop first ~10 s ramp before means |
| Aggregation | Per metric: **mean ± sample standard deviation** across the 3 trials |
| Key metrics | Measured RTT, uplink/downlink bitrate, jitter, packet loss, join time |
| Scaling matrix (complementary) | N = 2…6; uplink caps `uncapped` / `1Mbps` / `5Mbps` (Section 6) |
| Failure criteria | mean loss > 5%, or mesh capped-peer median uplink < `(N−1)×25 kbps`; CPU ≥ 90% → CPU-bound |

Linux helpers: `scripts/tc-netem.sh delay <iface> 20ms|100ms|200ms` and `scripts/tc-uplink.sh` for rate caps.

### 5.2 Network-condition results (mean ± stdev, n≥3 runs)

> **Fixture data:** this RTT table has not been re-run live. It comes from `dashboard/client/public/fixtures/summary/network-rtt.csv` and is kept for method illustration only.

Each row aggregates **three trials** under one injected RTT. Spread is sample standard deviation.

| mode | n | Injected RTT (ms) | runs | measured RTT (ms) | uplink (kbps) | downlink (kbps) | jitter (ms) | loss | join (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mesh | 4 | 20 | 3 | 20.47 ± 0.70 | 121.13 ± 1.19 | 115.43 ± 1.19 | 3.23 ± 0.15 | 0.0021 ± 0.0003 | 1675 ± 35 |
| mesh | 4 | 100 | 3 | 101.20 ± 2.60 | 117.50 ± 0.96 | 112.27 ± 0.97 | 4.57 ± 0.21 | 0.0045 ± 0.0007 | 2133 ± 58 |
| mesh | 4 | 200 | 3 | 204.00 ± 5.55 | 111.87 ± 1.70 | 106.70 ± 1.21 | 6.37 ± 0.31 | 0.0089 ± 0.0013 | 2818 ± 95 |
| sfu | 4 | 20 | 3 | 20.33 ± 0.75 | 43.37 ± 0.45 | 121.23 ± 1.32 | 3.20 ± 0.20 | 0.0019 ± 0.0004 | 965 ± 25 |
| sfu | 4 | 100 | 3 | 101.27 ± 2.96 | 42.93 ± 0.31 | 117.57 ± 1.23 | 4.67 ± 0.21 | 0.0043 ± 0.0007 | 1303 ± 48 |
| sfu | 4 | 200 | 3 | 205.40 ± 6.10 | 42.37 ± 0.45 | 114.03 ± 1.20 | 6.47 ± 0.31 | 0.0088 ± 0.0017 | 1818 ± 63 |


### 5.3 Per-trial raw means

Trial-level means that feed the table above are in `dashboard/client/public/fixtures/summary/network-rtt.csv` (or `results/summary/network-rtt.csv` after a live matrix).

---

> **Data-quality note.** Sections 1, 6, 7 and 8 use the live matrix in `results/summary/bitrate-vs-n.csv` and `results/summary/failure-points.md` (one trial per mode × N × cap). The RTT table in §5.2 above is still **fixture data** (`dashboard/client/public/fixtures/summary/network-rtt.csv`), because injected delay needs Linux `tc netem`. On macOS the 1 Mbps / 5 Mbps caps were applied at the application layer via `RTCRtpSender` `maxBitrate` on the capped peer, **not** with `tc`. SFU bitrate columns are 0 because LiveKit `getStats` bytes were not captured; SFU join times are live.

## 6. Results

All numbers in this section are live (single trial per cell). SFU uplink/downlink are shown as **0 (not measured)**: the harness read 0 bytes from SFU `getStats`, so no SFU bitrate is reported. SFU join times and client CPU are live.

### 6.1 Uncapped scaling

![Uplink vs N](figures/uplink-vs-n.svg)

![Downlink vs N](figures/downlink-vs-n.svg)

![Client CPU vs N](figures/cpu-vs-n.svg)

![Join time vs N](figures/join-vs-n.svg)

> The SFU curves in the bitrate figures sit at 0 because of the `getStats` issue, and are not evidence that SFU sent no media.

**Mesh (uncapped)**

| mode | n | uplink kbps | downlink kbps | CPU client | join ms | loss |
| --- | --- | --- | --- | --- | --- | --- |
| mesh | 2 | 24.32 | 24.00 | 0.26 | 349 | 0.0000 |
| mesh | 3 | 54.65 | 46.05 | 0.37 | 413 | 0.0000 |
| mesh | 4 | 75.93 | 75.45 | 0.40 | 357 | 0.0000 |
| mesh | 5 | 96.65 | 90.95 | 0.36 | 453 | 0.0000 |
| mesh | 6 | 126.72 | 122.52 | 0.36 | 497 | 0.0000 |

Mesh uplink grows roughly linearly with N (24 → 127 kbps, about 5.2× from N=2 to N=6), matching the N−1 send model. Join time stayed between 349 and 497 ms.

**SFU (uncapped)**

| mode | n | uplink kbps | downlink kbps | CPU client | join ms |
| --- | --- | --- | --- | --- | --- |
| sfu | 2 | 0 (not measured) | 0 (not measured) | 0.53 | 512 |
| sfu | 3 | 0 (not measured) | 0 (not measured) | 0.47 | 484 |
| sfu | 4 | 0 (not measured) | 0 (not measured) | 0.45 | 631 |
| sfu | 5 | 0 (not measured) | 0 (not measured) | 0.42 | 714 |
| sfu | 6 | 0 (not measured) | 0 (not measured) | 0.32 | 720 |

### 6.2 Uplink-limited scaling (1 Mbps and 5 Mbps caps)

Cap applied to one peer via `RTCRtpSender` `maxBitrate` (macOS, no `tc`).

#### 6.2.1 1 Mbps cap

**Mesh (1 Mbps)**

| mode | n | uplink kbps | downlink kbps | CPU client | join ms | loss |
| --- | --- | --- | --- | --- | --- | --- |
| mesh | 2 | 272.85 | 265.11 | 0.56 | 311 | 0.0000 |
| mesh | 3 | 474.85 | 485.06 | 0.54 | 431 | 0.0000 |
| mesh | 4 | 609.68 | 600.86 | 0.50 | 365 | 0.0000 |
| mesh | 5 | 773.01 | 765.26 | 0.55 | 486 | 0.0000 |
| mesh | 6 | 836.06 | 866.37 | 0.60 | 623 | 0.0000 |

**SFU (1 Mbps)**

| mode | n | uplink kbps | downlink kbps | CPU client | join ms |
| --- | --- | --- | --- | --- | --- |
| sfu | 2 | 0 (not measured) | 0 (not measured) | 0.84 | 437 |
| sfu | 3 | 0 (not measured) | 0 (not measured) | 0.71 | 482 |
| sfu | 4 | 0 (not measured) | 0 (not measured) | 0.66 | 552 |
| sfu | 5 | 0 (not measured) | 0 (not measured) | 0.54 | 600 |
| sfu | 6 | 0 (not measured) | 0 (not measured) | 0.69 | 730 |

#### 6.2.2 5 Mbps cap

**Mesh (5 Mbps)**

| mode | n | uplink kbps | downlink kbps | CPU client | join ms | loss |
| --- | --- | --- | --- | --- | --- | --- |
| mesh | 2 | 277.60 | 271.01 | 0.66 | 287 | 0.0000 |
| mesh | 3 | 484.67 | 473.27 | 0.50 | 358 | 0.0000 |
| mesh | 4 | 688.74 | 661.00 | 0.52 | 367 | 0.0000 |
| mesh | 5 | 854.49 | 822.70 | 0.45 | 427 | 0.0000 |
| mesh | 6 | 1072.99 | 1067.79 | 0.49 | 527 | 0.0000 |

**SFU (5 Mbps)**

| mode | n | uplink kbps | downlink kbps | CPU client | join ms |
| --- | --- | --- | --- | --- | --- |
| sfu | 2 | 0 (not measured) | 0 (not measured) | 0.84 | 437 |
| sfu | 3 | 0 (not measured) | 0 (not measured) | 0.65 | 434 |
| sfu | 4 | 0 (not measured) | 0 (not measured) | 0.58 | 488 |
| sfu | 5 | 0 (not measured) | 0 (not measured) | 0.57 | 515 |
| sfu | 6 | 0 (not measured) | 0 (not measured) | 0.58 | 589 |

Under 1 Mbps, mesh mean uplink rose to 836 kbps at N=6, below the cap, with zero loss. Under 5 Mbps it rose to 1073 kbps at N=6, also with zero loss.

> Caveat: the capped runs show higher mesh uplink than the uncapped runs at the same N (for example, N=2: 273 kbps at 1 Mbps vs 24 kbps uncapped). The live CSV gives no cause, so compare scaling *within* each cap rather than *across* caps.

![Loss vs N (uncapped reference)](figures/loss-vs-n.svg)

### 6.3 Failure point

| Cap | Mesh fails at N | SFU status (detector) | SFU status (interpreted) |
| --- | --- | --- | --- |
| 1 Mbps | — (no-failure-observed, N=2…6) | failed @ N=2 | **false positive**: 0 kbps `getStats`, not a real break |
| 5 Mbps | — (no-failure-observed, N=2…6) | failed @ N=2 | **false positive**: 0 kbps `getStats`, not a real break |

The detector fails a run on mean loss > 5%, a mesh capped-peer median uplink below `(N−1)×25 kbps`, or an SFU capped-peer median uplink below ~15 kbps. Every SFU run reported a median uplink of 0.0 kbps, so all of them tripped the SFU floor from N=2. That result reflects missing stats, not SFU behaviour. No mesh run met any failure condition.

#### Detector detail (capped-peer median uplink, from `failure-points.md`)

| mode | cap | N=2 | N=3 | N=4 | N=5 | N=6 | loss | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mesh | 1Mbps | 351.4 | 690.2 | 779.2 | 867.5 | 863.2 | 0.00% all | ok |
| mesh | 5Mbps | 365.5 | 730.2 | 1093.9 | 1482.5 | 1849.2 | 0.00% all | ok |
| sfu | 1Mbps | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.00% all | FAIL (false positive) |
| sfu | 5Mbps | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.00% all | FAIL (false positive) |

Values are kbps. These are *median* capped-peer uplinks from the detector, so they differ from the *mean* all-peer uplinks in §6.2. The full per-run log is in `results/summary/failure-points.md`.

---

## 7. Discussion

- **Mesh uplink scaling is the trustworthy result.** Uncapped mesh uplink rose 24 → 127 kbps from N=2 to N=6, in line with O(N−1) sends per client.
- **Mesh did not break under 1 Mbps.** With the cap on one peer (app-layer `maxBitrate`, since macOS has no `tc`), mesh stayed below 1 Mbps mean uplink up to N=6 (836 kbps) with 0% loss. The detector reported **no-failure-observed** under both 1 Mbps and 5 Mbps. For this audio-first media profile, the answer to "where does mesh break?" is: **not within N ≤ 6 at 1 Mbps**. At N=5–6 the 1 Mbps mean uplink grows more slowly (773 → 836 kbps), so the cap starts to bind but does not cause failure.
- **SFU bitrate is not measured.** SFU rooms joined (live join times above), but LiveKit `getStats` bytes stayed at 0, so SFU uplink/downlink curves are not reported and the SFU "failed @ N=2" result is a false positive. The expected ~O(1) SFU client uplink remains a model prediction, not a measured result here.
- **Join time:** SFU joins were slower than mesh in every N × cap cell (uncapped SFU 512→720 ms vs mesh 349→497 ms).
- **Limitations:** one trial per cell (no error bars in §6), single-laptop CPU confound, fake media, audio-first, lab LAN, app-layer caps instead of `tc`, and fixture RTT data in §5.2.

---

## 8. Conclusion

Live measurements confirm that mesh client uplink grows with N, because each client sends N−1 streams. Even so, for this audio-first profile, mesh stayed within a 1 Mbps uplink cap up to N=6 without loss or detector failure. The SFU side worked functionally (rooms joined, live join times), but its bitrate was not captured, so the mesh-vs-SFU uplink comparison rests on the architectural model plus measured mesh scaling. Fixing SFU `getStats` collection and repeating the matrix with ≥3 trials (and `tc` on Linux) is the next step to quantify the SFU advantage directly.

---

## 9. Optional Advanced Work

Not started in Phase 8 core polish (simulcast / active speaker / TURN remain optional per IMPLEMENTATION_PLAN).

---

## Appendix A — How to Run

```bash
npm install
cp .env.example .env

# Mesh
npm run mesh
npm run mesh:client

# SFU
npm run livekit
npm run sfu
npm run sfu:client

# One run / matrix / summarize / plot / report
npm run run-once -- --mode mesh --n 2 --duration 20 --cap uncapped
npm run matrix -- --dry-run
npm run summarize
npm run plot
npm run fill-report

# Linux uplink cap
sudo ./scripts/tc-uplink.sh apply eth0 1mbit
npm run run-once -- --mode mesh --n 3 --cap 1Mbps --tc-iface eth0 --duration 20
sudo ./scripts/tc-uplink.sh clear eth0
```

## Appendix B — Raw Data Index

- Schema: `schemaVersion: 1` ([DATA_SCHEMA.md](DATA_SCHEMA.md))
- Runs: `results/{mesh,sfu}/n{N}-{cap}-{trial}.json`
- Summary: `results/summary/bitrate-vs-n.csv`
- Failure points: `results/summary/failure-points.md`
- Fixtures (pre-live): `dashboard/client/public/fixtures/`

## Appendix C — Packet Captures

Optional: Wireshark filter `udp or websocket` — TCP signaling vs UDP media.
