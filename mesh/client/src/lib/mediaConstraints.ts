/** Clean capture constraints for group voice (reduce echo / room noise). */
export const CLEAN_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

export function buildMediaConstraints(wantVideo: boolean): MediaStreamConstraints {
  return {
    audio: CLEAN_AUDIO_CONSTRAINTS,
    video: wantVideo
      ? { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15 } }
      : false,
  };
}

/**
 * Local preview must never play mic audio back into speakers — that causes
 * feedback / "background" echo in multi-tab demos on one laptop.
 */
export function shouldMuteLocalPlayback(isLocal: boolean): boolean {
  return isLocal;
}
