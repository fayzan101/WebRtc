#!/usr/bin/env bash
# Generate remaining Project 23 captures: 03 (mesh UDP), 04/05 (LiveKit).
# Usage: sudo ./scripts/capture-remaining.sh
set -u
export PATH="/Users/faizanbasheer/.local/bin:/Users/faizanbasheer/.local/node/bin:/Applications/Docker.app/Contents/Resources/bin:$PATH"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/captures"
cd "$ROOT"
mkdir -p "$OUT/screenshots"
killall tcpdump 2>/dev/null || true
sleep 1

echo "Health:"
curl -sS http://127.0.0.1:3000/health || { echo "Start mesh server first"; exit 1; }
echo
curl -sS -o /dev/null -w 'mesh_ui=%{http_code}\n' http://127.0.0.1:5173/ || true

# --- 03 Mesh signaling + UDP ---
echo "==> 03-mesh-call-signaling-and-udp"
rm -f "$OUT/03-mesh-call-signaling-and-udp.pcapng"
tcpdump -i lo0 -P -n -s 0 -w "$OUT/03-mesh-call-signaling-and-udp.pcapng" 'tcp port 3000 or udp' &
TP=$!
sleep 1

node --input-type=module -e '
import WebSocket from "ws";
async function peer(id){
  const ws=new WebSocket("ws://127.0.0.1:3000/ws");
  await new Promise((ok,err)=>{ws.on("open",ok);ws.on("error",err);});
  ws.send(JSON.stringify({type:"join",roomId:"project23",from:id,payload:{}}));
  return ws;
}
const a=await peer("p1");
const b=await peer("p2");
await new Promise(r=>setTimeout(r,400));
a.send(JSON.stringify({type:"offer",roomId:"project23",from:"p1",to:"p2",payload:{sdp:"v=0"}}));
await new Promise(r=>setTimeout(r,300));
b.send(JSON.stringify({type:"answer",roomId:"project23",from:"p2",to:"p1",payload:{sdp:"v=0"}}));
a.send(JSON.stringify({type:"ice-candidate",roomId:"project23",from:"p1",to:"p2",payload:{candidate:"candidate:1 1 UDP 2122252543 127.0.0.1 54400 typ host",sdpMid:"0",sdpMLineIndex:0}}));
b.send(JSON.stringify({type:"ice-candidate",roomId:"project23",from:"p2",to:"p1",payload:{candidate:"candidate:1 1 UDP 2122252543 127.0.0.1 54401 typ host",sdpMid:"0",sdpMLineIndex:0}}));
await new Promise(r=>setTimeout(r,400));
a.close(); b.close();
console.log("ws peers done");
' || true

echo "mesh run-once (45s max)..."
perl -e 'alarm 45; exec @ARGV' npm run run-once -- --mode mesh --n 2 --duration 8 --cap uncapped \
  > /tmp/cap-mesh-run.log 2>&1 || echo "mesh run-once exit=$?"
sleep 2
kill "$TP" 2>/dev/null || true
wait "$TP" 2>/dev/null || true
ls -la "$OUT/03-mesh-call-signaling-and-udp.pcapng"
tail -20 /tmp/cap-mesh-run.log || true

# --- LiveKit 04/05 ---
open -a Docker 2>/dev/null || true
echo "Waiting for Docker..."
for i in $(seq 1 24); do
  if docker info >/dev/null 2>&1; then echo "docker ok"; break; fi
  sleep 5
done

if docker info >/dev/null 2>&1; then
  if ! curl -sS -m 2 -o /dev/null http://127.0.0.1:7880/; then
    docker rm -f livekit-dev 2>/dev/null || true
    docker run -d --name livekit-dev -p 7880:7880 -p 7881:7881 -p 7882:7882/udp \
      livekit/livekit-server --dev --bind 0.0.0.0 --node-ip 127.0.0.1
    for j in $(seq 1 30); do
      curl -sS -m 1 -o /dev/null http://127.0.0.1:7880/ && break
      sleep 2
    done
  fi
fi

if curl -sS -m 2 -o /dev/null http://127.0.0.1:7880/; then
  echo "==> 04-sfu-livekit-signaling"
  rm -f "$OUT/04-sfu-livekit-signaling.pcapng"
  tcpdump -i lo0 -P -n -s 0 -w "$OUT/04-sfu-livekit-signaling.pcapng" 'tcp port 7880 or tcp port 7881' &
  TP=$!
  sleep 1
  curl -sS http://127.0.0.1:7880/ >/dev/null || true
  curl -sS -X POST http://127.0.0.1:3001/token -H 'Content-Type: application/json' \
    -d '{"roomName":"project23","identity":"p1"}' >/dev/null || true
  perl -e 'alarm 40; exec @ARGV' npm run run-once -- --mode sfu --n 2 --duration 6 --cap uncapped \
    > /tmp/cap-sfu-run.log 2>&1 || true
  sleep 1
  kill "$TP" 2>/dev/null || true
  wait "$TP" 2>/dev/null || true
  ls -la "$OUT/04-sfu-livekit-signaling.pcapng"

  echo "==> 05-sfu-livekit-udp-media"
  rm -f "$OUT/05-sfu-livekit-udp-media.pcapng"
  tcpdump -i lo0 -P -n -s 0 -w "$OUT/05-sfu-livekit-udp-media.pcapng" 'udp port 7882 or udp' &
  TP=$!
  sleep 1
  perl -e 'alarm 45; exec @ARGV' npm run run-once -- --mode sfu --n 2 --duration 8 --cap uncapped \
    > /tmp/cap-sfu-run2.log 2>&1 || true
  sleep 2
  kill "$TP" 2>/dev/null || true
  wait "$TP" 2>/dev/null || true
  ls -la "$OUT/05-sfu-livekit-udp-media.pcapng"
else
  echo "SKIP 04/05: start Docker Desktop, then re-run this script"
fi

OWNER="${SUDO_USER:-faizanbasheer}"
chown -R "$OWNER:staff" "$OUT" 2>/dev/null || true
echo "==== DONE ===="
ls -la "$OUT"/*.pcapng
for f in "$OUT"/0{1,2,3,4,5}*.pcapng; do
  [ -f "$f" ] || continue
  echo -n "$(basename "$f") lines≈ "
  tcpdump -r "$f" -nn 2>/dev/null | wc -l
done
EOF
chmod +x /Users/faizanbasheer/webrtc/scripts/capture-remaining.sh

# Ensure servers still up
curl -sS -m 1 http://127.0.0.1:3000/health >/dev/null || echo NEED_RESTART_MESH
curl -sS -m 1 -o /dev/null http://127.0.0.1:5173/ || echo NEED_RESTART_UI

# Open Terminal for password entry
osascript <<'APPLESCRIPT'
tell application "Terminal"
  activate
  do script "cd /Users/faizanbasheer/webrtc && echo 'Enter password for packet capture…' && sudo ./scripts/capture-remaining.sh; echo; echo 'Finished — press Return'; read"
end tell
APPLESCRIPT

echo "Opened Terminal — enter your macOS password when prompted."
