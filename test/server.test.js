'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

// 只在本機迴路啟動真正的伺服器，資料與曲庫都放在暫存資料夾。
async function start(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'encore-test-'));
  const port = 20000 + Math.floor(Math.random() * 20000);
  fs.mkdirSync(path.join(dir, 'tracks'));
  const entry = path.join(__dirname, '..', 'server', 'index.js');
  const code = `const net=require('net'),listen=net.Server.prototype.listen;
    net.Server.prototype.listen=function(p,h,...a){return listen.call(this,p,'127.0.0.1',...a)};require(${JSON.stringify(entry)})`;
  let child;
  const api = async (url, body) => {
    const res = await fetch(`http://127.0.0.1:${port}/api/${url}`, body && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    return { status: res.status, ...(await res.json()) };
  };
  const boot = async () => {
    child = spawn(process.execPath, ['-e', code], { stdio: 'ignore', env: { ...process.env,
      PORT: String(port), TRACKS_DIR: path.join(dir, 'tracks'), DATA_FILE: path.join(dir, 'votes.json'), PUBLIC_URL: 'https://encore.example' } });
    for (let i = 0; i < 100; i++) {
      try { return await api('state'); } catch (e) { await new Promise((r) => setTimeout(r, 50)); }
    }
    throw new Error('server did not start');
  };
  const stop = () => new Promise((r) => { child.once('exit', r); child.kill(); });
  t.after(async () => { await stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  await boot();
  for (const title of ['A', 'B']) await api('songs', { title });
  const songs = (await api('state')).songs;
  return { api, restart: async () => { await stop(); return boot(); }, a: songs.find((s) => s.title === 'A').id, b: songs.find((s) => s.title === 'B').id };
}

test('停下 A 後取消改播 B，看板會回待機，A 仍可標為已演奏', async (t) => {
  const { api, a, b } = await start(t);
  const { roundId } = await api('state');
  await api('nowplaying', { songId: a, phase: 'playing', roundId });
  await api('nowplaying', { songId: null, clearId: a, stoppedId: a, roundId });
  await api('nowplaying', { songId: b, phase: 'loading', roundId });
  await api('nowplaying', { songId: null, clearId: b, stoppedId: a, roundId });
  assert.equal((await api('state')).nowPlaying, null);
  assert.ok((await api('played', { songId: a, roundId })).markId);
});

test('舊分頁停止別首歌時，不會清掉目前播放的歌', async (t) => {
  const { api, a, b } = await start(t);
  const { roundId } = await api('state');
  await api('nowplaying', { songId: b, phase: 'playing', roundId });
  await api('nowplaying', { songId: null, clearId: a, stoppedId: a, roundId });
  await api('nowplaying', { songId: null, finishedId: a, clearId: a, roundId });
  const state = await api('state');
  assert.equal(state.nowPlaying.songId, b);
  assert.equal(state.songs.some((s) => s.played), false);
});

test('伺服器重啟後仍接受同一輪補送的曲終，不接受舊輪', async (t) => {
  const { api, restart, a, b } = await start(t);
  const { roundId } = await api('state');
  await api('nowplaying', { songId: a, phase: 'playing', roundId });
  await restart();
  await api('nowplaying', { songId: null, finishedId: a, clearId: a, roundId });
  await api('nowplaying', { songId: null, finishedId: b, clearId: b, roundId: roundId + 1 });
  assert.deepEqual((await api('state')).songs.filter((s) => s.played).map((s) => s.id), [a]);
});

test('逾時後重送清票不會再清一次', async (t) => {
  const { api, a } = await start(t);
  const { roundId } = await api('state');
  await api('vote', { songId: a, clientId: 'viewer', roundId });
  const first = await api('round/reset', { roundId });
  assert.equal((await api('round/reset', { roundId })).status, 409);
  assert.equal((await api('round/undo', { roundId: first.roundId })).status, 200);
  assert.equal((await api('state')).songs.find((s) => s.id === a).votes, 1);
});
