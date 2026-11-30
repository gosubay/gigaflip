import { words } from './words.js?v=20261130';
import { levels, deal, newRound, flip, settle, getBest, saveBest } from './game.js?v=matched-cards-1';
import { Speech } from './speech.js?v=music-1';
import { Music } from './music.js?v=home-music-1';
import { Effects } from './effects.js';
import { renderPicture } from './pictures.js';
import { renderWordList, stopWordList } from './word-list.js?v=music-1';

const copy = {
  en: {
    title: 'GigaFlip Memory Game', subtitle: 'Flip the cards. Find the pairs!',
    players: 'Players', solo: 'Solo', duo: 'Two players', board: 'Board size',
    pairs: (n) => n + ' pairs', pairing: 'Match by', english: 'English ↔ Picture',
    hanzi: 'Hanzi ↔ Picture', pinyin: 'Hanzi ↔ Pinyin', vocabulary: 'Vocabulary',
    level: { Nursery: 'Nursery', Kindergarten: 'Kindergarten', Primary: 'Primary' },
    aloud: 'Read aloud', play: 'Let’s play', back: 'Setup', turns: 'Turns',
    found: 'Pairs', best: 'Best', player: (n) => 'Player ' + n,
    whose: (n) => 'Player ' + n + '’s turn', ready: 'Flip any two cards.',
    again: 'A match! Go again.', match: 'You found a pair!', miss: 'Try another pair!',
    noAudio: 'No local voice is available for this language.',
    card: (n) => 'Card ' + n, hidden: 'face down', matched: 'matched', grid: 'Memory cards',
    rematch: 'Play again', win: (n) => 'Player ' + n + ' wins!', draw: 'It’s a tie!',
    done: 'You found them all!', summary: (n) => 'Turns used · ' + n,
    record: 'New personal best!', unavailable: 'This deck could not be dealt. Try another selection.',
    oneLevel: 'Keep at least one vocabulary level on.',
    audioSettings: 'Audio settings', gameSounds: 'Game sounds', cardSounds: 'Card sounds',
    bgm: 'BGM', backgroundMusic: 'Background music', on: 'on', off: 'off',
  },
  zh: {
    title: '巨翻｜汉字配对翻翻乐', subtitle: '翻翻卡片，找出配对！',
    players: '玩家人数', solo: '单人', duo: '双人', board: '棋盘大小',
    pairs: (n) => n + ' 对', pairing: '配对方式', english: '英文 ↔ 图片',
    hanzi: '汉字 ↔ 图片', pinyin: '汉字 ↔ 拼音', vocabulary: '词汇等级',
    level: { Nursery: '幼儿班', Kindergarten: '幼儿园', Primary: '小学' },
    aloud: '朗读', play: '开始玩', back: '设置', turns: '回合', found: '已配对', best: '最佳',
    player: (n) => '玩家 ' + n, whose: (n) => '轮到玩家 ' + n, ready: '任意翻开两张卡片。',
    again: '配对成功，再翻一次！', match: '你找到了一对！', miss: '再试一对吧！',
    noAudio: '此语言暂无可用的本机语音。',
    card: (n) => '卡片 ' + n, hidden: '盖着', matched: '已配对', grid: '配对卡片',
    rematch: '再玩一局', win: (n) => '玩家 ' + n + ' 赢了！', draw: '平局！',
    done: '你把卡片都配对了！', summary: (n) => '共用 ' + n + ' 回合',
    record: '个人新纪录！', unavailable: '无法发牌，请试试其他选项。',
    oneLevel: '请至少选择一个词汇等级。',
    audioSettings: '音频设置', gameSounds: '游戏音效', cardSounds: '卡片音效',
    bgm: '背景音乐', backgroundMusic: '背景音乐', on: '开', off: '关',
  },
};

const $ = (id) => document.getElementById(id);
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
function preference(key) { try { return storage?.getItem(key); } catch { return null; } }
let locale = preference('gigaflip.locale') === 'zh' ? 'zh' : 'en';
const music = new Music(preference('gigaflip.music') !== 'false');
const effects = new Effects(
  preference('gigaflip.gameSounds') !== 'false',
  preference('gigaflip.cardSounds') === 'true',
);
const onSpeaking = (active) => music.setDucked(active);
let settings = { size: 4, mode: 'hanzi', enabled: [...levels], multiplayer: false };
let readAloud = preference('gigaflip.speech') === 'true';
let round;
let resolveTimer;
let reviewTimer;
let feedback = 'ready';
let record = false;
const speech = new Speech(() => {
  if (round) $('feedback').textContent = copy[locale].noAudio;
}, onSpeaking);
const t = () => copy[locale];

function remember(key, value) {
  try { storage?.setItem(key, value); } catch { /* Private browsing can disable storage. */ }
}

function renderAudioControls() {
  const text = t();
  $('audio-controls').setAttribute('aria-label', text.audioSettings);
  for (const [id, label, enabled] of [
    ['game-sounds', text.gameSounds, effects.enabled.game],
    ['card-sounds', text.cardSounds, effects.enabled.card],
    ['music', text.bgm, music.enabled],
  ]) {
    const button = $(id);
    button.textContent = label + ' ' + (enabled ? text.on : text.off);
    button.setAttribute('aria-label', id === 'music' ? text.backgroundMusic : label);
    button.setAttribute('aria-pressed', String(enabled));
  }
}

$('music').addEventListener('click', () => {
  music.setEnabled(!music.enabled);
  remember('gigaflip.music', String(music.enabled));
  renderAudioControls();
});

for (const [channel, key] of [['game', 'gameSounds'], ['card', 'cardSounds']]) {
  $(channel + '-sounds').addEventListener('click', () => {
    effects.setEnabled(channel, !effects.enabled[channel]);
    remember('gigaflip.' + key, String(effects.enabled[channel]));
    renderAudioControls();
  });
}

function soundLabel() {
  return (readAloud ? '◖)) ' : '◖× ') + t().aloud;
}

function toggleSpeech() {
  readAloud = !readAloud;
  remember('gigaflip.speech', String(readAloud));
  if (readAloud) speech.prepare(settings.mode === 'english' ? 'en' : 'zh');
  else speech.stop();
}

function radio(name, value, label, selected, detail = '') {
  return `<label class="choice"><input type="radio" name="${name}" value="${value}" ${selected ? 'checked' : ''}>
    <span>${label}${detail ? `<small>${detail}</small>` : ''}</span></label>`;
}

function renderSetup() {
  const text = t();
  $('title').textContent = text.title;
  $('subtitle').textContent = text.subtitle;
  $('play-form').innerHTML = `
    <fieldset><legend>${text.players}</legend><div class="choices two">
      ${radio('players', 'solo', text.solo, !settings.multiplayer)}
      ${radio('players', 'duo', text.duo, settings.multiplayer)}
    </div></fieldset>
    <fieldset><legend>${text.board}</legend><div class="choices three">
      ${[4, 6, 8].map((size) => radio('size', size, size + ' × ' + size, size === settings.size, text.pairs(size * size / 2))).join('')}
    </div></fieldset>
    <fieldset><legend>${text.pairing}</legend><div class="choices three pairing">
      ${['hanzi', 'english', 'pinyin'].map((mode) => radio('mode', mode, text[mode], mode === settings.mode)).join('')}
    </div></fieldset>
    <fieldset><legend>${text.vocabulary}</legend><div class="choices three vocab">
      ${levels.map((level) => `<label class="choice"><input type="checkbox" name="level" aria-label="${level}" value="${level}" ${settings.enabled.includes(level) ? 'checked' : ''}>
        <span>${level}${locale === 'zh' ? `<small aria-hidden="true">${text.level[level]}</small>` : ''}</span></label>`).join('')}
    </div></fieldset>
    <p id="setup-error" class="setup-error" role="status" hidden></p>
    <div class="setup-actions">
      <button id="setup-speech" class="sound" type="button" aria-pressed="${readAloud}">${soundLabel()}</button>
      <button class="primary" type="submit">${text.play} <span aria-hidden="true">↗</span></button>
    </div>`;
  $('setup-speech').addEventListener('click', () => {
    toggleSpeech();
    renderSound();
  });
}

$('play-form').addEventListener('change', (event) => {
  const form = new FormData(event.currentTarget);
  const enabled = form.getAll('level');
  $('setup-error').hidden = true;
  if (!enabled.length) {
    event.target.checked = true;
    $('setup-error').textContent = t().oneLevel;
    $('setup-error').hidden = false;
    return;
  }
  settings = { size: Number(form.get('size')), mode: form.get('mode'), enabled,
    multiplayer: form.get('players') === 'duo' };
});

$('play-form').addEventListener('submit', (event) => {
  event.preventDefault();
  start(0);
});

function renderSound() {
  for (const id of ['setup-speech', 'game-speech']) {
    const button = $(id);
    if (!button) continue;
    button.textContent = soundLabel();
    button.setAttribute('aria-pressed', String(readAloud));
  }
}

function start(starter) {
  if (readAloud) speech.prepare(settings.mode === 'english' ? 'en' : 'zh');
  let cards;
  try {
    cards = deal(words, settings);
  } catch (error) {
    console.error(error);
    $('setup-error').textContent = t().unavailable;
    $('setup-error').hidden = false;
    return;
  }
  speech.stop();
  effects.stop('game');
  effects.stop('card');
  effects.prepare();
  music.play();
  window.clearTimeout(resolveTimer);
  clearReview();
  if ($('finish').open) $('finish').close();
  round = newRound(cards, settings.multiplayer, starter);
  feedback = 'ready';
  record = false;
  $('setup').hidden = true;
  $('game').hidden = false;
  $('board').style.setProperty('--size', settings.size);
  $('board').replaceChildren(...cards.map((card, index) => {
    const button = document.createElement('button');
    button.className = 'card down';
    button.type = 'button';
    button.addEventListener('click', () => pick(index));
    const face = document.createElement('span');
    face.className = 'face';
    button.append(face);
    return button;
  }));
  renderGame();
  $('back').focus();
}


function renderCard(card, index) {
  const button = $('board').children[index];
  const face = button.firstElementChild;
  const state = card.state;
  const label = card.kind === 'picture' ? (locale === 'en' ? card.word.en : card.word.zh) : card.word[card.kind];
  const description = state === 'matched' ? label + ' · ' + t().matched :
    state === 'up' ? label : t().hidden;
  button.setAttribute('aria-label', t().card(index + 1) + ' · ' + description);
  button.setAttribute('aria-disabled', String(state !== 'matched' && (state !== 'down' || !!round.pending)));
  const appearance = 'card ' + state +
    (state === 'up' && round.pending === 'match' ? ' matching' : '');
  button.className = appearance;
  const visible = state !== 'down';
  if (face.dataset.visible === String(visible)) return;
  face.replaceChildren();
  face.className = 'face';
  face.removeAttribute('style');
  face.removeAttribute('lang');
  face.dataset.visible = String(visible);
  if (!visible) return;
  if (card.kind === 'picture') {
    renderPicture(face, card.word);
  } else {
    face.classList.add(card.kind);
    face.lang = card.kind === 'en' ? 'en-US' : card.kind === 'py' ? 'zh-Latn' : 'zh-Hans';
    // Fit a long word without shrinking every label on the board.
    face.style.setProperty('--letters', Math.max(card.word[card.kind].split(/\s+/)
      .reduce((max, part) => Math.max(part.length, max), 0), 1));
    face.textContent = card.word[card.kind];
  }
}

function renderGame() {
  $('back').textContent = '← ' + t().back;
  $('round-label').textContent = settings.size + ' × ' + settings.size + ' · ' + t()[settings.mode];
  $('board').setAttribute('aria-label', t().grid);
  $('feedback').textContent = t()[feedback];
  renderSound();
  if (round.multiplayer) {
    $('score').innerHTML = round.scores.map((score, index) =>
      `<div class="stat player-${index} ${round.player === index ? 'active' : ''}">
        <span>${round.player === index && !round.finished ? t().whose(index + 1) : t().player(index + 1)}</span>
        <strong>${score}</strong>
      </div>`).join('');
  } else {
    $('score').innerHTML = `<div class="stat"><span>${t().found}</span><strong>${round.pairs} / ${round.cards.length / 2}</strong></div>
      <div class="stat"><span>${t().turns}</span><strong>${round.turns}</strong></div>
      <div class="stat"><span>${t().best}</span><strong>${getBest(storage, settings) ?? '–'}</strong></div>`;
  }
  round.cards.forEach(renderCard);
}

function clearReview() {
  window.clearTimeout(reviewTimer);
  for (const button of $('board').querySelectorAll('[data-reviewing]')) {
    button.removeAttribute('data-reviewing');
  }
}

function reviewPair(word) {
  clearReview();
  const buttons = $('board').children;
  round.cards.forEach((card, index) => {
    if (card.state === 'matched' && card.word.id === word.id) {
      buttons[index].setAttribute('data-reviewing', '');
    }
  });
  reviewTimer = window.setTimeout(clearReview, 700);
  if (readAloud) {
    speech.stop();
    speech.say(word, settings.mode === 'english' ? 'en' : 'zh');
  }
}

function pick(index) {
  const selected = round.cards[index];
  if (selected.state === 'matched') {
    reviewPair(selected.word);
    return;
  }
  const card = flip(round, index);
  if (!card) return;
  effects.prepare();
  effects.play('game', 'flip');
  effects.playCard(card);
  if (readAloud && card.kind !== 'picture' && !(settings.mode === 'pinyin' && card.kind === 'zh')) {
    speech.say(card.word, card.kind === 'en' ? 'en' : 'zh');
  }
  renderGame();
  if (!round.pending) return;
  const resolving = round;
  resolveTimer = window.setTimeout(() => {
    if (round !== resolving) return;
    const match = settle(round);
    if (match && !$('play-panel').hidden) effects.play('game', 'match');
    feedback = match ? (round.multiplayer ? 'again' : 'match') : round.multiplayer ? 'ready' : 'miss';
    if (round.finished && !round.multiplayer) record = saveBest(storage, settings, round.turns);
    renderGame();
    if (round.finished) {
      renderFinish();
      showFinish();
    }
  }, round.pending === 'match' ? 480 : 900);
}

function showFinish() {
  if ($('play-panel').hidden || $('finish').open) return;
  $('finish').showModal();
  $('rematch').focus();
}

function renderFinish() {
  const [first, second] = round.scores;
  $('finish-title').textContent = round.multiplayer ? (first === second ? t().draw : t().win(first > second ? 1 : 2)) : t().done;
  $('finish-score').textContent = round.multiplayer
    ? t().player(1) + ' ' + first + '  ·  ' + t().player(2) + ' ' + second
    : t().summary(round.turns) + (record ? ' · ' + t().record : '');
  $('rematch').textContent = t().rematch + ' ↗';
  $('finish-back').textContent = t().back;
}

function back() {
  window.clearTimeout(resolveTimer);
  clearReview();
  speech.stop();
  effects.stop('game');
  effects.stop('card');
  round = null;
  if ($('finish').open) $('finish').close();
  $('game').hidden = true;
  $('setup').hidden = false;
  $('play-form').querySelector('[type="submit"]').focus();
}

$('back').addEventListener('click', back);
$('finish-back').addEventListener('click', back);
$('finish').addEventListener('cancel', (event) => { event.preventDefault(); back(); });
$('rematch').addEventListener('click', () => start(round.multiplayer ? 1 - round.starter : 0));
$('game-speech').addEventListener('click', () => { toggleSpeech(); renderSound(); });

function renderView() {
  const wordsVisible = window.location.hash === '#words';
  $('play-panel').hidden = wordsVisible;
  $('word-list').hidden = !wordsVisible;
  $('tab-play').textContent = locale === 'en' ? 'Play' : '游戏';
  $('tab-words').textContent = locale === 'en' ? 'Word list' : '词汇表';
  const selected = $('tab-' + (wordsVisible ? 'words' : 'play'));
  const other = $('tab-' + (wordsVisible ? 'play' : 'words'));
  selected.setAttribute('aria-current', 'page');
  other.removeAttribute('aria-current');
  if (wordsVisible) {
    speech.stop();
    effects.stop('game');
    effects.stop('card');
    renderWordList($('word-list'), locale, onSpeaking);
  } else {
    stopWordList();
    if (round?.finished) showFinish();
  }
}

window.addEventListener('hashchange', renderView);

function renderLanguage() {
  document.documentElement.lang = locale === 'zh' ? 'zh-Hans' : 'en';
  renderAudioControls();
  $('language').innerHTML = `<span class="${locale === 'en' ? 'selected' : ''}" lang="en">ENG</span>
    <span aria-hidden="true">/</span><span class="${locale === 'zh' ? 'selected' : ''}" lang="zh-Hans">中文</span>`;
  $('language').setAttribute('aria-label', locale === 'en' ? 'Switch to Chinese' : '切换至英文');
  renderSetup();
  if (round) {
    renderGame();
    if (round.finished) renderFinish();
  }
  renderView();
}

$('language').addEventListener('click', () => {
  locale = locale === 'en' ? 'zh' : 'en';
  remember('gigaflip.locale', locale);
  renderLanguage();
});
renderLanguage();
music.startOnLoad();
