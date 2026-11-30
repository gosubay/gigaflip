import test from 'node:test';
import assert from 'node:assert/strict';
import { Speech } from '../speech.js';

test('rapid spoken flips play sequentially and switching rounds cancels queued clips', async () => {
  const playing = new Set();
  const started = [];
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
  const speech = new Speech(() => assert.fail('English audio should be available'));
  speech.context = context;
  speech.english = Promise.resolve({});
  speech.say({ id: 'cat' }, 'en');
  speech.say({ id: 'tiger' }, 'en');
  speech.say({ id: 'book' }, 'en');
  await new Promise(setImmediate);
  assert.equal(started.length, 1);
  [...playing][0].stop();
  await new Promise(setImmediate);
  assert.equal(started.length, 2);
  speech.stop();
  await new Promise(setImmediate);
  assert.equal(started.length, 2);
  assert.equal(playing.size, 0);
});
