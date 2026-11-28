# Project 23 — Mesh vs SFU (WebRTC group calling)

Faizan Basheer (24K0571), Pankaj Lal (24K0805)

We built two ways to do a group audio call and measured how they scale:

- **Mesh** — each browser talks P2P to everyone else (N−1 uploads). Custom WS signaling.
- **SFU** — everyone uploads once to LiveKit; it forwards. Same downlink growth, much cheaper uplink.

If you're another group trying to redo this: get the POC working first (sections below), then run the experiments. Primary report: `docs/REPORT.md` (also packaged as `submission/report/REPORT.md`) with **live screenshots** under `docs/captures/screenshots/` / `submission/report/screenshots/`. Packet-capture evidence: `docs/captures/*.pcapng` + Wireshark shots `ss-ws-0*.png`. More design notes live in `docs/`.

---

## What you need

- Node 18+ (we used 20)
- npm
- Chrome/Chromium (Puppeteer pulls its own for automation, but having Chrome helps)
- Docker **or** a `livekit-server` binary for the SFU

Mesh + uncapped runs work on macOS/Windows/Linux. Uplink caps and RTT injection need Linux `tc` (WSL is fine). On a Mac we just used the fixture CSVs for those tables and noted it in the report.

---

## First-time setup

```bash
cd webrtc
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npm install
node -v                     # want v18+
```

Defaults in `.env` are localhost ports — leave them unless something is already bound:

| Port | Thing |
|------|--------|
| 3000 | Mesh signaling |
| 5173 | Mesh UI |
| 3001 | SFU token API |
| 5174 | SFU UI |
| 7880 / 7882/udp | LiveKit |
| 5180 / 5181 | Optional results dashboard |

Dev LiveKit keys in `.env.example` (`devkey` / `secret`) are lab-only. Don't commit a real `.env`.

---

## Running the mesh call

Two terminals from the repo root:

```bash
npm run mesh          # http://127.0.0.1:3000/health
npm run mesh:client   # http://127.0.0.1:5173
```

Open three tabs, same room, different names (p1/p2/p3). You should see two remotes each. If the mic prompt is annoying, automation uses fake media later anyway.

```bash
curl -s http://127.0.0.1:3000/health
```

---

## Running the SFU call

Three terminals:

```bash
npm run livekit       # needs Docker or livekit-server on PATH
npm run sfu           # http://127.0.0.1:3001/health
npm run sfu:client    # http://127.0.0.1:5174
```

Same drill — three tabs, same room. Each client publishes once and gets the others via LiveKit.

If the browser says it can't reach LiveKit signaling, the Docker run usually needs `--bind 0.0.0.0 --node-ip 127.0.0.1` (our `npm run livekit` script sets that).

Quick token check:

```bash
curl -s -X POST http://127.0.0.1:3001/token \
  -H 'content-type: application/json' \
  -d '{"roomName":"project23","identity":"p1"}'
```

---

## Sanity check with automation

Leave the right servers/clients running, then:

```bash
npm run run-once -- --mode mesh --n 2 --duration 20 --cap uncapped
# → results/mesh/n2-uncapped-001.json (trial number may vary)

npm run run-once -- --mode sfu --n 2 --duration 20 --cap uncapped
```

Puppeteer launches headless Chromium with fake media flags (`--use-fake-device-for-media-stream`, etc.) so you don't need a real mic.

Optional UI for old runs:

```bash
npm run dashboard
npm run dashboard:client   # http://127.0.0.1:5181
```

---

## Experiments

Keep mesh (and for SFU mode: LiveKit + sfu client) up the whole time. We sample getStats every ~2s, throw away the first ~10s, then average.

### Uncapped scaling (N = 2..6)

```bash
npm run matrix -- --dry-run
npm run matrix -- --n 2,3,4,5,6 --modes mesh,sfu --duration 90 --cooldown 15
```

Do three passes if you have time (or re-run `run-once` and let trial numbers bump). Output JSON lands in `results/mesh/` and `results/sfu/`.

### RTT conditions (20 / 100 / 200 ms) — N = 4, 3 runs each

This is the network table in the report (mean ± stdev). Needs Linux:

```bash
# pick your NIC — often eth0 or ens33
sudo bash ./scripts/tc-netem.sh delay eth0 100
npm run run-once -- --mode mesh --n 4 --cap uncapped --duration 60
npm run run-once -- --mode sfu  --n 4 --cap uncapped --duration 60
sudo bash ./scripts/tc-netem.sh clear eth0
```

Repeat for 20, 100, 200 ms, three times each mode. Wait 15–30s between runs so things settle.

Packet loss variant if you prefer that over RTT:

```bash
sudo bash ./scripts/tc-netem.sh loss eth0 2    # also try 0 and 5
npm run run-once -- --mode mesh --n 4 --cap uncapped --duration 60
sudo bash ./scripts/tc-netem.sh clear eth0
```

No `tc`? We shipped `dashboard/client/public/fixtures/summary/network-rtt.csv` and wrote it up in `docs/EXPERIMENTAL_EVALUATION.md`. Swap in live data when you can.

### Uplink caps (where mesh usually dies first)

```bash
sudo ./scripts/tc-uplink.sh apply eth0 1mbit
npm run run-once -- --mode mesh --n 3 --cap 1Mbps --tc-iface eth0 --duration 60
# bump N, try SFU under the same cap
sudo ./scripts/tc-uplink.sh clear eth0
```

Or a small matrix:

```bash
npm run matrix -- --cap 1Mbps --n 3,4,5 --modes mesh,sfu --tc-iface eth0 --duration 60 --cooldown 10
```

Clear the qdisc when you're done (`show` / `clear` helpers are in the same scripts). We treat mesh as failed if mean loss > 5% or the capped peer's uplink sits under `(N−1)×25` kbps; if client CPU is stuck ~90%+, call it CPU-bound and don't overclaim a network result.

---

## Turning runs into tables / plots / report

```bash
npm run summarize      # results/summary/bitrate-vs-n.csv + failure-points.md
npm run plot           # docs/figures/*.svg (also screenshot → PNG for the report)
npm run fill-report    # docs/REPORT.md
npm run verify:phase8  # fixtures + README command check + automation tests
```

Hand-in writeup: `docs/REPORT.md` (screenshots embedded; PDF export optional). Per-condition RTT table: `docs/EXPERIMENTAL_EVALUATION.md`.

We log uplink/downlink from RTP byte deltas, RTT from the selected ICE pair, jitter/loss from inbound-rtp, join time from when remotes hit N−1 and bytes start moving, CPU via pidusage.

---

## Packet capture evidence (deliverable 4)

Saved traces (open in Wireshark):

| File | What |
|------|------|
| `docs/captures/01-mesh-websocket-signaling.pcapng` | Mesh WS `:3000` |
| `docs/captures/02-sfu-http-token.pcapng` | SFU `POST /token` `:3001` |
| `docs/captures/03-mesh-call-signaling-and-udp.pcapng` | Mesh + P2P UDP |
| `docs/captures/04-sfu-livekit-signaling.pcapng` | LiveKit TCP `:7880` |
| `docs/captures/05-sfu-livekit-udp-media.pcapng` | SFU UDP `:7882` |

Annotated Wireshark screenshots + live POC shots: `docs/captures/screenshots/` (`ss-ws-0*.png`, `live-mesh-call.png`, `live-sfu-call.png`, `fig-*-vs-n.png`). Written annotations: Appendix C in `docs/REPORT.md`.

Useful filters: `tcp.port == 3000` · `tcp.port == 3001` · `tcp.port == 7880` · `udp.port == 7882` · `udp.port == 57623 || udp.port == 58785`.

---

## Layout

```
mesh/          signaling + React client
sfu/           token API + LiveKit client
automation/    run-once, matrix, summarize
dashboard/     browse results
scripts/       livekit, tc-uplink, tc-netem, plot, fill-report
docs/          REPORT.md, figures, captures/ (+ screenshots)
results/       your JSON/CSV (empty until you run stuff)
submission/    packaged report + README + summary CSVs
```

---

## Tests

```bash
npm test
npm run test:automation
```

---

## Things that usually break

- Port already in use → change `.env` or kill the old process
- LiveKit fetch errors → bind/node-ip flags (see above)
- Stuck on "connecting" → same room name, wait for ICE, check the console
- Puppeteer can't find Chrome → install Chrome or set `PUPPETEER_EXECUTABLE_PATH`
- Forgot to clear `tc` → next run looks weird; always `clear` after caps/delay

Please don't leave netem/tbf rules on a shared lab machine, and don't crank N with real video on the classroom network unless the TA is fine with it.
