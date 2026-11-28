import type { CallStatus } from '../lib/types';

type Props = {
  roomId: string;
  peerId: string;
  videoEnabled: boolean;
  status: CallStatus;
  onRoomId: (v: string) => void;
  onPeerId: (v: string) => void;
  onVideoEnabled: (v: boolean) => void;
  onJoin: () => void;
};

const STATUS_LABEL: Record<CallStatus, string> = {
  idle: 'Ready',
  joining: 'Connecting',
  connected: 'In call',
  failed: 'Error',
};

function BrandMark() {
  return (
    <svg className="lobby-mark-svg" viewBox="0 0 64 64" width="56" height="56" aria-hidden>
      <defs>
        <linearGradient id="mark-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7d9b8a" />
          <stop offset="100%" stopColor="#c4a574" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="14" r="5.5" fill="url(#mark-g)" />
      <circle cx="14" cy="42" r="5.5" fill="url(#mark-g)" opacity="0.85" />
      <circle cx="50" cy="42" r="5.5" fill="url(#mark-g)" opacity="0.85" />
      <circle cx="32" cy="50" r="4" fill="url(#mark-g)" opacity="0.55" />
      <path
        d="M32 19.5 L14.8 37.2 M32 19.5 L49.2 37.2 M16.5 42.5 H47.5 M28.5 47.5 L18 43.5 M35.5 47.5 L46 43.5"
        fill="none"
        stroke="url(#mark-g)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function JoinForm({
  roomId,
  peerId,
  videoEnabled,
  status,
  onRoomId,
  onPeerId,
  onVideoEnabled,
  onJoin,
}: Props) {
  const busy = status === 'joining';

  return (
    <section id="session-card" className="lobby-card">
      <div className="lobby-brand">
        <BrandMark />
        <p className="lobby-eyebrow">Project 23</p>
        <h1>Mesh Call</h1>
        <p className="lobby-sub">Peer-to-peer group meetings, measured</p>
      </div>

      <div className="panel-header lobby-status-row">
        <span className="lobby-label">Join a room</span>
        <span
          id="call-status"
          className={`status-pill status-${status}`}
          data-testid="status"
          data-status={status}
          aria-live="polite"
        >
          <span className="status-dot" />
          <span className="status-label">{STATUS_LABEL[status]}</span>
          <span className="status-raw" hidden>
            {status}
          </span>
        </span>
      </div>

      <div className="form-grid">
        <label className="field" htmlFor="room-id">
          <span>Room name</span>
          <div className="input-wrap">
            <input
              id="room-id"
              value={roomId}
              onChange={(e) => onRoomId(e.target.value)}
              placeholder="Enter room name"
              autoComplete="off"
            />
          </div>
        </label>

        <label className="field" htmlFor="peer-id">
          <span>Your name</span>
          <div className="input-wrap">
            <input
              id="peer-id"
              value={peerId}
              onChange={(e) => onPeerId(e.target.value)}
              placeholder="Enter your name"
              autoComplete="off"
            />
          </div>
        </label>
      </div>

      <div className="toggle-row">
        <div>
          <label htmlFor="video-toggle" className="toggle-label">
            Camera
          </label>
          <small className="helper">Optional · 320×240</small>
        </div>
        <button
          type="button"
          id="video-toggle"
          className={`toggle-switch ${videoEnabled ? 'on' : ''}`}
          role="switch"
          aria-checked={videoEnabled}
          aria-label="Enable low-res video 320 by 240"
          onClick={() => onVideoEnabled(!videoEnabled)}
        >
          <span className="toggle-knob" />
        </button>
      </div>

      <button
        type="button"
        id="join-btn"
        className="btn primary lobby-join"
        onClick={onJoin}
        disabled={busy || !roomId.trim() || !peerId.trim()}
      >
        {busy ? 'Joining…' : 'Join meeting'}
      </button>
    </section>
  );
}
