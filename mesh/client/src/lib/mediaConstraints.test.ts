import { describe, expect, it } from 'vitest';
import {
  CLEAN_AUDIO_CONSTRAINTS,
  buildMediaConstraints,
  shouldMuteLocalPlayback,
} from './mediaConstraints';

describe('voice capture constraints', () => {
  it('enables echo cancellation, noise suppression, and AGC', () => {
    expect(CLEAN_AUDIO_CONSTRAINTS.echoCancellation).toBe(true);
    expect(CLEAN_AUDIO_CONSTRAINTS.noiseSuppression).toBe(true);
    expect(CLEAN_AUDIO_CONSTRAINTS.autoGainControl).toBe(true);
  });

  it('requests clean audio without video by default', () => {
    const c = buildMediaConstraints(false);
    expect(c.audio).toEqual(CLEAN_AUDIO_CONSTRAINTS);
    expect(c.video).toBe(false);
  });

  it('keeps clean audio when low-res video is enabled', () => {
    const c = buildMediaConstraints(true);
    expect(c.audio).toEqual(CLEAN_AUDIO_CONSTRAINTS);
    expect(c.video).toMatchObject({
      width: { ideal: 320 },
      height: { ideal: 240 },
    });
  });
});

describe('local playback mute (echo prevention)', () => {
  it('mutes local tile so mic is not played back into speakers', () => {
    expect(shouldMuteLocalPlayback(true)).toBe(true);
  });

  it('does not mute remote participants', () => {
    expect(shouldMuteLocalPlayback(false)).toBe(false);
  });
});
