import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { words } from '../words.js';
import { englishClips } from '../audio/english-clips.js';
import { levels, sizes, modes, deal, conflictKeys, newRound, flip, settle, getBest, saveBest } from '../game.js';

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

test('vocabulary is complete and illustrated assets and English audio are bundled', () => {
  assert.equal(new Set(words.map((word) => word.id)).size, 192);
  assert.equal(new Set(words.map((word) => word.zh)).size, 192);
  for (const level of levels) assert.equal(words.filter((word) => word.level === level).length, 64);
  for (const word of words) {
    assert.match(word.zh, /^\p{Script=Han}{1,2}$/u);
    assert.ok(word.py && word.en && word.category && word.ageBand);
    if (word.image?.startsWith('@')) {
      assert.ok(existsSync(new URL('../art/' + word.image.slice(1) + '.svg', import.meta.url)), word.id);
    }
    assert.ok(englishClips[word.id]?.[1] > 0, word.id);
  }
  assert.ok(statSync(new URL('../audio/english.mp3', import.meta.url)).size > 0);
  assert.equal(words.find((word) => word.id === 'triangle').zh, '三角');
});

for (let mask = 1; mask < 8; mask++) {
  const enabled = levels.filter((_, index) => mask & (1 << index));
  for (const mode of modes) {
    for (const size of sizes) {
      test(enabled.join(' + ') + ' · ' + mode + ' · ' + size + '×' + size, () => {
        for (let seed = 1; seed <= 100; seed++) {
          const board = deal(words, { enabled, mode, size }, seeded(seed));
          const pairs = Map.groupBy(board, (card) => card.word.id);
          const keys = new Set();
          assert.equal(board.length, size * size);
          assert.equal(pairs.size, size * size / 2);
          for (const [first, second, extra] of pairs.values()) {
            assert.ok(first && second && !extra);
            assert.ok(enabled.includes(first.word.level));
            const expected = { english: ['en', 'picture'], hanzi: ['picture', 'zh'], pinyin: ['py', 'zh'] };
            assert.deepEqual([first.kind, second.kind].sort(), expected[mode]);
            if (mode !== 'pinyin') assert.ok(first.word.image);
            for (const key of conflictKeys(first.word, mode)) {
              assert.ok(!keys.has(key), key);
              keys.add(key);
            }
          }
        }
      });
    }
  }
}

test('dealer backtracks past an early choice that conflicts with two necessary pairs', () => {
  const synthetic = Array.from({ length: 9 }, (_, i) => ({
    id: String(i), en: 'word ' + i, zh: '字' + i, py: 'pinyin ' + i, level: levels[0],
    image: 'image ' + i, conflicts: i === 0 ? ['A', 'B'] : i === 1 ? ['A'] : i === 2 ? ['B'] : [],
  }));
  const board = deal(synthetic, { enabled: [levels[0]], mode: 'english', size: 4 }, () => .999);
  assert.ok(board.every(({ word }) => word.id !== '0'));
});

function playCards(ids, multiplayer, starter = 0) {
  return newRound(ids.map((id) => ({ word: { id }, kind: 'picture', state: 'down' })), multiplayer, starter);
}

test('two cards may be flipped, rapid taps are ignored, and matched cards stay matched', () => {
  const round = playCards([1, 2, 1, 2], false);
  assert.ok(flip(round, 0));
  assert.equal(flip(round, 0), null);
  assert.equal(round.turns, 0);
  assert.ok(flip(round, 1));
  assert.equal(round.pending, 'miss');
  assert.equal(flip(round, 2), null);
  assert.equal(round.turns, 1);
  assert.equal(settle(round), false);
  assert.equal(round.cards[0].state, 'down');
  flip(round, 0);
  flip(round, 2);
  assert.equal(settle(round), true);
  assert.equal(round.cards.length, 4);
  assert.equal(round.cards[0].state, 'matched');
  assert.equal(round.cards[2].state, 'matched');
  assert.equal(flip(round, 0), null);
  assert.equal(round.turns, 2);
  flip(round, 1);
  flip(round, 3);
  settle(round);
  assert.ok(round.finished);
  assert.equal(round.turns, 3);
});

test('multiplayer awards an extra turn for a match, passes on a miss and allows a draw', () => {
  const round = playCards([1, 1, 2, 2, 3, 3, 4, 4], true, 1);
  const pair = (left, right) => { flip(round, left); flip(round, right); settle(round); };
  pair(0, 1);
  assert.equal(round.player, 1);
  pair(2, 4);
  assert.equal(round.player, 0);
  pair(2, 3);
  pair(4, 5);
  pair(6, 7);
  assert.deepEqual(round.scores, [3, 1]);
  assert.ok(round.finished);
  const draw = playCards([1, 1, 2, 2, 3, 3, 4, 4], true);
  for (const [a, b] of [[0, 1], [2, 3], [4, 6], [4, 5], [6, 7]]) {
    flip(draw, a); flip(draw, b); settle(draw);
  }
  assert.ok(draw.finished);
  assert.deepEqual(draw.scores, [2, 2]);
  assert.equal(newRound([], true, 1 - draw.starter).player, 1);
});

test('solo best keeps the lowest turn count and is keyed by settings', () => {
  const data = new Map();
  const storage = { getItem: data.get.bind(data), setItem: data.set.bind(data) };
  const settings = { size: 4, mode: 'hanzi', enabled: ['Primary', 'Nursery'] };
  assert.equal(getBest(storage, settings), null);
  assert.equal(saveBest(storage, settings, 19), true);
  assert.equal(saveBest(storage, settings, 20), false);
  assert.equal(saveBest(storage, settings, 13), true);
  assert.equal(getBest({ ...storage }, { ...settings, enabled: ['Nursery', 'Primary'] }), 13);
  assert.equal(getBest(storage, { ...settings, size: 8 }), null);
  assert.equal(getBest(storage, { ...settings, mode: 'english' }), null);
  assert.equal(getBest(storage, { ...settings, enabled: ['Primary'] }), null);
});
