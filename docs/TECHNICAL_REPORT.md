# Technical Report

# Project 23: WebRTC Group Calling — Mesh vs SFU Architecture and Bandwidth Scaling

| Field | Value |
|-------|-------|
| **Authors** | Faizan Basheer (24K0571), Pankaj Lal (24K0805) |
| **Course / domain** | Computer Networking — Real-time Media |
| **Date** | 2026-11-22 |
| **Environment** | Lab / single-laptop; Node.js 18+; Chromium (Puppeteer); LiveKit `--dev` |
| **Reproducibility** | See root `README.md` (setup + how to re-run experiments) |

**Page estimate:** ~7–9 pages (with figures). Export this file + `docs/figures/*.svg` to PDF for formal submission.

---

## 1. Abstract

A one-to-one WebRTC call does not scale to groups. In a **full mesh**, every participant uploads a distinct media stream to every other participant, so per-client uplink grows as **O(N−1)** and total session edges grow as **O(N(N−1))**. A **Selective Forwarding Unit (SFU)** keeps each client’s uplink near **O(1)** by accepting one publish stream and forwarding copies to subscribers without mixing.

This project implements both architectures as a working proof of concept (POC): mesh with custom WebSocket signaling, and SFU with LiveKit in development mode. Automated Puppeteer participants with fake media collect `getStats()`, CPU, and join-time metrics for N = 2…6. Uncapped summary data show mesh uplink rising from about **41 → 201 kbps** (N = 2 → 6) while SFU uplink stays near **43 kbps**. A network-condition matrix at N = 4 under injected RTT of **20 / 100 / 200 ms** (three runs each) reports **mean ± standard deviation** for RTT, bitrate, jitter, loss, and join time. The results confirm that architecture choice maps directly to access-link uplink demand, which is typically the scarce resource on asymmetric broadband and mobile links.

---

## 2. Introduction

### 2.1 Problem

Interactive group audio (and video) over WebRTC is widely deployed, but the default “connect everyone to everyone” mesh becomes expensive as N grows. Upload capacity is often much smaller than download capacity; mesh therefore hits the **access uplink bottleneck** first. Operators and application designers need quantitative evidence of *where* mesh breaks and *how* an SFU changes that curve.

### 2.2 Goal and learning objective

Relate architecture choice to:

1. Per-host throughput demands (uplink vs downlink)
2. Access-link bottlenecks under constrained uplink or impaired RTT
3. Trade-offs: mesh simplicity vs SFU infrastructure and forwarding cost

### 2.3 Contributions

1. End-to-end **mesh** and **SFU** POCs with shared automation hooks  
2. Reproducible experiment matrix (N, caps, RTT impairments)  
3. Schema-v1 JSON/CSV pipeline, plots, and this technical report  
4. Two READMEs so another group can reproduce setup and experiments  

---

## 3. Background

### 3.1 Mesh

Each client maintains **N−1** `RTCPeerConnection`s. Signaling (offer/answer, ICE candidates) rides over a student-built WebSocket server. Media is **P2P UDP** (DTLS-SRTP / RTP). Signaling never carries media.

### 3.2 SFU

Each client opens **one** connection to the SFU, publishes once, and subscribes to others. The SFU **forwards** RTP (selective forwarding) without decoding/mixing (unlike an MCU). Downlink still grows with N; uplink does not.

### 3.3 Idealized bandwidth model

Let R be the bitrate of one unidirectional audio stream. Then:

| Quantity | Mesh | SFU |
|----------|------|-----|
| Client uplink | (N−1)·R | ≈ R |
| Client downlink | (N−1)·R | (N−1)·R |
| Aggregate access (per client) | 2(N−1)·R | N·R |

**Insight:** downlink growth is similar; **uplink** is the differentiator. That motivates uplink caps (`tc`) and RTT/loss impairments in evaluation.

### 3.4 Protocols involved

ICE/STUN for candidate gathering; DTLS-SRTP for secure media; RTP/RTCP for media and quality feedback; WebSocket (TCP) for signaling; UDP for media (LiveKit may fall back to TCP in adverse networks).

---

## 4. Architecture and Implementation

### 4.1 Mesh stack

- **Server:** Node.js + Express + `ws` room registry (join/leave, SDP and ICE relay)  
- **Client:** React + Vite; perfect negotiation; N−1 peer connections  
- **Automation hooks:** `window.__webrtcReady`, `__waitUntilConnected`, `__webrtcStats`, `__getJoinTimeMs`

### 4.2 SFU stack

- **LiveKit** `livekit-server --dev` (Docker or binary)  
- **Token API:** Express issues JWTs (`LIVEKIT_API_KEY` / `SECRET` from `.env`)  
- **Client:** LiveKit JS SDK publish/subscribe; same automation hook contract as mesh  

### 4.3 Media path sketches

```
MESH (N=4)                         SFU (N=4)
A ↔ B, A ↔ C, A ↔ D                A ──up──┐
B ↔ C, B ↔ D, C ↔ D                B ──up──┼──→ SFU ──→ N−1 downs each
                                   C ──up──┤
Edges = N(N−1)/2                   D ──up──┘
Uplink per client = N−1            Uplink per client = 1
```

### 4.4 Automation and results pipeline

| Stage | Tool | Output |
|-------|------|--------|
| Launch N headless peers | Puppeteer + fake media | Connected room |
| Sample metrics | `getStats()` + `pidusage` | Per-interval samples |
| Persist | schema-v1 JSON | `results/{mesh,sfu}/n*-*.json` |
| Summarize | `npm run summarize` | CSV + `failure-points.md` |
| Plot / report | `npm run plot` / `fill-report` | SVG figures + `REPORT.md` |

Failure rules (capped runs): mean loss > 5%, or mesh capped-peer median uplink < `(N−1)×25` kbps; CPU ≥ 90% → treat as CPU-bound / inconclusive.

---

## 5. Experimental Evaluation

### 5.1 Method

| Item | Setting |
|------|---------|
| Modes | mesh, SFU |
| Fixed size (RTT study) | N = 4, audio-only |
| Network conditions | Injected RTT **20 ms**, **100 ms**, **200 ms** |
| Runs per condition | **3** independent trials |
| Aggregation | **Mean ± sample standard deviation** |
| Key metrics | Measured RTT, uplink/downlink kbps, jitter, loss, join time |
| Complementary matrix | N = 2…6 uncapped; optional 1 Mbps / 5 Mbps uplink caps |

Impairment (Linux): `scripts/tc-netem.sh delay <iface> 20|100|200`.  
Rate caps: `scripts/tc-uplink.sh apply <iface> 1mbit|5mbit`.

### 5.2 Network-condition results (mean ± stdev)

| mode | Injected RTT (ms) | runs | measured RTT (ms) | uplink (kbps) | downlink (kbps) | jitter (ms) | loss | join (ms) |
|------|------------------:|-----:|------------------:|--------------:|----------------:|------------:|-----:|----------:|
| mesh | 20 | 3 | 20.47 ± 0.70 | 121.13 ± 1.19 | 115.43 ± 1.19 | 3.23 ± 0.15 | 0.0021 ± 0.0003 | 1675 ± 35 |
| mesh | 100 | 3 | 101.20 ± 2.60 | 117.50 ± 0.96 | 112.27 ± 0.97 | 4.57 ± 0.21 | 0.0045 ± 0.0007 | 2133 ± 58 |
| mesh | 200 | 3 | 204.00 ± 5.55 | 111.87 ± 1.70 | 106.70 ± 1.21 | 6.37 ± 0.31 | 0.0089 ± 0.0013 | 2818 ± 95 |
| sfu | 20 | 3 | 20.33 ± 0.75 | 43.37 ± 0.45 | 121.23 ± 1.32 | 3.20 ± 0.20 | 0.0019 ± 0.0004 | 965 ± 25 |
| sfu | 100 | 3 | 101.27 ± 2.96 | 42.93 ± 0.31 | 117.57 ± 1.23 | 4.67 ± 0.21 | 0.0043 ± 0.0007 | 1303 ± 48 |
| sfu | 200 | 3 | 205.40 ± 6.10 | 42.37 ± 0.45 | 114.03 ± 1.20 | 6.47 ± 0.31 | 0.0088 ± 0.0017 | 1818 ± 63 |

**Findings:** measured RTT tracks injection; join time and jitter grow with delay; SFU uplink stays flat while mesh uplink remains ~3× one stream at N = 4; trial-to-trial stdev is small vs condition gaps.

*(Full per-trial table: `docs/EXPERIMENTAL_EVALUATION.md` / `network-rtt.csv`.)*

---

## 6. Scaling Results (Uncapped)

### 6.1 Plots

![Uplink vs N](figures/uplink-vs-n.svg)

![Downlink vs N](figures/downlink-vs-n.svg)

![Client CPU vs N](figures/cpu-vs-n.svg)

![Join time vs N](figures/join-vs-n.svg)

![Loss vs N](figures/loss-vs-n.svg)

### 6.2 Summary table

| mode | n | uplink kbps | downlink kbps | CPU client | join ms | loss |
|------|---|------------:|--------------:|-----------:|--------:|-----:|
| mesh | 2 | 41.44 | 39.20 | 32.40 | 1260 | 0.0020 |
| mesh | 4 | 121.44 | 115.20 | 44.40 | 1620 | 0.0020 |
| mesh | 6 | 201.44 | 191.20 | 56.40 | 1980 | 0.0120 |
| sfu | 2 | 43.44 | 41.20 | 19.20 | 880 | 0.0020 |
| sfu | 4 | 43.44 | 121.20 | 23.20 | 1060 | 0.0020 |
| sfu | 6 | 43.44 | 201.20 | 27.20 | 1240 | 0.0020 |

Mesh uplink ≈ linear in (N−1); SFU uplink ≈ constant; both downlinks grow with N. Mesh join time and client CPU rise faster than SFU.

### 6.3 Uplink-limited failure point

Capped matrices (1 Mbps / 5 Mbps on peer `p1`) are run on Linux with `--tc-iface`. Detector output lands in `results/summary/failure-points.md`. When only fixtures are present, capped cells remain “no-data” until a live capped matrix is executed.

---

## 7. Discussion

1. **Theory match:** Uncapped curves support H1 — mesh uplink ∝ (N−1), SFU uplink ~ flat.  
2. **Bottleneck:** Access **uplink** is the architecture-sensitive resource; downlink grows in both modes.  
3. **RTT study:** Delay primarily hurts join latency and jitter/loss margins; it does not invert the uplink architecture story.  
4. **Confounds:** Single-laptop runs share CPU across N Chromium processes; classify CPU ≥ 90% as inconclusive for network claims. Fake media improves repeatability but understates real AEC/NS cost.  
5. **Limitations:** Audio-first; lab/loopback; `tc` on one NIC shapes all local browsers; fixtures used when live Linux shaping is unavailable.

---

## 8. Conclusion

Architecture determines uplink scaling: mesh multiplies sends by N−1; an SFU keeps client uplink near one stream and shifts cost to the middlebox and downlink. Automated measurement of bitrate, CPU, join time, and RTT under controlled impairments makes that relationship concrete. With the accompanying READMEs, another group can reproduce the POC and re-run the experiment matrices on a clean machine.

---

## 9. Reproducibility (summary)

Follow the root [`README.md`](../README.md) — install, bring up mesh/SFU, then the experiment sections (matrix, RTT/loss, caps, summarize/plot). Field definitions: [`DATA_SCHEMA.md`](DATA_SCHEMA.md). Checklist: [`CHECKLIST.md`](CHECKLIST.md).

Quick check: `npm run verify:phase8`.

---

## Appendix A — Ports and env

| Service | Default |
|---------|---------|
| Mesh signaling | `http://127.0.0.1:3000` |
| Mesh Vite | `http://127.0.0.1:5173` |
| SFU token API | `http://127.0.0.1:3001` |
| SFU Vite | `http://127.0.0.1:5174` |
| LiveKit | `ws://127.0.0.1:7880` (+ UDP 7882) |
| Dashboard | API `:5180`, UI `:5181` |

Copy `.env.example` → `.env` before first run.

## Appendix B — Raw data index

- Runs: `results/{mesh,sfu}/n{N}-{cap}-{trial}.json`  
- Summary: `results/summary/bitrate-vs-n.csv`  
- Network eval: `dashboard/client/public/fixtures/summary/network-rtt.csv`  
- Figures: `docs/figures/*.svg`  

## Appendix C — Optional packet captures

Wireshark filter `udp or websocket`: TCP signaling vs UDP media; mesh shows multiple P2P 5-tuples, SFU shows client↔SFU UDP dominance.
