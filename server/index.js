'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const QRCode = require('qrcode');
const { Library, cleanTitle } = require('./library');
const { Store, MAX_VOTES_PER_CLIENT } = require('./state');

const ROOT = path.resolve(__dirname, '..');
const PORT = parseInt(process.env.PORT || '8080', 10);
const TRACKS_DIR = path.resolve(ROOT, process.env.TRACKS_DIR || 'tracks');
const DATA_FILE = path.resolve(ROOT, process.env.DATA_FILE || 'data/state.json');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const GROUP_NAME = process.env.GROUP_NAME || '竹韻口琴社';

// ---------- 網路位址偵測 ----------
function candidateIPs() {
  const out = [];
  const ifaces = os.networkInterfaces();
  for (const [name, addrs] of Object.entries(ifaces)) {
    for (const a of addrs || []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal) continue;
      out.push({ name, address: a.address });
    }
  }
  // 手機熱點優先:iPhone 熱點是 172.20.10.x,一般家用/校園是 192.168.x,其次 10.x
  const rank = (ip) => {
    if (ip.startsWith('172.20.10.')) return 0;
    if (ip.startsWith('192.168.')) return 1;
    if (/^10\./.test(ip)) return 2;
    if (/^172\.(1[6-9]|2[0-9]|3[01])\./.test(ip)) return 3;
    if (/^169\.254\./.test(ip)) return 9;
    return 5;
  };
  out.sort((a, b) => rank(a.address) - rank(b.address));
  return out;
}

function publicBase() {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
  const ip = process.env.HOST_IP || (candidateIPs()[0] || {}).address;
  return ip ? `http://${ip}:${PORT}` : `http://localhost:${PORT}`;
}

// ---------- 核心物件 ----------
const bus = new Set(); // SSE clients

const library = new Library({
  tracksDir: TRACKS_DIR,
  ffmpegPath: FFMPEG,
  onChange: () => broadcastState(),
});
const store = new Store({ file: DATA_FILE });

// 播放中狀態(記憶體;重啟後回待機)
let wifiName = process.env.WIFI_NAME || '';
let screenConnections = 0;
let nowPlaying = null;   // { songId, title, startedAt }
let stoppedId = null;
let transport = { songId: null, position: 0, playing: false, rate: 1, at: Date.now() };
let countdown = null;    // { n, at }

function songsWithVotes() {
  return library.list().map((s) => ({ ...s, votes: store.voteCount(s.id), played: store.played.has(s.id), canUndo: store.playedMarks.has(s.id) }));
}

function snapshot() {
  const songs = songsWithVotes();
  return {
    group: GROUP_NAME,
    wifiName,
    undoMs: store.undoLeft(),
    screenConnected: screenConnections > 0,
    roundId: store.roundId,
    roundNumber: store.roundNumber,
    maxVotes: MAX_VOTES_PER_CLIENT,
    songs,
    leaderboard: store.leaderboard(songs, 8),
    nowPlaying,
    countdown,
    libraryStatus: library.status(),
    publicUrl: publicBase(),
    serverTime: Date.now(),
  };
}

function sseSend(res, event, data) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch (e) { /* client gone */ }
}

let statePending = false;
function broadcastState() {
  if (statePending) return;
  statePending = true;
  setTimeout(() => {
    statePending = false;
    const snap = snapshot();
    for (const res of bus) sseSend(res, 'state', snap);
  }, 40);
}

function broadcast(event, data) {
  for (const res of bus) sseSend(res, event, data);
}

// ---------- App ----------
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ---------- 頁面 ----------
const page = (file) => (req, res) => res.sendFile(path.join(ROOT, 'public', file));
app.get('/', page('audience.html'));
app.get('/host', page('host.html'));
app.get('/screen', page('screen.html'));

// ---------- API ----------
app.get('/api/state', (req, res) => res.json(snapshot()));

app.get('/api/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 1000\n\n');
  const isScreen = req.query.view === 'screen';
  if (isScreen && ++screenConnections === 1) broadcastState();
  bus.add(res);
  sseSend(res, 'state', snapshot());
  sseSend(res, 'sync', transport);
  const ka = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 15000);
  req.on('close', () => {
    clearInterval(ka);
    bus.delete(res);
    if (isScreen && --screenConnections === 0) broadcastState();
  });
});

app.post('/api/vote', (req, res) => {
  const { songId, clientId, roundId, count = 1 } = req.body || {};
  if (roundId !== undefined && roundId !== store.roundId) {
    return res.status(409).json({ ok:false, error:'已換輪，這票沒有送出。請重新點歌。' });
  }
  if (!songId || !clientId) return res.status(400).json({ ok: false, error: 'songId 與 clientId 必填' });
  if (!Number.isInteger(count) || count < 1 || count > MAX_VOTES_PER_CLIENT) return res.status(400).json({ ok: false, error: '票數不正確，請重新選擇。' });
  if (!library.get(songId)) return res.status(404).json({ ok: false, error: '查無此曲' });
  const result = store.vote(String(songId), String(clientId), count);
  broadcastState();
  res.json({ ...result, votes: store.voteCount(songId), roundId: store.roundId });
});

app.get('/api/votes', (req, res) => {
  const clientId = req.query.clientId ? String(req.query.clientId) : null;
  const songs = songsWithVotes();
  res.json({
    roundId: store.roundId,
    roundNumber: store.roundNumber,
    maxVotes: MAX_VOTES_PER_CLIENT,
    group: GROUP_NAME,
    myVotes: clientId ? store.clientVotes.get(clientId) || {} : {},
    remaining: clientId ? store.remaining(clientId) : MAX_VOTES_PER_CLIENT,
    songs: songs.map((s) => ({ id: s.id, title: s.title, votes: s.votes, playable: s.playable, played: s.played })),
    nowPlaying,
    countdown,
  });
});

// /host 每秒回報播放位置 -> 廣播給 /screen
app.post('/api/transport', (req, res) => {
  const b = req.body || {};
  transport = {
    songId: b.songId || null,
    position: Number(b.position) || 0,
    playing: !!b.playing,
    phase: b.playing ? 'playing' : ['loading','countdown'].includes(b.phase) ? b.phase : 'paused',
    rate: Number(b.rate) || 1,
    seek: !!b.seek,
    at: Date.now(),
  };
  if (nowPlaying && transport.songId === nowPlaying.songId) nowPlaying.phase = transport.phase;
  broadcast('sync', transport);
  res.json({ ok: true });
});

app.post('/api/nowplaying', (req, res) => {
  const { songId } = req.body || {};
  let markId;
  if (!songId) {
    // clearId 是要從看板清掉的歌，和目前播放的不同就不動。stoppedId 只記錄仍可標為已演奏的歌。
    const { finishedId, clearId, stoppedId: stopped, roundId } = req.body || {};
    if ((roundId !== undefined && roundId !== store.roundId) ||
        (clearId && nowPlaying && clearId !== nowPlaying.songId)) {
      return res.json({ ok: true, nowPlaying });
    }
    if (finishedId) {
      // 伺服器重啟後不記得正在播什麼，仍接受同一輪補送的曲終。
      if (roundId === undefined || (nowPlaying ? finishedId !== nowPlaying.songId : !library.get(finishedId))) {
        return res.json({ ok: true, nowPlaying });
      }
      markId = store.markPlayed(finishedId, { finished: true });
    }
    stoppedId = stopped || null;
    nowPlaying = null;
  } else {
    const song = library.get(songId);
    if (!song) return res.status(404).json({ ok: false, error: '查無此曲' });
    const phase = ['loading', 'countdown', 'paused'].includes(req.body.phase) ? req.body.phase : 'playing';
    stoppedId = null;
    nowPlaying = { songId, title: song.title, startedAt: Date.now(), phase };
  }
  countdown = null;
  broadcastState();
  res.json({ ok: true, nowPlaying, markId });
});

// 提早收尾只記錄正在播放或剛停止的曲目，不開新輪，也不改動播放或票數。
app.post('/api/played', (req, res) => {
  const { songId, roundId } = req.body || {};
  if (roundId !== store.roundId || !songId || (songId !== stoppedId && songId !== nowPlaying?.songId) || !library.get(songId)) {
    return res.status(409).json({ ok: false, error: '輪次或播放曲目已變更，請重新確認。' });
  }
  const markId = store.markPlayed(songId);
  if (markId) broadcastState();
  res.json({ ok: true, markId });
});

app.post('/api/played/undo', (req, res) => {
  const { songId, roundId, markId } = req.body || {};
  if (!store.undoPlayed(songId, roundId, markId)) {
    return res.status(409).json({ ok: false, error: '這筆演奏紀錄已變更，無法復原。' });
  }
  broadcastState();
  res.json({ ok: true });
});

app.post('/api/countdown', (req, res) => {
  const n = req.body && req.body.n;
  countdown = (n === null || n === undefined) ? null : { n: Number(n), at: Date.now() };
  broadcast('countdown', countdown);
  res.json({ ok: true });
});

// 只允許演出電腦設定要公開顯示的網路名稱，重啟後回到啟動設定。
app.post('/api/wifi-name', (req, res) => {
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  if (!local || !['localhost', '127.0.0.1', '[::1]'].includes(req.hostname) || !req.is('application/json')) {
    return res.status(403).json({ ok:false, error:'請在演出電腦以 localhost 開啟控制台。' });
  }
  const name = req.body?.name;
  if (typeof name !== 'string' || /[\x00-\x1f\x7f]/.test(name) || Buffer.byteLength(name) > 32) {
    return res.status(400).json({ ok:false, error:'請輸入有效的 Wi-Fi 名稱，最多 32 位元組。' });
  }
  wifiName = name;
  broadcastState();
  res.json({ ok:true });
});

app.post('/api/rescan', (req, res) => {
  library.scan();
  broadcastState();
  res.json({ ok: true, songs: songsWithVotes(), status: library.status() });
});

app.post('/api/round/reset', (req, res) => {
  const { roundId } = req.body || {};
  if (roundId !== undefined && roundId !== store.roundId) {
    return res.status(409).json({ ok: false, error: '已經開了新的一輪，這次沒有再清票。' });
  }
  store.resetRound();
  stoppedId = null;
  broadcastState();
  res.json({ ok: true, roundId: store.roundId, undoMs: store.undoLeft() });
});

app.post('/api/round/undo', (req, res) => {
  if (!store.undoReset((req.body || {}).roundId)) {
    return res.status(409).json({ ok: false, error: '已超過復原時間，上一輪無法恢復。' });
  }
  broadcastState();
  res.json({ ok: true, roundId: store.roundId });
});

app.post('/api/songs', (req, res) => {
  const title = cleanTitle(String((req.body && req.body.title) || '').trim());
  if (!title) return res.status(400).json({ ok: false, error: '曲名不可空白' });
  const id = library.addManual(title);
  store.addManualTitle(title);
  store.dirty = true;
  broadcastState();
  res.json({ ok: true, id, title });
});

app.delete('/api/songs/:id', (req, res) => {
  const song = library.get(req.params.id);
  if (song && song.manual) {
    store.removeManualTitle(song.title);
    library.removeManual(req.params.id);
    store.removeSong(req.params.id);
    broadcastState();
    return res.json({ ok: true });
  }
  res.status(400).json({ ok: false, error: '只能刪除臨時加的歌' });
});

// ---------- QR ----------
app.get('/api/qr.svg', async (req, res) => {
  const target = String(req.query.url || publicBase());
  try {
    const svg = await QRCode.toString(target, {
      type: 'svg', margin: 1, errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' },
    });
    res.type('image/svg+xml').send(svg);
  } catch (e) {
    res.status(500).send('QR 產生失敗');
  }
});

app.get('/api/qr.png', async (req, res) => {
  const target = String(req.query.url || publicBase());
  try {
    const buf = await QRCode.toBuffer(target, { margin: 1, width: 900, errorCorrectionLevel: 'M' });
    res.type('image/png').send(buf);
  } catch (e) {
    res.status(500).send('QR 產生失敗');
  }
});

// ---------- 媒體(支援 HTTP Range)----------
const MIME = {
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v',
  '.mkv': 'video/x-matroska', '.webm': 'video/webm', '.avi': 'video/x-msvideo',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.flac': 'audio/flac', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.opus': 'audio/ogg',
};

function serveRange(req, res, filePath) {
  let stat;
  try { stat = fs.statSync(filePath); } catch (e) { return res.status(404).end('檔案不存在'); }
  const size = stat.size;
  const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'no-store');

  const range = req.headers.range;
  if (!range) {
    res.setHeader('Content-Length', size);
    if (req.method === 'HEAD') return res.status(200).end();
    return fs.createReadStream(filePath).pipe(res);
  }
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) {
    res.setHeader('Content-Range', `bytes */${size}`);
    return res.status(416).end();
  }
  let start, end;
  if (m[1] === '') { // bytes=-N 尾端 N bytes
    const n = parseInt(m[2], 10);
    start = Math.max(0, size - n); end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
  }
  if (!(start >= 0) || start > end || start >= size) {
    res.setHeader('Content-Range', `bytes */${size}`);
    return res.status(416).end();
  }
  res.status(206);
  res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  res.setHeader('Content-Length', end - start + 1);
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(filePath, { start, end }).pipe(res);
}

app.all('/media/:id/:kind', (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end();
  const song = library.get(req.params.id);
  if (!song) return res.status(404).end('查無此曲');
  const { kind } = req.params;
  let file = null;
  if (kind === 'inst') file = song.inst || song.vocalCache || song.video;   // 無伴奏檔 -> 退回 MV 原聲
  else if (kind === 'vocal') file = song.vocalCache || song.video;
  else if (kind === 'video') file = song.video;
  else return res.status(400).end('未知的媒體種類');
  if (!file) return res.status(404).end('此曲缺少該檔案');
  serveRange(req, res, file);
});

app.use('/static', express.static(path.join(ROOT, 'public'), { fallthrough: true }));

// ---------- 啟動 ----------
async function main() {
  const hasFf = await library.hasFfmpeg();
  if (!hasFf) {
    console.warn('\n⚠️  找不到 ffmpeg,耳機導唱音軌無法從 MV 抽取。請執行 ./install.sh(會 brew install ffmpeg)。\n');
  }
  for (const t of store.manualTitles) library.addManual(t);
  library.scan();

  const server = app.listen(PORT, '0.0.0.0', () => {
    const base = publicBase();
    const ips = candidateIPs();
    const songs = library.list();
    console.log('');
    console.log('  ╔════════════════════════════════════════════════════════╗');
    console.log('  ║   🎶  攤位點歌演出系統  ·  ' + GROUP_NAME.padEnd(20) + '   ║');
    console.log('  ╚════════════════════════════════════════════════════════╝');
    console.log('');
    console.log('  🎛  演奏控制台   http://localhost:' + PORT + '/host      ← 主螢幕開這個');
    console.log('  📺  大螢幕看板   http://localhost:' + PORT + '/screen    ← 拖到外接螢幕後按 F 全螢幕');
    console.log('  📱  觀眾投票頁   ' + base + '     ← 觀眾掃 QR 進來');
    console.log('');
    if (process.env.PUBLIC_URL) {
      console.log('  (PUBLIC_URL 已設定,QR 與看板都會顯示 ' + base + ')');
    } else if (ips.length === 0) {
      console.log('  ⚠️  偵測不到區網 IP — 請先連上手機熱點,再重新啟動。');
    } else {
      console.log('  偵測到的網路介面:');
      for (const i of ips) console.log('    · ' + i.address.padEnd(16) + ' (' + i.name + ')' + (base.includes(i.address) ? '  ← QR 用這個' : ''));
      if (ips.length > 1) console.log('    位址選錯的話:HOST_IP=x.x.x.x ./start.sh');
    }
    console.log('');
    console.log('  曲庫 ' + TRACKS_DIR);
    console.log('  ' + songs.length + ' 首 · 有伴奏 ' + songs.filter((s) => s.hasInst).length +
                ' · 有 MV ' + songs.filter((s) => s.hasVideo).length +
                ' · 待抽導唱 ' + songs.filter((s) => s.vocalPending).length);
    console.log('');
    console.log('  Ctrl-C 結束。');
    console.log('');
  });

  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`\n❌ 連接埠 ${PORT} 已被占用。可能已經有一份在跑了,或改用 PORT=8081 ./start.sh\n`);
      process.exit(1);
    }
    throw e;
  });

  const bye = () => { store.flush(true); process.exit(0); };
  process.on('SIGINT', bye);
  process.on('SIGTERM', bye);
}

main();
