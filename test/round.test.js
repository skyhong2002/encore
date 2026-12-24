'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Store } = require('../server/state');

function createStore(t) {
  const store = new Store({ file: null });
  t.after(() => clearInterval(store.timer));
  return store;
}

test('清票後可整輪還原票數、個人票數和已演奏標記，只能還原一次', t => {
  const store = createStore(t);
  store.vote('a', 'viewer');
  store.markPlayed('b');
  store.resetRound();
  assert.equal(store.remaining('viewer'), 3);
  assert.equal(store.undoReset(1), false);
  assert.equal(store.undoReset(2), true);
  assert.equal(store.roundId, 1);
  assert.equal(store.voteCount('a'), 1);
  assert.equal(store.remaining('viewer'), 2);
  assert.deepEqual([...store.played], ['b']);
  assert.equal(store.undoReset(1), false);
});

test('新一輪有投票或演奏紀錄後不能還原', t => {
  const store = createStore(t);
  store.vote('a', 'viewer');
  store.resetRound();
  store.vote('b', 'viewer');
  assert.equal(store.undoReset(2), false);
  assert.equal(store.voteCount('b'), 1);
  store.resetRound();
  store.markPlayed('a');
  assert.equal(store.undoReset(3), false);
});
