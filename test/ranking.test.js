'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { compareSongs, nextPlayable } = require('../public/ranking');
const { Store } = require('../server/state');

const songs = [
  { id: 'missing', title: '待補檔', votes: 9, playable: false },
  { id: 'done', title: '已演奏', votes: 8, playable: true, played: true },
  { id: 'live', title: '演奏中', votes: 6, playable: true },
  { id: 'a', title: 'A', votes: 5, playable: true },
  { id: 'b', title: 'B', votes: 5, playable: true }
];

test('觀眾固定順序時，推薦和名次仍按即時票數，原陣列不移位', () => {
  const locked = [...songs].reverse();
  assert.equal(nextPlayable(locked, 'live').id, 'a');
  assert.equal(locked[0].id, 'b');
  assert.deepEqual([...locked].sort(compareSongs), songs);
  locked[0] = { ...locked[0], votes: 12 };
  assert.equal(nextPlayable(locked, 'live').id, 'b');
});

test('控台可先排除剛播畢的曲目，全部播完不重選第一首', () => {
  const played = new Set(['a']);
  assert.equal(nextPlayable(songs, 'live', played).id, 'b');
  played.add('b');
  assert.equal(nextPlayable(songs, 'live', played), null);
  assert.equal(nextPlayable([], null), null);
});

test('看板排行保留缺檔歌與已演奏歌，推薦與曲庫使用相同規則', () => {
  const store = Object.create(Store.prototype);
  store.votes = new Map(songs.map(s => [s.id, s.votes]));
  store.played = new Set(['done']);
  const rows = store.leaderboard([...songs].reverse(), 5);
  assert.deepEqual(rows.map(s => s.id), songs.map(s => s.id));
  assert.equal(rows[0].playable, false);
  assert.equal(rows[1].played, true);
  assert.equal(nextPlayable(rows, 'live').id, nextPlayable(songs, 'live').id);
  assert.equal(nextPlayable(store.leaderboard(songs, 2), 'live'), null);
});

test('同票時缺檔的歌排在可播放的後面', () => {
  const tied = [{ id: 'x', title: 'A', votes: 0, playable: false }, { id: 'y', title: 'B', votes: 0, playable: true }];
  assert.deepEqual([...tied].sort(compareSongs).map(s => s.id), ['y', 'x']);
});
