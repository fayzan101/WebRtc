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
        <div className="lobby-mark" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <h1>Mesh Call</h1>
        <p className="lobby-sub">Full-mesh WebRTC group meeting</p>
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
        {busy ? 'Joining…' : 'Join now'}
      </button>
    </section>
  );
}
