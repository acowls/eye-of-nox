// Answers are deliberately curated and recognisable; guesses can be any word
// in the separate five-letter dictionary, not just these themed answers.
export const SOLUTIONS = Object.freeze([
  'SPELL', 'DRUID', 'ROGUE', 'SWORD', 'WITCH', 'MAGIC', 'MIMIC', 'TROLL',
  'QUEST', 'RAVEN', 'GIANT', 'GHOST', 'CHARM', 'ELDER', 'RUNES', 'THIEF',
  'SPARK', 'FLAME', 'WANDS', 'STAFF', 'SHARD', 'CURSE', 'FAIRY', 'ANGEL',
  'ELVES', 'RITES', 'BLESS', 'ARMOR', 'TORCH', 'SCOUT', 'SLIME', 'BEAST',
  'NYMPH', 'PIXIE', 'GNOME', 'DWARF', 'DRAKE', 'HYDRA', 'FABLE', 'HEXES',
  'FANGS', 'OGRES', 'VAULT', 'MIGHT', 'MAGES', 'CLOAK', 'TOTEM', 'SMOKE',
  'TOWER', 'CROWN', 'TITAN', 'HARPY', 'SWAMP', 'STORM', 'FROST', 'CRYPT',
  'CHANT', 'STEEL', 'BLADE', 'PRISM', 'NIGHT', 'MOONS', 'STARS', 'CHAIN',
  'STONE', 'JEWEL', 'SKULL', 'FAITH', 'EVOKE', 'GRAVE', 'TOMBS', 'MYTHS',
  'SPIRE', 'SPEAR', 'ANVIL', 'LEAFY', 'SHINE', 'SNAKE', 'MOUNT', 'HASTE'
]);

/** Score exact matches first, then spend the remaining letters left-to-right. */
export function scoreGuess(answer, guess) {
  if (!/^[A-Z]{5}$/.test(answer) || !/^[A-Z]{5}$/.test(guess)) {
    throw new Error('Answer and guess must be five uppercase letters');
  }
  const result = Array(5).fill('absent');
  const remaining = Object.create(null);
  for (let i = 0; i < 5; i += 1) {
    if (guess[i] === answer[i]) {
      result[i] = 'correct';
    } else {
      remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < 5; i += 1) {
    if (result[i] !== 'correct' && remaining[guess[i]] > 0) {
      result[i] = 'present';
      remaining[guess[i]] -= 1;
    }
  }
  return result;
}

export function chooseWord(previous = '', random = Math.random) {
  const choices = SOLUTIONS.filter((word) => word !== previous);
  return choices[Math.floor(random() * choices.length)];
}
