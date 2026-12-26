'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Store, UNDO_RESET_MS } = require('../server/state');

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
  assert.equal(store.roundNumber, 1);
  assert.equal(store.roundId, 3);
  assert.equal(store.voteCount('a'), 1);
  assert.equal(store.remaining('viewer'), 2);
  assert.deepEqual([...store.played], ['b']);
  assert.equal(store.undoReset(1), false);
});

test('限時內還原會併回新票，每人仍以三票為限，並保留新的演奏紀錄', t => {
  const store = createStore(t);
  store.vote('a', 'viewer', 2);
  store.markPlayed('a');
  store.resetRound();
  store.vote('b', 'viewer', 3);
  store.vote('b', 'other');
  store.markPlayed('b');
  assert.equal(store.undoReset(2), true);
  assert.equal(store.voteCount('a'), 2);
  assert.equal(store.voteCount('b'), 2);
  assert.equal(store.remaining('viewer'), 0);
  assert.equal(store.remaining('other'), 2);
  assert.deepEqual([...store.played], ['a', 'b']);
});

test('超過兩分鐘不能還原，新一輪的票不受影響', t => {
  const store = createStore(t);
  store.vote('a', 'viewer');
  store.resetRound();
  store.vote('b', 'viewer');
  assert.equal(store.undoReset(2, Date.now() + UNDO_RESET_MS + 1), false);
  assert.equal(store.roundId, 2);
  assert.equal(store.voteCount('b'), 1);
});

test('一次投多票不會超過餘票，超過時整筆不計', t => {
  const store = createStore(t);
  assert.deepEqual(store.vote('a', 'viewer', 2), { ok: true, remaining: 1 });
  assert.deepEqual(store.vote('a', 'viewer', 2), { ok: false, reason: 'limit', remaining: 1 });
  assert.equal(store.voteCount('a'), 2);
  assert.deepEqual(store.vote('a', 'viewer'), { ok: true, remaining: 0 });
});

test('連續清票不會蓋掉仍可復原的一輪，空的一輪沒有可復原的內容', t => {
  const store = createStore(t);
  store.resetRound();
  assert.equal(store.undoLeft(), 0);
  store.vote('a', 'viewer');
  store.resetRound();
  store.resetRound();
  assert.ok(store.undoLeft() > 0);
  assert.equal(store.undoReset(store.roundId), true);
  assert.equal(store.voteCount('a'), 1);
  assert.equal(store.undoLeft(), 0);
});

test('刪除臨時歌會退回每位觀眾的票，重加同名歌從零開始', t => {
  const store = createStore(t);
  store.vote('temp', 'one', 3);
  store.vote('temp', 'two');
  store.vote('b', 'two', 2);
  store.markPlayed('temp');
  store.removeSong('temp');
  assert.equal(store.voteCount('temp'), 0);
  assert.equal(store.remaining('one'), 3);
  assert.equal(store.clientVotes.has('one'), false);
  assert.deepEqual(store.clientVotes.get('two'), { b: 2 });
  assert.equal(store.remaining('two'), 1);
  assert.equal(store.voteCount('b'), 2);
  assert.equal(store.played.has('temp'), false);
  assert.equal(store.vote('temp', 'one').remaining, 2);
});

test('清票後刪歌再復原，刪掉的歌不會占用額度', t => {
  const store = createStore(t);
  store.vote('temp', 'viewer', 2);
  store.vote('b', 'viewer');
  store.resetRound();
  store.vote('temp', 'viewer');
  store.vote('b', 'viewer');
  store.removeSong('temp');
  assert.equal(store.undoReset(store.roundId), true);
  assert.equal(store.voteCount('temp'), 0);
  assert.deepEqual(store.clientVotes.get('viewer'), { b: 2 });
  assert.equal(store.remaining('viewer'), 1);
});
