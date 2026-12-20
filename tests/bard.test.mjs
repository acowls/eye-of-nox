import test from 'node:test';
import assert from 'node:assert/strict';
import { detectPitch, frequencyToNote, isInRange } from '../bard/pitch-core.mjs';
import { advanceSequence, SEQUENCE, StableNoteGate } from '../bard/sequence-core.mjs';

function tone(frequency, sampleRate, { amplitude = 0.35, harmonics = [1], decay = 0, noise = 0 } = {}) {
  let seed = 1234567;
  return Float32Array.from({ length: 8192 }, (_, index) => {
    const time = index / sampleRate;
    const wave = harmonics.reduce((total, strength, harmonic) =>
      total + strength * Math.sin(2 * Math.PI * frequency * (harmonic + 1) * time), 0);
    seed = (1664525 * seed + 1013904223) >>> 0;
    return amplitude * wave * Math.exp(-decay * time) + noise * (seed / 0xffffffff * 2 - 1);
  });
}

function centsBetween(actual, expected) {
  return Math.abs(1200 * Math.log2(actual / expected));
}

// A damped noise loop approximates a plucked string. The low-pass response
// mirrors the browser's prefilter before the detector downsamples the frame.
function pluckedString(frequency, sampleRate, seed) {
  const period = Math.round(sampleRate / frequency + 0.5);
  const ring = Float32Array.from({ length: period }, () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return (seed / 0xffffffff * 2 - 1) * 0.7;
  });
  const mean = ring.reduce((sum, value) => sum + value, 0) / period;
  for (let i = 0; i < period; i += 1) ring[i] -= mean;
  const frame = new Float32Array(8192);
  let index = 0;
  for (let i = 0; i < frame.length; i += 1) {
    frame[i] = ring[index];
    ring[index] = 0.996 * (ring[index] + ring[(index + 1) % period]) / 2;
    index = (index + 1) % period;
  }
  const angle = 2 * Math.PI * Math.min(4000, sampleRate * 0.45) / sampleRate;
  const alpha = Math.sin(angle) / (2 * Math.SQRT1_2);
  const cosine = Math.cos(angle);
  const b0 = (1 - cosine) / 2;
  const b1 = 1 - cosine;
  const b2 = b0;
  const a0 = 1 + alpha;
  const a1 = -2 * cosine;
  const a2 = 1 - alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return Float32Array.from(frame, (value) => {
    const output = (b0 * value + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = value; y2 = y1; y1 = output;
    return output;
  });
}

test('detects single notes across both guitar ranges at 44.1, 48 and 96 kHz', () => {
  for (const sampleRate of [44100, 48000, 96000]) {
    for (const [name, frequency] of [
      ['E2', 82.4069], ['G2', 97.9989], ['B2', 123.4708], ['E3', 164.8138], ['G3', 195.9977], ['B3', 246.9417],
      ['E4', 329.6276], ['G4', 391.9954], ['B4', 493.8833], ['E5', 659.2551], ['G5', 783.9909], ['B5', 987.7666], ['E6', 1318.5102]
    ]) {
      const result = detectPitch(tone(frequency, sampleRate), sampleRate);
      assert.ok(result, `${name} at ${sampleRate} Hz was not detected`);
      assert.equal(frequencyToNote(result.frequency).name, name);
      assert.ok(centsBetween(result.frequency, frequency) < 20, `${name} was too far out: ${result.frequency}`);
    }
  }
});

test('recognises a decaying harmonic-rich string without promoting its octave', () => {
  for (const frequency of [82.4069, 164.8138, 195.9977, 246.9417]) {
    const result = detectPitch(tone(frequency, 48000, { harmonics: [0.55, 0.85, 0.35], decay: 2, noise: 0.008 }), 48000);
    assert.ok(result);
    assert.ok(centsBetween(result.frequency, frequency) < 20, `Wrong octave or pitch: ${result.frequency}`);
  }
});

test('recognises synthetic plucked-string tones through the audio prefilter', () => {
  for (const [name, frequency] of [
    ['E2', 82.4069], ['E3', 164.8138], ['G3', 195.9977], ['B3', 246.9417],
    ['E4', 329.6276], ['G4', 391.9954], ['B4', 493.8833], ['E6', 1318.5102]
  ]) {
    for (const seed of [321, 642, 963, 1284]) {
      const result = detectPitch(pluckedString(frequency, 48000, seed), 48000);
      assert.ok(result, `${name} was not detected`);
      assert.equal(frequencyToNote(result.frequency).name, name);
      assert.ok(centsBetween(result.frequency, frequency) < 35, `${name} was too far out: ${result.frequency}`);
    }
  }
});

test('silence, constant input and nonperiodic noise do not become notes', () => {
  assert.equal(detectPitch(new Float32Array(8192), 48000), null);
  assert.equal(detectPitch(new Float32Array(8192).fill(0.2), 48000), null);
  assert.equal(detectPitch(tone(164.81, 48000, { amplitude: 0, noise: 0.2 }), 48000), null);
});

test('shows accurate note names and tuning offsets', () => {
  assert.equal(frequencyToNote(440).name, 'A4');
  assert.equal(frequencyToNote(164.8138).name, 'E3');
  assert.equal(frequencyToNote(195.9977).name, 'G3');
  assert.equal(frequencyToNote(246.9417).name, 'B3');
  assert.equal(frequencyToNote(440 * 2 ** (20 / 1200)).cents, 20);
  assert.equal(frequencyToNote(440 * 2 ** (-20 / 1200)).cents, -20);
  assert.equal(frequencyToNote(0), null);
});

test('refines the tuning display accurately at higher frets', () => {
  for (const sampleRate of [44100, 48000]) {
    for (const frequency of [493.8833, 987.7666, 1318.5102]) {
      const result = detectPitch(tone(frequency, sampleRate, { harmonics: [0.65, 0.25, 0.10] }), sampleRate);
      assert.ok(result);
      assert.ok(centsBetween(result.frequency, frequency) < 2, `Tuning error at ${frequency} Hz: ${result.frequency}`);
    }
  }
});

test('focused mode does not mistake out-of-range notes for in-range harmonics', () => {
  for (const frequency of [82.4069, 391.9954, 493.8833]) {
    const result = detectPitch(tone(frequency, 48000), 48000);
    assert.ok(result);
    assert.equal(isInRange(result.frequency, 'focused'), false);
    assert.equal(isInRange(result.frequency, 'wide'), true);
  }
  for (const frequency of [164.8138, 195.9977, 246.9417, 329.6276]) assert.equal(isInRange(frequency, 'focused'), true);
  assert.equal(isInRange(150, 'focused'), true);
  assert.equal(isInRange(350, 'focused'), true);
  assert.equal(isInRange(75, 'wide'), true);
  assert.equal(isInRange(1350, 'wide'), true);
  assert.equal(isInRange(1400, 'wide'), false);
  assert.equal(isInRange(200, 'unknown'), false);
});

test('the seal accepts E, G, B and resets on a wrong note', () => {
  assert.deepEqual(SEQUENCE, ['E', 'G', 'B']);
  assert.deepEqual(advanceSequence(0, 'E'), { progress: 1, outcome: 'correct' });
  assert.deepEqual(advanceSequence(1, 'G'), { progress: 2, outcome: 'correct' });
  assert.deepEqual(advanceSequence(2, 'B'), { progress: 3, outcome: 'complete' });
  assert.deepEqual(advanceSequence(2, 'D'), { progress: 0, outcome: 'wrong' });
  assert.deepEqual(advanceSequence(1, 'E'), { progress: 1, outcome: 'restart' });
  assert.throws(() => advanceSequence(4, 'E'), /Invalid/);
});

test('stable notes trigger once, tolerate flicker and can retrigger after silence', () => {
  const gate = new StableNoteGate();
  assert.equal(gate.observe('E', 0), null);
  assert.equal(gate.observe('E', 60), null);
  assert.equal(gate.observe('E', 120), 'E');
  assert.equal(gate.observe('E', 400), null);
  assert.equal(gate.observe(null, 460), null);
  assert.equal(gate.observe('E', 500), null);
  assert.equal(gate.observe('G', 600), null);
  assert.equal(gate.observe('G', 720), 'G');
  assert.equal(gate.observe(null, 800), null);
  assert.equal(gate.observe(null, 900), null);
  assert.equal(gate.observe('G', 920), null);
  assert.equal(gate.observe('G', 1040), 'G');
});

test('changing ranges waits for silence before accepting another note', () => {
  const gate = new StableNoteGate();
  gate.reset(true);
  assert.equal(gate.observe('E', 0), null);
  assert.equal(gate.observe('E', 300), null);
  assert.equal(gate.observe(null, 400), null);
  assert.equal(gate.observe(null, 580), null);
  assert.equal(gate.observe('G', 600), null);
  assert.equal(gate.observe('G', 720), 'G');
});
