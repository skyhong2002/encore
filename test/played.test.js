'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Store } = require('../server/state');

function createStore(t) {
  const store = new Store({ file: null });
  t.after(() => clearInterval(store.timer));
  return store;
}

test('只有原曲當輪的新紀錄可以撤銷，保留票數及其他曲目的標記', t => {
  const store = createStore(t);
  store.vote('a', 'viewer');
  const mark = store.markPlayed('a', { finished: true });
  store.markPlayed('b');
  assert.ok(mark);
  assert.equal(store.undoPlayed('a', store.roundId - 1, mark), false);
  assert.equal(store.undoPlayed('b', store.roundId, mark), false);
  assert.equal(store.undoPlayed('a', store.roundId, mark), true);
  assert.equal(store.undoPlayed('a', store.roundId, mark), false);
  assert.deepEqual([...store.played], ['b']);
  assert.equal(store.voteCount('a'), 1);
  assert.equal(store.remaining('viewer'), 2);
});

test('重試不能另取復原權限，重播到曲終後不能用舊憑據移除先前的演奏紀錄', t => {
  const store = createStore(t);
  const first = store.markPlayed('a');
  assert.equal(store.markPlayed('a'), undefined);
  assert.equal(store.undoPlayed('a', store.roundId, first), true);
  const second = store.markPlayed('a');
  assert.notEqual(first, second);
  assert.equal(store.undoPlayed('a', store.roundId, first), false);
  assert.equal(store.markPlayed('a', { finished: true }), undefined);
  assert.equal(store.undoPlayed('a', store.roundId, second), false);
  assert.equal(store.played.has('a'), true);
});
