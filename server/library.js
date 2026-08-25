'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const VIDEO_EXT = new Set(['.mp4', '.mov', '.m4v', '.mkv', '.webm', '.avi']);
const AUDIO_EXT = new Set(['.mp3', '.wav', '.m4a', '.flac', '.aac', '.ogg', '.opus']);

// 曲名清理:去掉伴奏/去人聲之類的字樣,底線橫線轉空格
const NOISE_PATTERNS = [
  /\.(inst|instrumental|vocal|karaoke|off[\s_-]?vocal|backing|bgm|mr)$/i,
  /[\(\[【（]\s*(instrumental|inst|off[\s_-]?vocal|no[\s_-]?vocal|karaoke|backing[\s_-]?track|伴奏|去人聲|消音|純音樂|演奏版|カラオケ)\s*[\)\]】）]/gi,
  /[\(\[【（]\s*(official)?\s*(music[\s_-]?video|mv|lyric[s]?[\s_-]?video|audio|hd|4k|1080p|720p)\s*[\)\]】）]/gi,
  /\b(off[\s_-]?vocal|no[\s_-]?vocal|instrumental|karaoke)\b/gi,
  /(伴奏|去人聲|消音版|純伴奏)/g,
];

function cleanTitle(rawBase) {
  let t = rawBase;
  // 反覆剝除尾綴 (例如 "歌名.inst" / "歌名.vocal")
  for (let i = 0; i < 4; i++) {
    const before = t;
    t = t.replace(NOISE_PATTERNS[0], '');
    if (t === before) break;
  }
  for (let i = 1; i < NOISE_PATTERNS.length; i++) t = t.replace(NOISE_PATTERNS[i], ' ');
  t = t.replace(/_+/g, ' ');
  // 空白包夾的橫線是「歌手 - 曲名」的分隔,保留;檔名裡的裸橫線視為空白
  t = t.replace(/(\S)[-–—]+(\S)/g, '$1 $2');
  t = t.replace(/\s*[-–—]\s*/g, ' - ');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/^[-–—\s]+|[-–—\s]+$/g, '').trim();
  return t || rawBase;
}

// 配對鍵:清理後的曲名正規化,讓 "歌名.mp4" 與 "歌名.inst.mp3" 對得上
function keyOf(title) {
  return cleanTitle(title)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\s'"`,.!?~·・_\-–—]/g, '');
}

function idOf(title) {
  return crypto.createHash('sha1').update(keyOf(title)).digest('hex').slice(0, 10);
}

function roleOf(filename) {
  const ext = path.extname(filename).toLowerCase();
  const base = path.basename(filename, ext);
  if (VIDEO_EXT.has(ext)) return 'video';
  if (!AUDIO_EXT.has(ext)) return null;
  if (/\.vocal$/i.test(base)) return 'vocalCache';
  return 'inst'; // 其他音檔一律當作伴奏(UVR 產出)
}

class Library {
  constructor({ tracksDir, ffmpegPath = 'ffmpeg', onChange = () => {} }) {
    this.tracksDir = tracksDir;
    this.ffmpegPath = ffmpegPath;
    this.onChange = onChange;
    this.songs = new Map();   // id -> song
    this.manual = new Map();  // id -> {id,title} 臨時加歌
    this.extractQueue = [];
    this.extracting = null;
    this.lastScan = 0;
  }

  hasFfmpeg() {
    return new Promise((resolve) => {
      const p = spawn(this.ffmpegPath, ['-version'], { stdio: 'ignore' });
      p.on('error', () => resolve(false));
      p.on('close', (code) => resolve(code === 0));
    });
  }

  addManual(title) {
    const clean = cleanTitle(String(title || '').trim());
    if (!clean) return null;
    const id = idOf(clean);
    if (!this.manual.has(id)) this.manual.set(id, { id, title: clean });
    this.rebuild();
    return id;
  }

  removeManual(id) {
    const had = this.manual.delete(id);
    if (had) this.rebuild();
    return had;
  }

  scan() {
    let entries = [];
    try {
      fs.mkdirSync(this.tracksDir, { recursive: true });
      entries = fs.readdirSync(this.tracksDir, { withFileTypes: true });
    } catch (e) {
      entries = [];
    }
    const found = new Map(); // id -> {title, video, inst, vocalCache}
    for (const ent of entries) {
      if (!ent.isFile() || ent.name.startsWith('.')) continue;
      const role = roleOf(ent.name);
      if (!role) continue;
      const ext = path.extname(ent.name);
      const base = path.basename(ent.name, ext);
      const title = cleanTitle(base);
      const id = idOf(title);
      const full = path.join(this.tracksDir, ent.name);
      let rec = found.get(id);
      if (!rec) {
        rec = { id, title, video: null, inst: null, vocalCache: null };
        found.set(id, rec);
      }
      // 影片檔的檔名通常最乾淨,拿它當顯示曲名
      if (role === 'video' && (!rec.video || full < rec.video)) { rec.video = full; rec.title = title; }
      else if (role === 'inst' && !rec.inst) rec.inst = full;
      else if (role === 'vocalCache') rec.vocalCache = full;
    }
    this.files = found;
    this.rebuild();
    this.lastScan = Date.now();
    this.queueExtractions();
    return this.list();
  }

  rebuild() {
    const merged = new Map();
    for (const [id, rec] of (this.files || new Map())) {
      merged.set(id, {
        id,
        title: rec.title,
        video: rec.video,
        inst: rec.inst,
        vocalCache: rec.vocalCache,
        manual: false,
      });
    }
    for (const [id, m] of this.manual) {
      if (merged.has(id)) continue; // 檔案已補齊,自動併入
      merged.set(id, { id, title: m.title, video: null, inst: null, vocalCache: null, manual: true });
    }
    this.songs = merged;
  }

  vocalPathFor(rec) {
    if (!rec.video) return null;
    const ext = path.extname(rec.video);
    const base = path.basename(rec.video, ext);
    return path.join(this.tracksDir, `${base}.vocal.m4a`);
  }

  queueExtractions() {
    for (const rec of this.songs.values()) {
      if (!rec.video || rec.vocalCache) continue;
      const target = this.vocalPathFor(rec);
      if (!target) continue;
      if (fs.existsSync(target)) { rec.vocalCache = target; continue; }
      if (rec.vocalFailed) continue;
      if (this.extractQueue.some((j) => j.id === rec.id)) continue;
      if (this.extracting && this.extracting.id === rec.id) continue;
      this.extractQueue.push({ id: rec.id, src: rec.video, dst: target, title: rec.title });
    }
    this.pumpExtractions();
  }

  pumpExtractions() {
    if (this.extracting || this.extractQueue.length === 0) return;
    const job = this.extractQueue.shift();
    this.extracting = job;
    this.onChange('extract');
    const tmp = job.dst + '.part.m4a';
    const args = ['-y', '-loglevel', 'error', '-i', job.src, '-vn', '-map', '0:a:0',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp];
    const p = spawn(this.ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d.toString().slice(0, 500); });
    const finish = (ok) => {
      const rec = this.songs.get(job.id);
      if (ok) {
        try { fs.renameSync(tmp, job.dst); } catch (e) { ok = false; }
      }
      if (!ok) { try { fs.unlinkSync(tmp); } catch (e) {} }
      if (rec) {
        if (ok) rec.vocalCache = job.dst;
        else { rec.vocalFailed = true; rec.vocalError = err.trim().split('\n').pop() || 'ffmpeg 失敗'; }
      }
      const fileRec = this.files && this.files.get(job.id);
      if (fileRec && ok) fileRec.vocalCache = job.dst;
      this.extracting = null;
      this.onChange('extract');
      setImmediate(() => this.pumpExtractions());
    };
    p.on('error', () => finish(false));
    p.on('close', (code) => finish(code === 0 && fs.existsSync(tmp)));
  }

  get(id) { return this.songs.get(id) || null; }

  list() {
    const out = [];
    for (const rec of this.songs.values()) {
      out.push({
        id: rec.id,
        title: rec.title,
        hasVideo: !!rec.video,
        hasInst: !!rec.inst,
        hasVocal: !!rec.vocalCache,
        vocalPending: !!rec.video && !rec.vocalCache && !rec.vocalFailed,
        vocalError: rec.vocalError || null,
        manual: !!rec.manual,
        playable: !!(rec.inst || rec.vocalCache || rec.video),
      });
    }
    out.sort((a, b) => a.title.localeCompare(b.title, 'zh-Hant'));
    return out;
  }

  status() {
    return {
      scanning: false,
      extracting: this.extracting ? this.extracting.title : null,
      queued: this.extractQueue.length,
      lastScan: this.lastScan,
      tracksDir: this.tracksDir,
    };
  }
}

module.exports = { Library, cleanTitle, keyOf, idOf };
