#!/usr/bin/env python3
"""Create a short original magical-reveal sound without external assets."""

import math
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DESTINATION = ROOT / 'hunt/assets/audio/reveal.wav'
RATE = 44100
DURATION = 1.45
NOTES = [(0.00, 783.99), (0.11, 1046.50), (0.23, 1567.98)]


def bell(time, start, frequency):
    elapsed = time - start
    if elapsed < 0:
        return 0.0
    attack = min(1.0, elapsed / 0.012)
    decay = math.exp(-3.6 * elapsed)
    phase = 2 * math.pi * frequency * elapsed
    return attack * decay * (math.sin(phase) + 0.22 * math.sin(phase * 2.01))


def main():
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    samples = []
    for index in range(round(RATE * DURATION)):
        time = index / RATE
        sound = sum(bell(time, start, frequency) for start, frequency in NOTES)
        sound += 0.13 * sum(bell(time, start + 0.17, frequency) for start, frequency in NOTES)
        fade = min(1.0, max(0.0, (DURATION - time) / 0.15))
        value = max(-0.95, min(0.95, sound * 0.22 * fade))
        samples.append(struct.pack('<h', round(value * 32767)))
    with wave.open(str(DESTINATION), 'wb') as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(RATE)
        output.writeframes(b''.join(samples))
    print(f'Created {DESTINATION}')


if __name__ == '__main__':
    main()
