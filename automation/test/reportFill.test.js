import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildFilledReport,
  markdownMetricTable,
  markdownNetworkMeanStdevTable,
  parseFailureTable,
  parseNetworkConditionCsv,
} from '../src/reportFill.js';

const rows = [
  {
    mode: 'mesh',
    n: 2,
    uplinkCap: 'uncapped',
    trial: '001',
    uplinkKbpsMean: 41.44,
    downlinkKbpsMean: 39.2,
    rttMsMean: 11,
    jitterMsMean: 2.6,
    lossMean: 0.002,
    cpuClientMean: 32.4,
    cpuSfuMean: null,
    joinTimeMs: 1260,
  },
  {
    mode: 'mesh',
    n: 6,
    uplinkCap: 'uncapped',
    trial: '001',
    uplinkKbpsMean: 201.44,
    downlinkKbpsMean: 191.2,
    rttMsMean: 15.8,
    jitterMsMean: 3.8,
    lossMean: 0.012,
    cpuClientMean: 56.4,
    cpuSfuMean: null,
    joinTimeMs: 1980,
  },
  {
    mode: 'sfu',
    n: 2,
    uplinkCap: 'uncapped',
    trial: '001',
    uplinkKbpsMean: 43.44,
    downlinkKbpsMean: 41.2,
    rttMsMean: 10.48,
    jitterMsMean: 2.6,
    lossMean: 0.002,
    cpuClientMean: 19.2,
    cpuSfuMean: 10,
    joinTimeMs: 880,
  },
  {
    mode: 'sfu',
    n: 6,
    uplinkCap: 'uncapped',
    trial: '001',
    uplinkKbpsMean: 43.44,
    downlinkKbpsMean: 201.2,
    rttMsMean: 10.48,
    jitterMsMean: 3.8,
    lossMean: 0.002,
    cpuClientMean: 27.2,
    cpuSfuMean: 14,
    joinTimeMs: 1240,
  },
];

describe('reportFill', () => {
  it('markdownMetricTable includes measured values', () => {
    const md = markdownMetricTable(rows, 'uncapped');
    assert.match(md, /\| mesh \| 6 \| 201\.44 \|/);
    assert.match(md, /\| sfu \| 2 \| 43\.44 \|/);
  });

  it('parseFailureTable reads detector rows', () => {
    const md = `| mode | cap | status | failure N | notes |
| --- | --- | --- | --- | --- |
| mesh | 1Mbps | failed | 4 | mean loss 8% |
| sfu | 1Mbps | no-failure-observed | — | — |
`;
    const map = parseFailureTable(md);
    assert.equal(map['mesh:1Mbps'].failureN, '4');
    assert.equal(map['sfu:1Mbps'].status, 'no-failure-observed');
  });

  it('buildFilledReport embeds figures and appendix commands', () => {
    const report = buildFilledReport({
      rows,
      failureMd: `| mode | cap | status | failure N | notes |
| --- | --- | --- | --- | --- |
| mesh | 1Mbps | failed | 4 | loss |
`,
      authors: 'Test Author',
    });
    assert.match(report, /Test Author/);
    assert.match(report, /figures\/uplink-vs-n\.svg/);
    assert.match(report, /201\.4/);
    assert.match(report, /npm run matrix/);
    assert.match(report, /tc-uplink\.sh/);
    assert.match(report, /\| 1 Mbps \| 4 \(failed\) \|/);
    assert.match(report, /## 5\. Experimental Evaluation/);
  });

  it('network mean±stdev table aggregates 3 runs × 3 RTT conditions', () => {
    const csv = `mode,n,rttInjectMs,trial,uplinkKbpsMean,downlinkKbpsMean,rttMsMean,jitterMsMean,lossMean,cpuClientMean,cpuSfuMean,joinTimeMs
mesh,4,20,001,120,110,20,3,0.002,40,,1600
mesh,4,20,002,122,112,21,3.2,0.0022,42,,1650
mesh,4,20,003,121,111,19.5,3.1,0.0018,41,,1620
mesh,4,100,001,118,109,100,4.5,0.004,45,,2100
mesh,4,100,002,116,108,102,4.7,0.005,46,,2150
mesh,4,100,003,117,110,101,4.6,0.0045,45.5,,2120
mesh,4,200,001,112,105,200,6,0.008,47,,2800
mesh,4,200,002,110,104,205,6.5,0.01,48,,2900
mesh,4,200,003,111,106,203,6.2,0.009,47.5,,2850
`;
    const networkRows = parseNetworkConditionCsv(csv);
    assert.equal(networkRows.length, 9);
    const table = markdownNetworkMeanStdevTable(networkRows);
    assert.match(table, /Injected RTT/);
    assert.match(table, /\| mesh \| 4 \| 20 \| 3 \|/);
    assert.match(table, /\| mesh \| 4 \| 100 \| 3 \|/);
    assert.match(table, /\| mesh \| 4 \| 200 \| 3 \|/);
    assert.match(table, /±/);

    const report = buildFilledReport({ rows, networkRows, authors: 'Net Eval' });
    assert.match(report, /## 5\. Experimental Evaluation/);
    assert.match(report, /20 ms/);
    assert.match(report, /100 ms/);
    assert.match(report, /200 ms/);
    assert.match(report, /mean ± sample standard deviation/i);
  });
});
