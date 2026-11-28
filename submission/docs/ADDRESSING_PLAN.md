# Architecture Diagram with Addressing Plan

Project 23 — WebRTC Group Calling (Mesh vs SFU).

This document defines the **network topology**, **addressing**, **ports**, **devices**, and **protocol flows** used for lab experiments. Values match `.env.example`, `docs/SETUP.md`, and `scripts/start-livekit.mjs`.

---

## 1. Topology overview

Two deployment modes are supported:

| Mode | When used | Addressing |
|------|-----------|------------|
| **Lab LAN** | Multi-host experiments, real `tc` uplink caps | `192.168.23.0/24` |
| **Single-laptop** | Default Puppeteer matrix / local POC | `127.0.0.1` (loopback) |

### 1.1 Lab LAN topology

```
                         ┌─────────────────┐
                         │  WAN / Internet │  (optional STUN)
                         └────────┬────────┘
                                  │
                         ┌────────▼────────┐
                         │ R1 Edge Router  │
                         │ 192.168.23.1/24 │
                         └────────┬────────┘
                                  │
                         ┌────────▼────────┐
                         │  SW-LAB-01 L2   │
                         │ 192.168.23.0/24 │
                         └───┬─────┬───┬───┘
              ┌──────────────┘     │   └──────────────┐
              ▼                    ▼                  ▼
     ┌────────────────┐   ┌──────────────┐   ┌────────────────┐
     │ SRV-INFRA      │   │ CLI-P2…P6    │   │ CLI-P1 capped  │
     │ 192.168.23.10  │   │ .22 – .26    │   │ 192.168.23.21  │
     │ Mesh / SFU /   │   │ browsers     │   │ Linux + tc     │
     │ LiveKit / Vite │   │              │   │ peer p1        │
     └────────────────┘   └──────────────┘   └────────────────┘
```

### 1.2 Single-laptop topology

```
┌──────────────────────────────────────────────────────────┐
│ Laptop — 127.0.0.1 (loopback 127.0.0.0/8)                 │
│                                                          │
│  Mesh :3000/ws     Token :3001      LiveKit :7880/7881   │
│  Vite mesh :5173   Vite SFU :5174   LiveKit UDP :7882    │
│  Dashboard :5180 / :5181                                 │
│  Chromium peers p1…pN (Puppeteer)                        │
│    • Mesh media: P2P UDP between browser processes       │
│    • SFU media:  UDP to LiveKit :7882                    │
└──────────────────────────────────────────────────────────┘
```

---

## 2. Addressing plan

### 2.1 Subnets

| Subnet | CIDR | Role | Gateway |
|--------|------|------|---------|
| Lab media LAN | `192.168.23.0/24` | Primary experiment fabric (Project 23) | `192.168.23.1` |
| Host loopback | `127.0.0.0/8` | Single-laptop all-in-one | n/a |
| Docker bridge (optional) | `172.17.0.0/16` | LiveKit container network | `172.17.0.1` |

Docker LiveKit is published to the host as `7880/tcp`, `7881/tcp`, `7882/udp` (`--node-ip 127.0.0.1` for local clients).

### 2.2 Devices / nodes

| Device | Type | IP address | Role |
|--------|------|------------|------|
| R1 | Router | `192.168.23.1/24` | Default gateway; optional NAT to WAN |
| SW-LAB-01 | L2 switch | — (L2 only) | Connects infrastructure + client hosts |
| SRV-INFRA | Server host | `192.168.23.10/24` | Mesh signaling, token API, LiveKit, Vite, dashboard |
| CLI-P1 | Client (Linux) | `192.168.23.21/24` | Automation peer `p1`; `tc` uplink caps |
| CLI-P2 | Client | `192.168.23.22/24` | Participant `p2` |
| CLI-P3 | Client | `192.168.23.23/24` | Participant `p3` |
| CLI-P4 | Client | `192.168.23.24/24` | Participant `p4` |
| CLI-P5 | Client | `192.168.23.25/24` | Participant `p5` |
| CLI-P6 | Client | `192.168.23.26/24` | Participant `p6` |
| Laptop (alt) | All-in-one host | `127.0.0.1` | Single-host POC / Puppeteer matrix |

### 2.3 Service port plan

Bound on **SRV-INFRA** (`192.168.23.10`) or **loopback** (`127.0.0.1`):

| Service | Address | Port | Transport | Purpose |
|---------|---------|------|-----------|---------|
| Mesh HTTP + WebSocket | `0.0.0.0` / `127.0.0.1` | **3000** | TCP | Static files + signaling path `/ws` |
| SFU token API | `0.0.0.0` / `127.0.0.1` | **3001** | TCP | `POST /token` → LiveKit JWT |
| Mesh Vite client | `127.0.0.1` | **5173** | TCP | Dev UI |
| SFU Vite client | `127.0.0.1` | **5174** | TCP | Dev UI (proxies `/token`) |
| Dashboard API | `127.0.0.1` | **5180** | TCP | Results catalog |
| Dashboard Vite | `127.0.0.1` | **5181** | TCP | Charts UI |
| LiveKit signal / API | `0.0.0.0` | **7880** | TCP / WS | SFU signaling |
| LiveKit ICE / TCP | `0.0.0.0` | **7881** | TCP | ICE / TCP fallback |
| LiveKit RTC media | `0.0.0.0` | **7882** | **UDP** | WebRTC media to/from SFU |
| Mesh P2P media | host IPs | ephemeral | **UDP** | DTLS-SRTP between peers |
| Optional public STUN | public resolver | 19302 | UDP | `srflx` when not same LAN |

Env overrides: `MESH_PORT`, `SFU_PORT`, `MESH_VITE_PORT`, `SFU_VITE_PORT`, `DASHBOARD_PORT`, `DASHBOARD_VITE_PORT`, `LIVEKIT_URL`.

### 2.4 Routers / switches

| Component | Function |
|-----------|----------|
| **R1** | L3 gateway for `192.168.23.0/24`; routes lab traffic; optional WAN NAT for STUN |
| **SW-LAB-01** | L2 switching among SRV-INFRA and CLI-P1…P6; single broadcast domain for host ICE |

No VLAN trunking is required for the core lab. All experiment nodes sit in one flat `/24`.

---

## 3. Major protocol and communication flows

### 3.1 Mesh mode

```mermaid
sequenceDiagram
  participant P1 as Browser p1
  participant Sig as Mesh :3000/ws
  participant P2 as Browser p2

  P1->>Sig: TCP WebSocket join(room)
  P2->>Sig: TCP WebSocket join(room)
  Sig-->>P1: peer-joined
  Sig-->>P2: peer-joined
  P1->>Sig: SDP offer (TCP)
  Sig->>P2: relay offer
  P2->>Sig: SDP answer (TCP)
  Sig->>P1: relay answer
  P1->>Sig: ICE candidates (TCP)
  Sig->>P2: trickle ICE
  P1<<->>P2: DTLS-SRTP / RTP media (UDP P2P)
```

| Step | From → To | Protocol / port |
|------|-----------|-----------------|
| Join | Client → SRV | TCP `:3000` `/ws` |
| Offer / answer | via signaling | TCP WebSocket (SDP) |
| ICE trickle | via signaling | TCP WebSocket |
| Media | Peer ↔ Peer | UDP SRTP (ephemeral ports) |
| Stats | Browser → runner | in-page `getStats()` |

**Scaling:** each client maintains **N−1** peer connections; uplink ≈ **(N−1)·R**.

### 3.2 SFU mode (LiveKit)

```mermaid
sequenceDiagram
  participant P as Browser
  participant Tok as Token :3001
  participant LK as LiveKit :7880/:7882

  P->>Tok: POST /token (TCP)
  Tok-->>P: JWT
  P->>LK: LiveKit WebSocket join (TCP :7880)
  P->>LK: Publish local track (UDP :7882 SRTP)
  LK-->>P: Forward remote tracks (UDP SRTP, no mix)
```

| Step | From → To | Protocol / port |
|------|-----------|-----------------|
| Token | Client → SRV | TCP `:3001` `POST /token` |
| Signal | Client → LiveKit | TCP/WS `:7880` |
| Publish | Client → SFU | UDP `:7882` (SRTP) |
| Forward | SFU → subscribers | UDP SRTP (no decode/mix) |
| Stats | Browser → runner | in-page `getStats()` |

**Scaling:** each client has **one** media path to the SFU; uplink ≈ **R** (constant).

### 3.3 Automation / management plane

| Flow | Path | Notes |
|------|------|-------|
| Puppeteer launch | Runner → Chromium | Fake A/V flags; peers `p1…pN` |
| Metrics | Pages → `results/` | schema-v1 JSON |
| Uplink cap | `tc` on CLI-P1 `eth0` | `1mbit` or `5mbit` egress (`scripts/tc-uplink.sh`) |

---

## 4. Firewall / ACL checklist

Allow within `192.168.23.0/24` (or localhost):

- **TCP:** 3000, 3001, 5173, 5174, 5180, 5181, 7880, 7881
- **UDP:** 7882 (LiveKit RTC) + ephemeral UDP for mesh SRTP between peers

On the lab LAN, **host ICE candidates** are normally enough. STUN/TURN is optional for cross-network tests only.

---

## 5. Quick reference (copy into report)

**Subnet:** `192.168.23.0/24` · **Gateway:** `192.168.23.1` · **Server:** `192.168.23.10` · **Clients:** `192.168.23.21–26`  
**Mesh signaling:** TCP `3000/ws` · **Token:** TCP `3001` · **LiveKit:** TCP `7880/7881`, UDP `7882`  
**Media:** Mesh = P2P UDP SRTP · SFU = client↔LiveKit UDP SRTP (forwarded)
