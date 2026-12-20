// A lightweight monophonic pitch estimator for microphone frames. It uses
// YIN's cumulative mean-normalised difference and parabolic interpolation.
// The input graph applies a low-pass filter before the estimator downsamples.
export const PITCH_RANGES = Object.freeze({
  focused: Object.freeze({ min: 150, max: 350 }),
  wide: Object.freeze({ min: 75, max: 1350 })
});

const NOTE_NAMES = Object.freeze(['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']);
const ANALYSIS_MIN_HZ = 55;
const ANALYSIS_MAX_HZ = 2000;
const MIN_RMS = 0.006;
const YIN_THRESHOLD = 0.15;

// Once the coarse detector has found a period, refine it at the original
// sample rate. This reduces tuning-meter error on higher guitar frets without
// paying for a full-rate search across the whole frequency range.
function refineFrequency(samples, sampleRate, estimate) {
  const center = Math.round(sampleRate / estimate);
  const first = Math.max(2, center - 2);
  const last = Math.min(center + 2, Math.floor(samples.length / 2) - 2);
  const compareLength = Math.min(4096, samples.length - last - 2);
  if (first >= last || compareLength < 128) return estimate;
  const differences = new Float64Array(last + 2);
  for (let lag = first - 1; lag <= last + 1; lag += 1) {
    let difference = 0;
    for (let i = 0; i < compareLength; i += 1) {
      const delta = samples[i] - samples[i + lag];
      difference += delta * delta;
    }
    differences[lag] = difference;
  }
  let best = first;
  for (let lag = first + 1; lag <= last; lag += 1) {
    if (differences[lag] < differences[best]) best = lag;
  }
  if (best === first || best === last) return estimate;
  const left = differences[best - 1];
  const middle = differences[best];
  const right = differences[best + 1];
  const denominator = left - 2 * middle + right;
  const offset = denominator ? Math.max(-1, Math.min(1, 0.5 * (left - right) / denominator)) : 0;
  const refined = sampleRate / (best + offset);
  return Number.isFinite(refined) ? refined : estimate;
}

/** Returns a single estimated frequency and clarity, or null for silence/noise. */
export function detectPitch(samples, sampleRate) {
  if (!samples || samples.length < 256 || !Number.isFinite(sampleRate) || sampleRate <= 0) return null;
  const step = Math.max(1, Math.round(sampleRate / 12000));
  const length = Math.floor(samples.length / step);
  const rate = sampleRate / step;
  const data = new Float32Array(length);
  let sum = 0;
  for (let i = 0; i < length; i += 1) {
    data[i] = samples[i * step];
    sum += data[i];
  }
  const mean = sum / length;
  let energy = 0;
  for (let i = 0; i < length; i += 1) energy += (data[i] - mean) ** 2;
  const rms = Math.sqrt(energy / length);
  if (!Number.isFinite(rms) || rms < MIN_RMS) return null;

  const maxLag = Math.min(Math.ceil(rate / ANALYSIS_MIN_HZ) + 1, Math.floor(length / 2) - 1);
  const compareLength = length - maxLag - 1;
  if (maxLag < 4 || compareLength < 128) return null;
  const normalised = new Float32Array(maxLag + 1);
  normalised[0] = 1;
  let cumulative = 0;
  for (let lag = 1; lag <= maxLag; lag += 1) {
    let difference = 0;
    for (let i = 0; i < compareLength; i += 1) {
      const delta = data[i] - data[i + lag];
      difference += delta * delta;
    }
    cumulative += difference;
    normalised[lag] = cumulative > 0 ? difference * lag / cumulative : 1;
  }

  let bestLag = -1;
  // Search globally first, then apply the selected range separately. This
  // avoids treating an out-of-range note as an in-range subharmonic.
  for (let lag = 2; lag < maxLag; lag += 1) {
    if (normalised[lag] < YIN_THRESHOLD) {
      while (lag + 1 <= maxLag && normalised[lag + 1] < normalised[lag]) lag += 1;
      bestLag = lag;
      break;
    }
  }
  if (bestLag < 0 || bestLag >= maxLag) return null;
  const left = normalised[bestLag - 1];
  const middle = normalised[bestLag];
  const right = normalised[bestLag + 1];
  const denominator = left - 2 * middle + right;
  const offset = denominator ? Math.max(-1, Math.min(1, 0.5 * (left - right) / denominator)) : 0;
  const frequency = refineFrequency(samples, sampleRate, rate / (bestLag + offset));
  if (!Number.isFinite(frequency) || frequency < ANALYSIS_MIN_HZ || frequency > ANALYSIS_MAX_HZ) return null;
  return { frequency, clarity: Math.max(0, Math.min(1, 1 - middle)), rms };
}

/** Maps a frequency to equal-tempered pitch using A4 = 440 Hz. */
export function frequencyToNote(frequency) {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const midiFloat = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(midiFloat);
  const pitchClass = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { pitchClass, octave, name: `${pitchClass}${octave}`, cents: Math.round((midiFloat - midi) * 100), frequency };
}

export function isInRange(frequency, mode) {
  const range = PITCH_RANGES[mode];
  return Boolean(range && Number.isFinite(frequency) && frequency >= range.min && frequency <= range.max);
}
