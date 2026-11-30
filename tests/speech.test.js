import test from 'node:test';
import assert from 'node:assert/strict';
import { Speech } from '../speech.js';
import { mandarinClips } from '../audio/mandarin-clips.js';
import { words } from '../words.js';

test('rapid spoken flips play sequentially and switching rounds cancels queued clips', async () => {
  const playing = new Set();
  const started = [];
  const activity = [];
  const context = {
    state: 'running',
    destination: {},
    createBufferSource() {
      return {
        connect() {},
        start(_, offset) {
          assert.equal(playing.size, 0);
          playing.add(this);
          started.push(offset);
        },
        stop() {
          playing.delete(this);
          this.onended();
        },
      };
    },
  };
  globalThis.Audio = class {
    pause() {}
    removeAttribute() {}
  };
  globalThis.window = { speechSynthesis: { cancel() {} } };
  const speech = new Speech(() => assert.fail('Bundled speech should be available'),
    (active) => activity.push(active));
  speech.context = context;
  speech.buffers.set('en', Promise.resolve({}));
  speech.buffers.set('zh', Promise.resolve({}));
  speech.say({ id: 'small' }, 'zh');
  speech.say({ id: 'tiger' }, 'en');
  speech.say({ id: 'book' }, 'en');
  await new Promise(setImmediate);
  assert.deepEqual(started, [mandarinClips.small[0]]);
  [...playing][0].stop();
  await new Promise(setImmediate);
  assert.equal(started.length, 2);
  assert.deepEqual(activity, [true]);
  speech.stop();
  await new Promise(setImmediate);
  assert.equal(started.length, 2);
  assert.equal(playing.size, 0);
  assert.deepEqual(activity, [true, false]);
});

test('the Mandarin time index covers every word with non-overlapping clips', () => {
  assert.equal(Object.keys(mandarinClips).length, words.length);
  for (const { id } of words) {
    assert.ok(mandarinClips[id]?.[1] > 0, id);
  }
  let end = 0;
  for (const [start, duration] of Object.values(mandarinClips).sort(([a], [b]) => a - b)) {
    assert.ok(start >= end);
    end = start + duration;
  }
});
