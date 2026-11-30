export const levels = ['Nursery', 'Kindergarten', 'Primary'];
export const modes = ['english', 'hanzi', 'pinyin'];
export const sizes = [4, 6, 8];

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

const key = (value) => value.normalize('NFC').toLowerCase().replace(/[\s\p{P}]/gu, '');

export function conflictKeys(word, mode) {
  const meaning = word.conflicts.map((group) => 'meaning:' + group);
  const english = 'english:' + key(word.en);
  const hanzi = 'hanzi:' + key(word.zh);
  const pinyin = 'pinyin:' + key(word.py);
  if (mode === 'pinyin') return [hanzi, pinyin, ...meaning];
  return [mode === 'english' ? english : hanzi, 'picture:' + word.image, ...meaning];
}

export function deal(words, { size, mode, enabled }, random = Math.random) {
  const pairCount = size * size / 2;
  const candidates = shuffle(words.filter((word) =>
    enabled.includes(word.level) && (mode === 'pinyin' || word.image)), random)
    .map((word) => ({ word, keys: conflictKeys(word, mode) }));
  const chosen = [];

  // Search a randomized order. If a choice blocks a full board, try the next choice.
  function select(options) {
    if (chosen.length === pairCount) return true;
    const last = options.length - (pairCount - chosen.length);
    for (let index = 0; index <= last; index++) {
      const candidate = options[index];
      chosen.push(candidate.word);
      const remaining = options.slice(index + 1).filter(({ keys }) =>
        !keys.some((item) => candidate.keys.includes(item)));
      if (select(remaining)) return true;
      chosen.pop();
    }
    return false;
  }

  if (!select(candidates)) throw new Error('A full conflict-free board could not be dealt.');
  const kinds = { english: ['en', 'picture'], hanzi: ['zh', 'picture'], pinyin: ['zh', 'py'] };
  return shuffle(chosen.flatMap((word) => kinds[mode].map((kind) =>
    ({ word, kind, state: 'down' }))), random);
}

export function newRound(cards, multiplayer, starter = 0) {
  return { cards, multiplayer, starter, player: starter, scores: [0, 0], turns: 0,
    picked: [], pairs: 0, pending: null, finished: false };
}

export function flip(round, index) {
  const card = round.cards[index];
  if (!card || card.state !== 'down' || round.pending || round.finished) return null;
  card.state = 'up';
  round.picked.push(index);
  if (round.picked.length === 2) {
    round.turns++;
    const [first, second] = round.picked.map((position) => round.cards[position]);
    round.pending = first.word.id === second.word.id ? 'match' : 'miss';
  }
  return card;
}

export function settle(round) {
  if (!round.pending) return false;
  const match = round.pending === 'match';
  for (const index of round.picked) round.cards[index].state = match ? 'cleared' : 'down';
  round.pending = null;
  round.picked = [];
  if (match) {
    round.scores[round.player]++;
    round.pairs++;
    round.finished = round.pairs * 2 === round.cards.length;
  } else if (round.multiplayer) {
    round.player = 1 - round.player;
  }
  return match;
}

export function bestKey({size, mode, enabled}) {
  return 'gigaflip.best.' + [size, mode, ...levels.filter((level) => enabled.includes(level))].join('.');
}

export function getBest(storage, settings) {
  try {
    const turns = Number(storage.getItem(bestKey(settings)));
    return Number.isInteger(turns) && turns > 0 ? turns : null;
  } catch {
    return null;
  }
}

export function saveBest(storage, settings, turns) {
  const previous = getBest(storage, settings);
  if (previous !== null && previous <= turns) return false;
  try {
    storage.setItem(bestKey(settings), String(turns));
    return true;
  } catch {
    return false;
  }
}
