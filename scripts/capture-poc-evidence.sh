#!/usr/bin/env bash
# Capture Project 23 key protocol exchanges as .pcapng (needs root for BPF).
# Usage: sudo ./scripts/capture-poc-evidence.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/captures"
mkdir -p "$OUT/screenshots"
IFACE="${CAPTURE_IFACE:-lo0}"
export PATH="/Users/faizanbasheer/.local/bin:/Users/faizanbasheer/.local/node/bin:$PATH"

cap() {
  local name="$1" filter="$2" secs="$3"
  local file="$OUT/${name}.pcapng"
  echo "==> $name  filter=($filter)  ${secs}s → $file"
  tcpdump -i "$IFACE" -P -n -s 0 -w "$file" $filter &
  local pid=$!
  sleep "$secs"
  kill "$pid" >/dev/null 2>&1 || true
  wait "$pid" >/dev/null 2>&1 || true
  ls -la "$file" || true
}

echo "Capturing on $IFACE"

# 1 Mesh WebSocket
(
  sleep 1
  node --input-type=module -e '
import WebSocket from "ws";
const ws=new WebSocket("ws://127.0.0.1:3000/ws");
await new Promise((ok,err)=>{ws.on("open",ok);ws.on("error",err);});
ws.send(JSON.stringify({type:"join",roomId:"project23",from:"p1",payload:{}}));
await new Promise(r=>setTimeout(r,400));
ws.close();
' || true
) &
cap "01-mesh-websocket-signaling" "tcp port 3000" 6

# 2 SFU token
(
  sleep 1
  curl -sS -X POST http://127.0.0.1:3001/token -H 'Content-Type: application/json' \
    -d '{"roomName":"project23","identity":"p1"}' >/dev/null || true
) &
cap "02-sfu-http-token" "tcp port 3001" 5

# 3 Mesh call (signaling + UDP media) — requires Vite :5173
if curl -sS -m 1 -o /dev/null http://127.0.0.1:5173/; then
  (
    sleep 2
    cd "$ROOT" && npm run run-once -- --mode mesh --n 2 --duration 10 --cap uncapped || true
  ) &
  cap "03-mesh-call-signaling-and-udp" "tcp port 3000 or udp" 20
else
  echo "Skip 03: start npm run mesh:client first"
fi

# 4–5 LiveKit
if curl -sS -m 1 -o /dev/null http://127.0.0.1:7880/; then
  ( sleep 1; curl -sS http://127.0.0.1:7880/ >/dev/null || true ) &
  cap "04-sfu-livekit-signaling" "tcp port 7880 or tcp port 7881" 6
  if curl -sS -m 1 -o /dev/null http://127.0.0.1:5174/; then
    (
      sleep 2
      cd "$ROOT" && npm run run-once -- --mode sfu --n 2 --duration 8 --cap uncapped || true
    ) &
    cap "05-sfu-livekit-udp-media" "udp port 7882 or udp" 16
  else
    echo "Skip 05: start npm run sfu:client"
  fi
else
  echo "Skip 04/05: start Docker + npm run livekit"
fi

chown "${SUDO_USER:-faizanbasheer}:staff" "$OUT"/*.pcapng 2>/dev/null || true
echo "Done:"
ls -la "$OUT"/*.pcapng 2>/dev/null || true
