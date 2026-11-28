#!/usr/bin/env bash
# Start POC servers (if needed) and run uncapped + capped matrices, then summarize/plot/fill-report.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PUPPETEER_EXECUTABLE_PATH="${PUPPETEER_EXECUTABLE_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

log() { echo "[exp $(date +%H:%M:%S)] $*"; }

ensure_up() {
  local ok=1
  for u in \
    http://127.0.0.1:3000/health \
    http://127.0.0.1:3001/health \
    http://127.0.0.1:5173/ \
    http://127.0.0.1:5174/ \
    http://127.0.0.1:7880/
  do
    curl -sf -o /dev/null "$u" || ok=0
  done
  if [[ "$ok" == 1 ]]; then return 0; fi

  log "starting servers…"
  nohup npm run mesh >/tmp/exp-mesh.log 2>&1 &
  nohup npm run mesh:client >/tmp/exp-mesh-client.log 2>&1 &
  nohup npm run sfu >/tmp/exp-sfu.log 2>&1 &
  nohup npm run sfu:client >/tmp/exp-sfu-client.log 2>&1 &
  if ! curl -sf -o /dev/null http://127.0.0.1:7880/; then
    nohup npm run livekit >/tmp/exp-livekit.log 2>&1 &
  fi
  for i in $(seq 1 60); do
    ok=1
    for u in \
      http://127.0.0.1:3000/health \
      http://127.0.0.1:3001/health \
      http://127.0.0.1:5173/ \
      http://127.0.0.1:5174/
    do
      curl -sf -o /dev/null "$u" || ok=0
    done
    if [[ "$ok" == 1 ]]; then
      log "servers ready"
      return 0
    fi
    sleep 0.5
  done
  log "server start failed"
  tail -20 /tmp/exp-*.log || true
  exit 1
}

DURATION="${DURATION:-30}"
COOLDOWN="${COOLDOWN:-5}"
TIMEOUT="${TIMEOUT:-120000}"
export RESULTS_DIR="${RESULTS_DIR:-$ROOT/results}"

ensure_up

log "smoke mesh n=2 → $RESULTS_DIR"
npm run run-once -- --mode mesh --n 2 --duration 15 --cap uncapped --timeout "$TIMEOUT" --out "$RESULTS_DIR"

ensure_up
log "UNCAPPED matrix N=2..6 mesh,sfu duration=${DURATION}s"
npm run matrix -- \
  --modes mesh,sfu \
  --n 2,3,4,5,6 \
  --trials 1 \
  --cap uncapped \
  --duration "$DURATION" \
  --cooldown "$COOLDOWN" \
  --timeout "$TIMEOUT" \
  --out "$RESULTS_DIR"

ensure_up
log "1Mbps capped matrix (app-layer + video)"
npm run matrix -- \
  --modes mesh,sfu \
  --n 2,3,4,5,6 \
  --trials 1 \
  --cap 1Mbps \
  --duration "$DURATION" \
  --cooldown "$COOLDOWN" \
  --timeout "$TIMEOUT" \
  --out "$RESULTS_DIR"

ensure_up
log "5Mbps capped matrix (app-layer + video)"
npm run matrix -- \
  --modes mesh,sfu \
  --n 2,3,4,5,6 \
  --trials 1 \
  --cap 5Mbps \
  --duration "$DURATION" \
  --cooldown "$COOLDOWN" \
  --timeout "$TIMEOUT" \
  --out "$RESULTS_DIR"

log "summarize / plot / fill-report"
npm run summarize
npm run plot
npm run fill-report

log "done"
ls -la results/mesh results/sfu results/summary || true
wc -l results/summary/bitrate-vs-n.csv results/summary/failure-points.md || true
