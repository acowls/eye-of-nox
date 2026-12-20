export const SEQUENCE = Object.freeze(['E', 'G', 'B']);

/** Advance by pitch class. A new first note can restart the sequence. */
export function advanceSequence(progress, pitchClass) {
  if (!Number.isInteger(progress) || progress < 0 || progress > SEQUENCE.length) throw new Error('Invalid sequence progress');
  if (progress === SEQUENCE.length) return { progress, outcome: 'complete' };
  if (pitchClass === SEQUENCE[progress]) {
    const next = progress + 1;
    return { progress: next, outcome: next === SEQUENCE.length ? 'complete' : 'correct' };
  }
  if (pitchClass === SEQUENCE[0]) return { progress: 1, outcome: 'restart' };
  return { progress: 0, outcome: 'wrong' };
}

/** Converts stable pitch-class observations into distinct note-on events. */
export class StableNoteGate {
  constructor({ stableMs = 120, releaseMs = 180, cooldownMs = 160 } = {}) {
    this.stableMs = stableMs;
    this.releaseMs = releaseMs;
    this.cooldownMs = cooldownMs;
    this.reset();
  }

  reset(waitForSilence = false) {
    this.candidate = null;
    this.candidateSince = 0;
    this.active = null;
    this.lastSoundAt = null;
    this.lastEventAt = -Infinity;
    this.waitForSilence = waitForSilence;
    this.silenceSince = null;
  }

  observe(pitchClass, now) {
    if (this.waitForSilence) {
      if (pitchClass) {
        this.silenceSince = null;
      } else {
        if (this.silenceSince === null) this.silenceSince = now;
        if (now - this.silenceSince >= this.releaseMs) this.waitForSilence = false;
      }
      return null;
    }
    if (!pitchClass) {
      this.candidate = null;
      if (this.active && this.lastSoundAt !== null && now - this.lastSoundAt >= this.releaseMs) this.active = null;
      return null;
    }
    this.lastSoundAt = now;
    if (pitchClass !== this.candidate) {
      this.candidate = pitchClass;
      this.candidateSince = now;
    }
    if (pitchClass === this.active || now - this.candidateSince < this.stableMs || now - this.lastEventAt < this.cooldownMs) return null;
    this.active = pitchClass;
    this.lastEventAt = now;
    return pitchClass;
  }
}
