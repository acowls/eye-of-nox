import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { STORY } from '../hunt/story.mjs';

test('the print source and browser story have identical wording', async () => {
  const story = JSON.parse(await readFile(new URL('../hunt/story.json', import.meta.url), 'utf8'));
  assert.deepEqual(STORY, story);
  for (const key of ['start', 'dartboard', 'noticeboard', 'bard_verse', 'bard_reward', 'wordle_reward', 'lock_reward', 'alchemist_reward', 'final']) {
    assert.ok(typeof story[key] === 'string' && story[key].length > 0, `${key} is missing`);
  }
});

test('the complete pack and all six tracking targets exist', async () => {
  const files = [
    '../hunt/print/hunt-pack-a4.pdf', '../hunt/assets/launch-qr.png',
    '../hunt/assets/targets/noticeboard.png', '../hunt/assets/targets/cello.png',
    '../hunt/assets/targets/laundry.png', '../hunt/assets/targets/boardgames.png',
    '../hunt/assets/targets/pottery.png', '../birthday/assets/nox-rune.png',
    '../hunt/assets/targets/hunt.mind', '../hunt/assets/audio/cello-reveal.mp3',
    '../hunt/assets/audio/six-strings-guard.mp3', '../hunt/assets/audio/a-clean-note-rings.mp3',
    '../hunt/assets/audio/stake-your-claim.mp3', '../hunt/assets/audio/another-holds-notes.mp3',
    '../hunt/assets/audio/beneath-the-steps.mp3', '../hunt/assets/audio/a-spinning-wheel.mp3',
    '../hunt/assets/audio/happy-birthday.mp3', '../hunt/assets/audio/four-strings.mp3'
  ];
  await Promise.all(files.map(file => access(new URL(file, import.meta.url))));
});
