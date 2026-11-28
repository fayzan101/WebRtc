#!/usr/bin/env bash
# Single-shell: keep servers alive for the whole experiment session.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PUPPETEER_EXECUTABLE_PATH="${PUPPETEER_EXECUTABLE_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
RESULTS="$ROOT/results"
DURATION="${DURATION:-25}"
COOLDOWN="${COOLDOWN:-3}"
TIMEOUT="${TIMEOUT:-90000}"

log() { echo "[exp $(date +%H:%M:%S)] $*"; }

cleanup() {
  log "stopping servers…"
  kill $MESH_PID $MESHC_PID $SFU_PID $SFUC_PID 2>/dev/null || true
}
trap cleanup EXIT

docker start livekit-dev >/dev/null 2>&1 || \
  docker run -d --name livekit-dev \
    -p 7880:7880 -p 7881:7881 -p 7882:7882/udp \
    livekit/livekit-server --dev --bind 0.0.0.0 --node-ip 127.0.0.1 >/dev/null

npm run mesh >/tmp/exp-mesh.log 2>&1 & MESH_PID=$!
npm run mesh:client >/tmp/exp-mesh-client.log 2>&1 & MESHC_PID=$!
npm run sfu >/tmp/exp-sfu.log 2>&1 & SFU_PID=$!
npm run sfu:client >/tmp/exp-sfu-client.log 2>&1 & SFUC_PID=$!

for i in $(seq 1 60); do
  ok=1
  for u in \
    http://127.0.0.1:7880/ \
    http://127.0.0.1:3000/health \
    http://127.0.0.1:5173/ \
    http://127.0.0.1:3001/health \
    http://127.0.0.1:5174/
  do
    curl -sf -o /dev/null "$u" || ok=0
  done
  if [[ "$ok" == 1 ]]; then log "servers ready"; break; fi
  sleep 0.4
done

log "SFU join probe"
if ! node scripts/debug-sfu-join.mjs > /tmp/sfu-join-ok.log 2>&1; then
  log "SFU probe script error"; tail -20 /tmp/sfu-join-ok.log || true
fi
if grep -q WAIT_OK /tmp/sfu-join-ok.log; then
  log "SFU join OK — running SFU uncapped + capped matrices"
  npm run matrix -- --modes sfu --n 2,3,4,5,6 --trials 1 --cap uncapped \
    --duration "$DURATION" --cooldown "$COOLDOWN" --timeout "$TIMEOUT" --out "$RESULTS" || true
  npm run matrix -- --modes mesh,sfu --n 2,3,4,5,6 --trials 1 --cap 1Mbps \
    --duration "$DURATION" --cooldown "$COOLDOWN" --timeout "$TIMEOUT" --out "$RESULTS" || true
  npm run matrix -- --modes mesh,sfu --n 2,3,4,5,6 --trials 1 --cap 5Mbps \
    --duration "$DURATION" --cooldown "$COOLDOWN" --timeout "$TIMEOUT" --out "$RESULTS" || true
else
  log "SFU join not OK — mesh capped only"; tail -15 /tmp/sfu-join-ok.log || true
  # re-check mesh still up
  curl -sf -o /dev/null http://127.0.0.1:5173/ || { npm run mesh:client >/tmp/exp-mesh-client.log 2>&1 & MESHC_PID=$!; sleep 2; }
  curl -sf -o /dev/null http://127.0.0.1:3000/health || { npm run mesh >/tmp/exp-mesh.log 2>&1 & MESH_PID=$!; sleep 1; }
  npm run matrix -- --modes mesh --n 2,3,4,5,6 --trials 1 --cap 1Mbps \
    --duration "$DURATION" --cooldown "$COOLDOWN" --timeout "$TIMEOUT" --out "$RESULTS" || true
  npm run matrix -- --modes mesh --n 2,3,4,5,6 --trials 1 --cap 5Mbps \
    --duration "$DURATION" --cooldown "$COOLDOWN" --timeout "$TIMEOUT" --out "$RESULTS" || true
fi

log "summarize / plot / fill-report"
npm run summarize || true
npm run plot || true
npm run fill-report || true

log "artifact counts"
ls "$RESULTS/mesh" | wc -l
ls "$RESULTS/sfu" | wc -l
ls "$RESULTS/summary" || true
head -30 "$RESULTS/summary/bitrate-vs-n.csv" 2>/dev/null || true
head -50 "$RESULTS/summary/failure-points.md" 2>/dev/null || true
log "done"
