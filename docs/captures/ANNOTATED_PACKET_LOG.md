# Annotated packet log (from saved `.pcapng` files)

Use these tables as the written half of deliverable **4b**. Pair each table with a Wireshark screenshot of the same packets.

---

## A. Mesh WebSocket signaling

**File:** `01-mesh-websocket-signaling.pcapng`  
**Addresses:** `127.0.0.1` ↔ `127.0.0.1`  
**Ports:** ephemeral **52544** → **3000/tcp**

| # | Direction | TCP flags | Protocol fields | Meaning |
|---|-----------|-----------|-----------------|---------|
| 1 | Client → Server | **SYN** | dst port **3000** | Start TCP session to mesh signaling |
| 2 | Server → Client | **SYN,ACK** | src port 3000 | Server accepts |
| 3 | Client → Server | **ACK** | — | 3-way handshake done |
| 4 | Client → Server | **PSH,ACK** | `GET /ws HTTP/1.1` · `Upgrade: websocket` · `Connection: Upgrade` · `Sec-WebSocket-Version: 13` · `Sec-WebSocket-Key: tyCDLyvu5sj5oEYGvYkxOg==` · `Host: 127.0.0.1:3000` | HTTP → WebSocket upgrade request |
| 5 | Server → Client | **PSH,ACK** | `HTTP/1.1 101 Switching Protocols` · `Upgrade: websocket` · `Sec-WebSocket-Accept: bUSYXGpa1JUHs+2vTwup13X8fDk=` | Upgrade accepted |
| 6 | Server → Client | WS text | `{"type":"joined","roomId":"project23","from":"server","to":"p1","payload":{"peers":[]}}` | Room join ACK (control message) |

**Screenshot checklist:** mark SYN flags, ports 52544/3000, Upgrade headers, 101 status, JSON `type=joined`.

**Display filter:** `tcp.port == 3000`

---

## B. SFU HTTP token exchange

**File:** `02-sfu-http-token.pcapng`  
**Addresses:** `127.0.0.1` ↔ `127.0.0.1`  
**Ports:** ephemeral **52968** → **3001/tcp**

| # | Direction | TCP flags / HTTP | Protocol fields | Meaning |
|---|-----------|------------------|-----------------|---------|
| 1 | Client → Server | **SYN** | dst **3001** | Open token API TCP |
| 2–3 | — | **SYN,ACK** / **ACK** | — | Handshake |
| 4 | Client → Server | `POST /token HTTP/1.1` | Body: `{"roomName":"project23","identity":"p1"}` · `Content-Type: application/json` | Request LiveKit JWT |
| 5 | Server → Client | `HTTP/1.1 200 OK` | JSON: `token` (JWT), `url":"ws://127.0.0.1:7880"`, `roomName`, `identity` | Token issued for SFU join |

**Screenshot checklist:** mark port **3001**, method **POST**, URI **/token**, status **200**, JWT/`url` fields (redact middle of JWT if desired).

**Display filter:** `tcp.port == 3001 && http`

---

## C. Mesh call — signaling + P2P UDP media

**File:** `03-mesh-call-signaling-and-udp.pcapng`  
**Observed:** TCP `:3000` WebSocket join + **UDP P2P** on host `192.168.100.214`

| # | Observation | Annotate |
|---|-------------|----------|
| 1 | `GET /ws` + `101` / `joined` / `peer-joined` | Same control plane as capture 01 |
| 2 | `192.168.100.214:57623 ↔ 192.168.100.214:58785` UDP | Mesh **P2P** media 5-tuple (not via SFU) |
| 3 | High-rate UDP both directions | DTLS-SRTP / RTP (encrypted) |
| 4 | Contrast with capture 05 | Mesh = peer↔peer ports; SFU = client↔`:7882` |

**Display filter:** `tcp.port == 3000 || udp`  
**Wireshark tip:** *Statistics → Conversations → UDP* and highlight the ephemeral pair.

---

## D. LiveKit SFU (after Docker + captures 04/05)

| Trace | Annotate |
|-------|----------|
| `04-…` TCP :7880 | LiveKit WebSocket signaling |
| `05-…` UDP :7882 | Client↔SFU media star (not peer↔peer) |

---

## How to take the screenshots

1. Install Wireshark → File → Open each `.pcapng`.
2. Apply the display filter above.
3. Right-click a packet → Follow → TCP Stream (for HTTP/WS).
4. Annotate with Preview/PowerPoint arrows: **IP, port, flags, field names**.
5. Save PNGs into `docs/captures/screenshots/` using names in [PACKET_CAPTURE_EVIDENCE.md](../PACKET_CAPTURE_EVIDENCE.md).
