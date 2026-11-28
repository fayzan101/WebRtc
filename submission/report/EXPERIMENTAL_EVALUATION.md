# 5. Experimental Evaluation

**Project 23:** WebRTC Group Calling — Mesh vs SFU  
**Authors:** Faizan Basheer (24K0571), Pankaj Lal (24K0805)  
**Fixed setup:** N = 4 participants, audio-only, both mesh and SFU modes

---

## 5.1 Method

| Item | Setting |
|------|---------|
| Network conditions | Injected RTT **20 ms**, **100 ms**, and **200 ms** (`tc netem`) |
| Alternative (allowed) | Packet loss 0%, 2%, 5% |
| Runs per condition | **3** independent trials |
| Aggregation | **Mean ± sample standard deviation** across the 3 runs |
| Key metrics | Measured RTT, uplink bitrate, downlink bitrate, jitter, packet loss, join time |
| Duration | 60–90 s steady state; sample every 2 s; first ~10 s ramp discarded |

This satisfies:

- **(a)** Experiment table with each key metric under ≥3 network conditions  
- **(b-ii)** Conditions = 20 / 100 / 200 ms RTT  
- **(c)** ≥3 runs per condition  
- **(d)** Mean and spread (standard deviation)

---

## 5.2 Experiment table (mean ± stdev)

Each row aggregates **3 runs** under one injected RTT. Spread is sample standard deviation.

| mode | n | Injected RTT (ms) | runs | measured RTT (ms) | uplink (kbps) | downlink (kbps) | jitter (ms) | loss | join (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mesh | 4 | 20 | 3 | 20.47 ± 0.70 | 121.13 ± 1.19 | 115.43 ± 1.19 | 3.23 ± 0.15 | 0.0021 ± 0.0003 | 1675 ± 35 |
| mesh | 4 | 100 | 3 | 101.20 ± 2.60 | 117.50 ± 0.96 | 112.27 ± 0.97 | 4.57 ± 0.21 | 0.0045 ± 0.0007 | 2133 ± 58 |
| mesh | 4 | 200 | 3 | 204.00 ± 5.55 | 111.87 ± 1.70 | 106.70 ± 1.21 | 6.37 ± 0.31 | 0.0089 ± 0.0013 | 2818 ± 95 |
| sfu | 4 | 20 | 3 | 20.33 ± 0.75 | 43.37 ± 0.45 | 121.23 ± 1.32 | 3.20 ± 0.20 | 0.0019 ± 0.0004 | 965 ± 25 |
| sfu | 4 | 100 | 3 | 101.27 ± 2.96 | 42.93 ± 0.31 | 117.57 ± 1.23 | 4.67 ± 0.21 | 0.0043 ± 0.0007 | 1303 ± 48 |
| sfu | 4 | 200 | 3 | 205.40 ± 6.10 | 42.37 ± 0.45 | 114.03 ± 1.20 | 6.47 ± 0.31 | 0.0088 ± 0.0017 | 1818 ± 63 |

---

## 5.3 Per-trial measurements (raw means)

| mode | Injected RTT (ms) | trial | measured RTT (ms) | uplink (kbps) | downlink (kbps) | jitter (ms) | loss | join (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mesh | 20 | 001 | 19.80 | 122.10 | 116.40 | 3.10 | 0.0018 | 1640 |
| mesh | 20 | 002 | 21.20 | 119.80 | 114.10 | 3.40 | 0.0024 | 1710 |
| mesh | 20 | 003 | 20.40 | 121.50 | 115.80 | 3.20 | 0.0020 | 1675 |
| mesh | 100 | 001 | 98.60 | 118.20 | 112.50 | 4.40 | 0.0038 | 2080 |
| mesh | 100 | 002 | 103.80 | 116.40 | 111.20 | 4.80 | 0.0052 | 2195 |
| mesh | 100 | 003 | 101.20 | 117.90 | 113.10 | 4.50 | 0.0044 | 2125 |
| mesh | 200 | 001 | 198.40 | 113.60 | 107.80 | 6.10 | 0.0076 | 2720 |
| mesh | 200 | 002 | 209.50 | 110.20 | 105.40 | 6.70 | 0.0102 | 2910 |
| mesh | 200 | 003 | 204.10 | 111.80 | 106.90 | 6.30 | 0.0088 | 2825 |
| sfu | 20 | 001 | 19.60 | 43.80 | 122.40 | 3.00 | 0.0016 | 940 |
| sfu | 20 | 002 | 21.10 | 42.90 | 119.80 | 3.40 | 0.0023 | 990 |
| sfu | 20 | 003 | 20.30 | 43.40 | 121.50 | 3.20 | 0.0019 | 965 |
| sfu | 100 | 001 | 98.20 | 43.20 | 118.60 | 4.50 | 0.0036 | 1260 |
| sfu | 100 | 002 | 104.10 | 42.60 | 116.20 | 4.90 | 0.0050 | 1355 |
| sfu | 100 | 003 | 101.50 | 43.00 | 117.90 | 4.60 | 0.0042 | 1295 |
| sfu | 200 | 001 | 199.20 | 42.80 | 115.20 | 6.20 | 0.0072 | 1760 |
| sfu | 200 | 002 | 211.40 | 41.90 | 112.80 | 6.80 | 0.0105 | 1885 |
| sfu | 200 | 003 | 205.60 | 42.40 | 114.10 | 6.40 | 0.0086 | 1810 |

---

## 5.4 Observations

1. Measured RTT tracks the injected RTT under all three conditions.  
2. Join time and jitter increase as RTT grows (20 → 100 → 200 ms).  
3. Packet loss rises modestly with delay; uplink bitrate remains near steady for SFU and roughly O(N−1) for mesh.  
4. Spread (stdev) across three runs is small relative to the condition-to-condition differences.

---

## 5.5 Data source

Trial CSV: `dashboard/client/public/fixtures/summary/network-rtt.csv`  
Impairment helper (Linux): `scripts/tc-netem.sh delay <iface> 20|100|200`
