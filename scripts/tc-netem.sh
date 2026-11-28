#!/usr/bin/env bash
# Inject RTT (delay) or packet loss via Linux tc netem for experimental evaluation.
#
# Usage:
#   sudo ./scripts/tc-netem.sh delay <iface> <rtt_ms>   # e.g. eth0 100  → 50ms each way ≈ 100ms RTT
#   sudo ./scripts/tc-netem.sh loss  <iface> <percent>  # e.g. eth0 2
#   sudo ./scripts/tc-netem.sh clear <iface>
#   ./scripts/tc-netem.sh show <iface>
#
# Notes:
# - delay applies half of the target RTT as one-way delay (delay = RTT/2).
# - clear removes the root qdisc (also clears any tc-uplink.sh TBF).
set -euo pipefail

TC_BIN="${TC_BIN:-tc}"

usage() {
  cat <<'EOF'
Usage:
  tc-netem.sh delay <iface> <rtt_ms>
  tc-netem.sh loss  <iface> <percent>
  tc-netem.sh clear <iface>
  tc-netem.sh show  <iface>

Examples:
  sudo ./scripts/tc-netem.sh delay eth0 20
  sudo ./scripts/tc-netem.sh delay eth0 100
  sudo ./scripts/tc-netem.sh delay eth0 200
  sudo ./scripts/tc-netem.sh loss  eth0 2
  sudo ./scripts/tc-netem.sh clear eth0
EOF
}

run_tc() {
  if [[ "$(id -u)" -eq 0 ]]; then
    "$TC_BIN" "$@"
  elif command -v sudo >/dev/null 2>&1; then
    sudo "$TC_BIN" "$@"
  else
    echo "error: root or sudo required to modify qdisc" >&2
    exit 1
  fi
}

clear_root() {
  local iface="$1"
  run_tc qdisc del dev "$iface" root 2>/dev/null || true
}

cmd="${1:-}"
iface="${2:-}"
arg="${3:-}"

case "$cmd" in
  delay)
    if [[ -z "$iface" || -z "$arg" ]]; then
      usage
      exit 1
    fi
    # One-way delay ≈ target RTT / 2
    half="$(awk -v rtt="$arg" 'BEGIN { printf "%.3f", rtt / 2 }')"
    clear_root "$iface"
    run_tc qdisc add dev "$iface" root netem delay "${half}ms"
    echo "applied netem delay=${half}ms (target RTT≈${arg}ms) on $iface"
    run_tc qdisc show dev "$iface"
    ;;
  loss)
    if [[ -z "$iface" || -z "$arg" ]]; then
      usage
      exit 1
    fi
    clear_root "$iface"
    run_tc qdisc add dev "$iface" root netem loss "${arg}%"
    echo "applied netem loss=${arg}% on $iface"
    run_tc qdisc show dev "$iface"
    ;;
  clear)
    if [[ -z "$iface" ]]; then
      usage
      exit 1
    fi
    clear_root "$iface"
    echo "cleared root qdisc on $iface"
    ;;
  show)
    if [[ -z "$iface" ]]; then
      usage
      exit 1
    fi
    if [[ "$(id -u)" -eq 0 ]] || ! command -v sudo >/dev/null 2>&1; then
      "$TC_BIN" qdisc show dev "$iface"
    else
      "$TC_BIN" qdisc show dev "$iface" 2>/dev/null || sudo "$TC_BIN" qdisc show dev "$iface"
    fi
    ;;
  -h|--help|help|"")
    usage
    ;;
  *)
    echo "error: unknown command: $cmd" >&2
    usage
    exit 1
    ;;
esac
