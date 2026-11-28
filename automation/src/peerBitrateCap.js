/**
 * Application-layer uplink cap for one peer via window.__applyUplinkCapBps
 * (RTCRtpSender maxBitrate). Used when Linux `tc` is unavailable (macOS)
 * or as a precise single-peer complement to NIC shaping.
 */

/**
 * @param {string} cap uncapped|1Mbps|5Mbps
 * @returns {number|null} bits per second
 */
export function capToBitsPerSecond(cap) {
  if (cap === '1Mbps') return 1_000_000;
  if (cap === '5Mbps') return 5_000_000;
  if (cap === 'uncapped') return null;
  throw new Error(`Unsupported cap: ${cap}`);
}

/**
 * @param {{
 *   pages: Array<{ peerId: string, page: import('puppeteer').Page }>,
 *   cappedPeerId: string,
 *   cap: string,
 * }} opts
 */
export async function applyPeerUplinkCapIfNeeded(opts) {
  const { pages, cappedPeerId, cap } = opts;
  const bps = capToBitsPerSecond(cap);
  if (bps == null) {
    return { applied: false, note: '' };
  }
  const target = pages.find((p) => p.peerId === cappedPeerId) ?? pages[0];
  if (!target) {
    return { applied: false, note: 'no capped peer page' };
  }

  let last = { applied: false, senderCount: 0, updated: 0, perSenderBps: 0 };
  for (let i = 0; i < 10; i += 1) {
    last = await target.page.evaluate(async (budget) => {
      const fn = window.__applyUplinkCapBps;
      if (typeof fn !== 'function') {
        return { applied: false, senderCount: 0, updated: 0, perSenderBps: 0 };
      }
      return fn(budget);
    }, bps);
    if (last.applied) break;
    await new Promise((r) => setTimeout(r, 500));
  }

  const note = last.applied
    ? `app-layer uplink cap ${cap} on ${target.peerId} ` +
      `(${last.updated}/${last.senderCount} senders @ ${last.perSenderBps} bps each; ` +
      `macOS/no-tc single-peer equivalent)`
    : `app-layer uplink cap ${cap} on ${cappedPeerId} not applied (no senders)`;

  return { applied: Boolean(last.applied), note, detail: last };
}
