// The 250 agreed fantasy words are the answer pool and the flourish list.
// Guesses can also be any word in the separate five-letter dictionary.
export const SOLUTIONS = Object.freeze([
  'DRUID', 'ROGUE', 'WITCH', 'MAGES', 'SAGES', 'BARDS', 'DWARF', 'GNOME', 'ELVES', 'PIXIE',
  'FAIRY', 'NYMPH', 'THIEF', 'SCOUT', 'GUARD', 'QUEEN', 'KINGS', 'KNAVE', 'NOBLE', 'DEITY',
  'GIANT', 'OGRES', 'TROLL', 'GHOUL', 'HARPY', 'HYDRA', 'MIMIC', 'DRAKE', 'FIEND', 'DEMON',
  'DEVIL', 'ANGEL', 'GHOST', 'SLIME', 'BEAST', 'SNAKE', 'RAVEN', 'SIREN', 'TITAN', 'MUMMY',
  'FAUNS', 'GOLEM', 'COBRA', 'ADDER', 'BOARS', 'HORSE', 'VIPER', 'SATYR', 'EAGLE', 'DRYAD',
  'SPELL', 'MAGIC', 'CHARM', 'CURSE', 'BLESS', 'HEXES', 'RITES', 'SIGIL', 'RUNES', 'WARDS',
  'FLAME', 'FROST', 'STORM', 'BLINK', 'HASTE', 'SLEEP', 'LIGHT', 'BLAZE', 'SHAPE', 'SPARK',
  'SMOKE', 'CHANT', 'EERIE', 'DREAM', 'SHINE', 'GLOOM', 'MISTY', 'GLYPH', 'AURAS', 'FAITH',
  'WANDS', 'STAFF', 'TOTEM', 'SHARD', 'TONIC', 'FLASK', 'PRISM', 'JEWEL', 'RINGS', 'BOOKS',
  'SWORD', 'BLADE', 'SPEAR', 'ARROW', 'BOLTS', 'ARMOR', 'CHAIN', 'HELMS', 'CLOAK', 'BOOTS',
  'BELTS', 'COINS', 'CHEST', 'TORCH', 'LANCE', 'PLATE', 'STEEL', 'TUNIC', 'PICKS', 'ROPES',
  'KNIFE', 'FLAIL', 'SLING', 'WHIPS', 'DARTS', 'QUILL', 'DRUMS', 'LUTES', 'HARPS', 'POUCH',
  'CRYPT', 'GRAVE', 'TOMBS', 'VAULT', 'RUINS', 'CAVES', 'LAIRS', 'GROVE', 'WOODS', 'SWAMP',
  'RIVER', 'OCEAN', 'BEACH', 'CREEK', 'FJORD', 'MOUNT', 'RIDGE', 'PEAKS', 'HILLS', 'VALES',
  'GLADE', 'MOORS', 'DUNES', 'WELLS', 'PATHS', 'ROADS', 'SHORE', 'FORTS', 'KEEPS', 'REALM',
  'WORLD', 'DEPTH', 'SPIRE', 'TOWER', 'BRINK', 'ISLES', 'GATES', 'PORTS', 'MINES', 'HAVEN',
  'QUEST', 'PARTY', 'ENEMY', 'LEVEL', 'ROLLS', 'DODGE', 'STEAL', 'SNEAK', 'FIGHT', 'TRACK',
  'TRAPS', 'SCORE', 'HEALS', 'ALERT', 'OATHS', 'FABLE', 'TALES', 'OMENS', 'FATES', 'LUCKY',
  'COVEN', 'MYTHS', 'STORY', 'CHASE', 'TREKS', 'BRAVE', 'VALOR', 'HONOR', 'LOYAL', 'RALLY',
  'POWER', 'MIGHT', 'GRACE', 'VIGOR', 'GLORY', 'SWIFT', 'WISER', 'CRAFT', 'NERVE', 'HEART',
  'BLOOD', 'BONES', 'SKULL', 'FANGS', 'TEETH', 'CLAWS', 'SCALE', 'VENOM', 'TOXIN', 'SCARS',
  'MOONS', 'STARS', 'NIGHT', 'STONE', 'EARTH', 'WATER', 'WINDS', 'CLOUD', 'ROOTS', 'THORN',
  'EMBER', 'ASHES', 'SOLAR', 'LUNAR', 'MISTS', 'SHADE', 'DUSKY', 'DAWNS', 'COMET', 'SKIES',
  'SPORE', 'HERBS', 'PETAL', 'IVORY', 'LOTUS', 'VINES', 'TREES', 'OAKEN', 'BRIAR', 'FERNS',
  'RUNIC', 'ANVIL', 'FORGE', 'METAL', 'BRASS', 'PEARL', 'OPALS', 'AGATE', 'TOPAZ', 'AMBER'
]);

const fantasyWords = new Set(SOLUTIONS);

export function isFantasyWord(word) {
  return fantasyWords.has(word);
}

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
