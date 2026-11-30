import { words } from './words.js?v=20261130';
import { levels } from './game.js';
import { azureClips } from './audio/azure-clips.js';
import { Speech } from './speech.js?v=music-1';
import { renderPicture } from './pictures.js';

const labels = {
  en: {
    title: 'Word list', search: 'Search English, 汉字 or pinyin', level: 'Vocabulary level', all: 'All levels',
    count: (n) => n + (n === 1 ? ' word' : ' words'), noResults: 'No words found.',
    english: 'English', mandarin: 'Mandarin', play: 'Play', noPicture: 'Text only',
    noAudio: 'No voice is available for this word on this device.',
    note: 'Listen to a word or read it together.',
    recorded: 'Listen to a word or read it together. English and Mandarin both have recordings.',
    enFile: 'English MP3', zhFile: 'Mandarin MP3',
  },
  zh: {
    title: '词汇表', search: '搜索英文、汉字或拼音', level: '词汇等级', all: '全部等级',
    count: (n) => '共 ' + n + ' 个词', noResults: '没有找到相关词语。',
    english: '英文', mandarin: '普通话', play: '播放', noPicture: '仅文字',
    noAudio: '这台设备暂无可用的语音。',
    note: '可以点击播放，也可以亲子共读。',
    recorded: '可以点击播放，也可以亲子共读。英文和普通话均有录音。',
    enFile: '英文 MP3', zhFile: '普通话 MP3',
  },
};

let query = '';
let selectedLevel = '';
let speech;

const searchable = (value) => value.toLowerCase().replaceAll('ü', 'u').normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/['’]/g, '');

export function stopWordList() {
  speech?.stop();
}

export function renderWordList(root, locale, onSpeaking) {
  const copy = labels[locale];
  root.innerHTML = `
    <h1>${copy.title}</h1>
    <p class="word-list-note">${azureClips ? copy.recorded : copy.note}
      ${azureClips ? '' : `<a href="./audio/english.mp3" target="_blank" rel="noopener">${copy.enFile}</a> · <a href="./audio/mandarin.mp3?v=vivian-1" target="_blank" rel="noopener">${copy.zhFile}</a>`}
    </p>
    <div class="word-list-filters">
      <input type="search" id="word-search" aria-label="${copy.search}" placeholder="${copy.search}">
      <select id="word-level" aria-label="${copy.level}">
        <option value="">${copy.all}</option>
        ${levels.map((level) => `<option>${level}</option>`).join('')}
      </select>
    </div>
    <p class="word-list-status" id="word-count" aria-live="polite"></p>
    <p id="word-audio-status" role="status" hidden></p>
    <ul id="word-results" class="word-results"></ul>`;

  const search = root.querySelector('#word-search');
  const level = root.querySelector('#word-level');
  const status = root.querySelector('#word-audio-status');
  const results = root.querySelector('#word-results');
  search.value = query;
  level.value = selectedLevel;
  speech ??= new Speech(() => {
    const message = root.querySelector('#word-audio-status');
    message.textContent = labels[root.lang === 'zh-Hans' ? 'zh' : 'en'].noAudio;
    message.hidden = false;
  }, onSpeaking);
  root.lang = locale === 'zh' ? 'zh-Hans' : 'en';

  function audioButton(word, language) {
    const button = document.createElement('button');
    button.className = 'sound';
    button.type = 'button';
    const name = language === 'en' ? copy.english : copy.mandarin;
    button.textContent = '▶ ' + name;
    button.setAttribute('aria-label', copy.play + ' ' + name + ' · ' + word[language]);
    button.addEventListener('click', () => {
      status.hidden = true;
      speech.stop();
      speech.prepare(language);
      speech.say(word, language);
    });
    return button;
  }

  function renderResults() {
    const term = searchable(query.trim());
    const filtered = words.filter((word) => (!selectedLevel || word.level === selectedLevel) &&
      [word.en, word.zh, word.py].some((value) => searchable(value).includes(term)));
    root.querySelector('#word-count').textContent = filtered.length ? copy.count(filtered.length) : copy.noResults;
    results.replaceChildren(...filtered.map((word) => {
      const row = document.createElement('li');
      const tile = document.createElement('div');
      tile.className = 'word-picture';
      if (word.image) {
        const face = document.createElement('span');
        face.className = 'face';
        face.setAttribute('aria-hidden', 'true');
        renderPicture(face, word);
        tile.append(face);
      } else {
        tile.textContent = copy.noPicture;
      }
      const text = document.createElement('div');
      text.className = 'word-entry';
      text.innerHTML = `<strong lang="en"></strong> <b lang="zh-Hans"></b>
        <span class="word-pinyin" lang="zh-Latn"></span><small></small>`;
      const [en, zh, py, tag] = text.children;
      en.textContent = word.en;
      zh.textContent = word.zh;
      py.textContent = word.py;
      tag.textContent = word.level;
      const actions = document.createElement('div');
      actions.className = 'word-actions';
      actions.append(audioButton(word, 'en'), audioButton(word, 'zh'));
      row.append(tile, text, actions);
      return row;
    }));
  }

  search.addEventListener('input', () => {
    query = search.value;
    renderResults();
  });
  level.addEventListener('change', () => {
    selectedLevel = level.value;
    renderResults();
  });
  renderResults();
}
