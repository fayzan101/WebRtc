/** Deterministic accent hue for a peer id (avoids flat grey tiles). */
export function peerHue(peerId: string): number {
  let h = 0;
  for (let i = 0; i < peerId.length; i += 1) {
    h = (h * 33 + peerId.charCodeAt(i)) % 360;
  }
  // Bias toward cool/teal/amber — skip muddy greens
  return (h % 280) + 10;
}

export function peerGradient(peerId: string): string {
  const h = peerHue(peerId);
  return `radial-gradient(ellipse 75% 65% at 50% 32%, hsla(${h}, 42%, 46%, 0.42), transparent 68%),
    linear-gradient(165deg, hsl(${h}, 28%, 16%) 0%, #0b0d11 72%)`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
