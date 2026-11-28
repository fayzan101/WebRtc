# 4. Packet Capture Evidence

Project 23 — WebRTC Mesh vs SFU.

This appendix satisfies:

- **(a)** at least one saved `.pcapng` trace per key protocol exchange  
- **(b)** annotated identification of packets, addresses, ports, protocol fields, flags, and message exchanges  

## Capture files (submit these)

| # | File | Key exchange | Filter used |
|---|------|--------------|-------------|
| 1 | `docs/captures/01-mesh-websocket-signaling.pcapng` | Mesh signaling (WebSocket / TCP) | `tcp port 3000` |
| 2 | `docs/captures/02-sfu-http-token.pcapng` | SFU token API (HTTP / TCP) | `tcp port 3001` |
| 3 | `docs/captures/03-mesh-call-signaling-and-udp.pcapng` | Mesh call: signaling + P2P UDP media | `tcp port 3000 or udp` |
| 4 | `docs/captures/04-sfu-livekit-signaling.pcapng` | LiveKit SFU signaling (WS / TCP) | `tcp port 7880 or tcp port 7881` |
| 5 | `docs/captures/05-sfu-livekit-udp-media.pcapng` | SFU media path (UDP / SRTP) | `udp port 7882 or udp` |

Regenerate locally (macOS admin password required once):

```bash
# terminals: mesh + mesh:client (+ livekit + sfu + sfu:client for SFU captures)
npm run mesh
npm run mesh:client
# optional SFU:
# npm run livekit && npm run sfu && npm run sfu:client

sudo ./scripts/capture-poc-evidence.sh
# or: osascript prompt via the same script with administrator privileges
```

Open each file in **Wireshark** → take screenshots into `docs/captures/screenshots/` using the annotation checklist below.

---

## Addressing context (what you should see)

| Role | Address | Ports |
|------|---------|-------|
| Loopback host (single-laptop POC) | `127.0.0.1` | see below |
| Mesh signaling | `127.0.0.1` | **TCP 3000**, path `/ws` |
| SFU token API | `127.0.0.1` | **TCP 3001**, `POST /token` |
| LiveKit signal / ICE | `127.0.0.1` | **TCP 7880 / 7881** |
| LiveKit RTC media | `127.0.0.1` | **UDP 7882** |
| Mesh P2P media | `127.0.0.1` ↔ `127.0.0.1` | **UDP ephemeral** (browser ports) |

Lab multi-host variant uses `192.168.23.0/24` (see [ADDRESSING_PLAN.md](ADDRESSING_PLAN.md)); packet fields are the same, only IP octets change.

---

## Annotated exchange 1 — Mesh WebSocket signaling

**Trace:** `01-mesh-websocket-signaling.pcapng`  
**Plane:** Control · **Transport:** TCP · **App:** WebSocket over HTTP upgrade

### Packet sequence to mark in Wireshark

| Step | What to click | Fields / flags to annotate |
|------|---------------|----------------------------|
| 1 | TCP SYN | `Flags=SYN`, src ephemeral → dst **3000** |
| 2 | TCP SYN+ACK | `Flags=SYN,ACK` |
| 3 | TCP ACK | 3-way handshake complete |
| 4 | HTTP GET `/ws` | `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Key`, `Sec-WebSocket-Version: 13` |
| 5 | HTTP 101 | `Switching Protocols`, `Sec-WebSocket-Accept` |
| 6 | WebSocket binary/text frames | Opcode **1** (text) or **2** (binary); payload JSON `join` / `offer` / `answer` / `ice-candidate` |

### Expected JSON message types (payload)

```json
{ "type": "join", "roomId": "project23", "from": "p1", "payload": {} }
{ "type": "offer", "roomId": "project23", "from": "p1", "to": "p2", "payload": { "sdp": "..." } }
{ "type": "answer", ... }
{ "type": "ice-candidate", ... }
```

**Screenshot labels (required):** src/dst IP, src/dst port, TCP flags, HTTP Upgrade headers, WebSocket opcode, one decoded `type=` field.

**Wireshark display filter:** `tcp.port == 3000 || websocket || http.upgrade`

---

## Annotated exchange 2 — SFU HTTP token

**Trace:** `02-sfu-http-token.pcapng`  
**Plane:** Control · **Transport:** TCP · **App:** HTTP/1.1 JSON

### Packet sequence

| Step | Packet | Annotate |
|------|--------|----------|
| 1 | TCP handshake to **3001** | SYN / SYN+ACK / ACK |
| 2 | `POST /token` | Method, URI, `Content-Type: application/json`, body `roomName`, `identity` |
| 3 | `HTTP/1.1 200` | Response JSON with JWT `token` (LiveKit access token) |

**Wireshark filter:** `tcp.port == 3001 || http.request.uri == "/token"`

**Why it matters:** SFU clients never share LiveKit API secrets; they fetch a short-lived room JWT first, then open LiveKit signaling.

---

## Annotated exchange 3 — Mesh media (UDP SRTP) + call signaling

**Trace:** `03-mesh-call-signaling-and-udp.pcapng`  
**Planes:** Control (TCP 3000) + Media (UDP)

### What to identify

| Layer | Observation | Annotate |
|-------|-------------|----------|
| TCP :3000 | Offer/answer + ICE trickle as in exchange 1 | WebSocket frames during join |
| UDP | Multiple bidirectional flows between browser ports | 5-tuple: `127.0.0.1:A ↔ 127.0.0.1:B` |
| DTLS | Handshake before media (ClientHello / ServerHello) | UDP payload starting DTLS records |
| SRTP/RTP | Encrypted media; Wireshark may show “UDP” or “SRTP” | High packet rate after connect |
| RTCP | Compound packets mixed with RTP port (multiplex) | Lower rate control packets |

**Mesh signature:** for N=2 you see **one** P2P UDP pair; for N=3 you see **three** pairwise UDP sessions (full mesh).

**Wireshark filter:** `udp && ip.addr == 127.0.0.1` then *Statistics → Conversations → UDP*.

**Screenshot labels:** conversation list (ports), one DTLS ClientHello, note that RTP payload is encrypted (no clear Opus without keys).

---

## Annotated exchange 4 — LiveKit SFU signaling

**Trace:** `04-sfu-livekit-signaling.pcapng`  
**Plane:** Control · **Ports:** TCP **7880** (WS/HTTP API), **7881** (ICE/TCP fallback)

### Packet sequence

| Step | Annotate |
|------|----------|
| TCP handshake → 7880 | SYN flags, dst port 7880 |
| HTTP Upgrade / LiveKit WS | WebSocket to LiveKit |
| Join / publish / subscribe control messages | LiveKit protobuf/JSON frames (opaque in WS) |

**Wireshark filter:** `tcp.port == 7880 || tcp.port == 7881`

---

## Annotated exchange 5 — SFU media (UDP to LiveKit)

**Trace:** `05-sfu-livekit-udp-media.pcapng`  
**Plane:** Media · **Port:** UDP **7882** (plus ICE ephemeral)

### What to identify

| Observation | Annotate |
|-------------|----------|
| Client → `127.0.0.1:7882` UDP | Single uplink path per client (SFU star) |
| SFU → client UDP | Forwarded remote tracks (no mix) |
| Contrast with mesh | Mesh = peer↔peer UDP; SFU = peer↔SFU only |

**Wireshark filter:** `udp.port == 7882`

**Screenshot labels:** UDP conversations showing **concentration on :7882**, vs mesh’s many peer ports.

---

## Screenshot naming (submit under `docs/captures/screenshots/`)

### Wireshark UI screenshots (one per capture)

| File | Content |
|------|---------|
| `ss-ws-01-mesh-websocket-tcp3000.png` | Filter `tcp.port == 3000` — SYN + GET `/ws` + 101 + WS frames |
| `ss-ws-02-sfu-http-token-tcp3001.png` | Filter `tcp.port == 3001` — POST `/token` + 200 |
| `ss-ws-03-mesh-p2p-udp-media.png` | Filter `udp.port == 57623 \|\| udp.port == 58785` — STUN/DTLS/P2P |
| `ss-ws-04-livekit-signaling-tcp7880.png` | Filter `tcp.port == 7880` |
| `ss-ws-05-sfu-media-udp7882.png` | Filter `udp.port == 7882` — STUN + SFU media |

### How to annotate in the image

On each screenshot, mark (arrows or text boxes):

1. **Src IP : port → Dst IP : port**  
2. **Protocol** (TCP / WebSocket / HTTP / UDP / DTLS)  
3. **Flags or method** (SYN, ACK, POST, Upgrade, Opcode)  
4. **One semantic field** (URI `/ws`, JSON `type=offer`, dst port 7882)

---

## Protocol field quick reference

| Protocol | Fields / flags to call out |
|----------|----------------------------|
| TCP | Seq/Ack, Window, Flags (`SYN`,`ACK`,`PSH`,`FIN`) |
| HTTP | Method, URI, Status, `Upgrade`, `Sec-WebSocket-*` |
| WebSocket | FIN bit, Opcode (1=text), Mask bit, Payload length |
| DTLS | Content type, version, epoch, handshake messages |
| RTP (concept) | V=2, PT, Seq, Timestamp, SSRC — often inside SRTP (opaque) |
| RTCP | SR/RR report blocks (loss, jitter) when dissectable |

---

## Worked example from real capture `01-mesh-websocket-signaling.pcapng`

Captured on `lo0` at 2026-11-22. Selected packets:

| # | Time | 5-tuple | Flags / fields | Annotation |
|---|------|---------|----------------|------------|
| 1 | 23:23:26.882486 | `127.0.0.1:52544 → 127.0.0.1:3000` | TCP **SYN** | Client opens signaling TCP |
| 2 | 23:23:26.882578 | `127.0.0.1:3000 → 127.0.0.1:52544` | TCP **SYN,ACK** | Server accepts |
| 3 | 23:23:26.882597 | `127.0.0.1:52544 → 127.0.0.1:3000` | TCP **ACK** | Handshake complete |
| 4 | 23:23:26.884330 | same → :3000 | **PSH,ACK** len=225 | `GET /ws HTTP/1.1` + `Upgrade: websocket` + `Sec-WebSocket-Version: 13` + `Sec-WebSocket-Key: tyCDLyvu5sj5oEYGvYkxOg==` |
| 5 | 23:23:26.885327 | :3000 → client | **PSH,ACK** len=129 | `HTTP/1.1 101 Switching Protocols` + `Sec-WebSocket-Accept: bUSYXGpa1JUHs+2vTwup13X8fDk=` |
| 6 | 23:23:26.889685 | :3000 → client | WS text frame | `{"type":"joined","roomId":"project23","from":"server","to":"p1","payload":{"peers":[]}}` |

**Interpretation:** Mesh control plane is TCP WebSocket on port **3000**, path `/ws`. Media is **not** in this file — use capture 03 for UDP SRTP.

Reproduce decode:

```bash
tcpdump -r docs/captures/01-mesh-websocket-signaling.pcapng -nn -A | less
```

In Wireshark: open the file → filter `tcp.port == 3000` → Follow → TCP Stream for the Upgrade + JSON.

---

## Integrity notes

- Captures are from the local POC (`lo0` / `127.0.0.1`) unless otherwise labeled.  
- SRTP media payloads are **encrypted**; evidence is the UDP 5-tuples + DTLS, not cleartext audio.  
- Do not commit LiveKit production secrets; `.env` stays gitignored.  
- If LiveKit was down during capture, regenerate traces 04–05 after `npm run livekit`.
