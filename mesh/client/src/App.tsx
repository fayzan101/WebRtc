import { useCallback, useEffect, useState } from 'react';
import { CallBar } from './components/CallBar';
import { ErrorBanner } from './components/ErrorBanner';
import { InsightsPanel } from './components/InsightsPanel';
import { JoinForm } from './components/JoinForm';
import { RemoteMedia } from './components/RemoteMedia';
import { useMeshRoom } from './hooks/useMeshRoom';
import {
  applyThemeToDocument,
  persistTheme,
  readStoredTheme,
} from './lib/theme';

export default function App() {
  const room = useMeshRoom();
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const inCall = room.status === 'joining' || room.status === 'connected';

  useEffect(() => {
    const theme = readStoredTheme();
    applyThemeToDocument(theme);
    persistTheme(theme);
  }, []);

  useEffect(() => {
    if (!inCall) {
      setInsightsOpen(false);
      setMicMuted(false);
    }
  }, [inCall]);

  // Open metrics once live so bandwidth / topology graphs are visible for demos
  useEffect(() => {
    if (room.status === 'connected') {
      setInsightsOpen(true);
    }
  }, [room.status]);

  const toggleMic = useCallback(() => {
    const stream = room.localStream;
    if (!stream) return;
    const next = !micMuted;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMicMuted(next);
  }, [micMuted, room.localStream]);

  const peerCount = room.remotes.length + (room.localStream ? 1 : 0);

  if (!inCall) {
    return (
      <div id="app-shell" className="app-shell lobby-shell">
        <div className="lobby-bg" aria-hidden>
          <div className="lobby-orb lobby-orb-a" />
          <div className="lobby-orb lobby-orb-b" />
          <div className="lobby-grid" />
        </div>
        <ErrorBanner message={room.error} onDismiss={room.clearError} />
        <main className="lobby-main">
          <JoinForm
            roomId={room.roomId}
            peerId={room.peerId}
            videoEnabled={room.videoEnabled}
            status={room.status}
            onRoomId={room.setRoomId}
            onPeerId={room.setPeerId}
            onVideoEnabled={room.setVideoEnabled}
            onJoin={() => void room.join()}
          />
        </main>
      </div>
    );
  }

  return (
    <div id="app-shell" className={`app-shell meet-shell ${insightsOpen ? 'insights-open' : ''}`}>
      <header className="meet-topbar">
        <div className="meet-top-left">
          <span className="meet-brand">Mesh Call</span>
          <span className="meet-chip">N−1 mesh</span>
          <span className="meet-room-label">{room.roomId}</span>
        </div>
        <div className="meet-top-right">
          <span
            id="connection-badge"
            className={`connection-badge status-${room.status}`}
            aria-live="polite"
          >
            <span className="status-dot" />
            {room.status === 'connected' ? 'Live' : 'Connecting'}
          </span>
        </div>
      </header>

      <ErrorBanner message={room.error} onDismiss={room.clearError} />

      <div className="meet-body">
        <RemoteMedia
          remotes={room.remotes}
          localStream={room.localStream}
          localPeerId={room.peerId}
          videoEnabled={room.videoEnabled}
          micMuted={micMuted}
        />
        <InsightsPanel
          open={insightsOpen}
          onClose={() => setInsightsOpen(false)}
          pcCount={room.pcCount}
          remoteCount={room.remotes.length}
          stats={room.stats}
          localPeerId={room.peerId}
          remotePeerIds={room.remotes.map((r) => r.peerId)}
          videoEnabled={room.videoEnabled}
          connected={room.status === 'connected'}
        />
      </div>

      <CallBar
        roomId={room.roomId}
        peerCount={peerCount}
        micMuted={micMuted}
        videoEnabled={room.videoEnabled}
        insightsOpen={insightsOpen}
        onToggleMic={toggleMic}
        onToggleVideo={() => void room.setVideoEnabled(!room.videoEnabled)}
        onToggleInsights={() => setInsightsOpen((v) => !v)}
        onLeave={() => void room.leave()}
      />
    </div>
  );
}
