'use strict';
const fs = require('fs');
const { randomUUID } = require('node:crypto');
const path = require('path');
const { compareSongs } = require('../public/ranking');

const MAX_VOTES_PER_CLIENT = 3;
const UNDO_RESET_MS = 120000;     // 誤按清票後可復原的時間

class Store {
  constructor({ file }) {
    this.file = file;
    this.votes = new Map();        // songId -> count
    this.clientVotes = new Map();  // clientId -> { songId: n }
    this.manualTitles = [];
    this.played = new Set();
    this.playedMarks = new Map();
    // 顯示的輪次可復原，請求用的識別碼只遞增，避免舊請求在復原後再次生效。
    this.roundId = 1;
    this.roundNumber = 1;
    this.lastRound = null;         // 剛清掉的一輪，限時內可復原
    this.dirty = false;
    this.load();
    this.timer = setInterval(() => this.flush(), 3000);
    this.timer.unref();
  }

  load() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.votes = new Map(Object.entries(raw.votes || {}));
      this.clientVotes = new Map(Object.entries(raw.clientVotes || {}));
      this.manualTitles = Array.isArray(raw.manualTitles) ? raw.manualTitles : [];
      this.roundId = raw.roundId || 1;
      this.roundNumber = raw.roundNumber || this.roundId;
      this.played = new Set(Array.isArray(raw.played) ? raw.played : []);
      return true;
    } catch (e) {
      return false;
    }
  }

  flush(force) {
    if (!this.dirty && !force) return;
    this.dirty = false;
    const payload = {
      savedAt: new Date().toISOString(),
      roundId: this.roundId,
      roundNumber: this.roundNumber,
      votes: Object.fromEntries(this.votes),
      clientVotes: Object.fromEntries(this.clientVotes),
      manualTitles: this.manualTitles,
      played: [...this.played],
    };
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = this.file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(payload, null, 2));
      fs.renameSync(tmp, this.file);
    } catch (e) {
      console.error('[state] 存檔失敗:', e.message);
    }
  }

  vote(songId, clientId, count = 1) {
    const used = this.clientVotes.get(clientId) || {};
    const total = Object.values(used).reduce((a, b) => a + b, 0);
    if (total + count > MAX_VOTES_PER_CLIENT) {
      return { ok: false, reason: 'limit', remaining: Math.max(0, MAX_VOTES_PER_CLIENT - total) };
    }
    this.votes.set(songId, (this.votes.get(songId) || 0) + count);
    used[songId] = (used[songId] || 0) + count;
    this.clientVotes.set(clientId, used);
    this.dirty = true;
    return { ok: true, remaining: MAX_VOTES_PER_CLIENT - (total + count) };
  }

  remaining(clientId) {
    const used = this.clientVotes.get(clientId) || {};
    const total = Object.values(used).reduce((a, b) => a + b, 0);
    return Math.max(0, MAX_VOTES_PER_CLIENT - total);
  }

  // 只有本次執行新增的紀錄可由原控台復原。重播到曲終後，舊的復原按鈕失效。
  markPlayed(songId, { finished = false } = {}) {
    if (this.played.has(songId)) {
      if (finished) this.playedMarks.delete(songId);
      return;
    }
    const markId = randomUUID();
    this.played.add(songId);
    this.playedMarks.set(songId, markId);
    this.dirty = true;
    return markId;
  }

  undoPlayed(songId, roundId, markId) {
    if (roundId !== this.roundId || !markId || this.playedMarks.get(songId) !== markId) return false;
    this.playedMarks.delete(songId);
    this.played.delete(songId);
    this.dirty = true;
    return true;
  }

  resetRound() {
    // 空的一輪沒有東西可復原，不覆蓋仍在期限內的上一輪。
    if (this.votes.size || this.played.size) {
      this.lastRound = {
        at: Date.now(), roundNumber: this.roundNumber, votes: new Map(this.votes), clientVotes: new Map(this.clientVotes), played: new Set(this.played),
      };
    } else if (!this.undoLeft()) this.lastRound = null;
    this.votes.clear();
    this.clientVotes.clear();
    this.played.clear();
    this.playedMarks.clear();
    this.roundId += 1;
    this.roundNumber += 1;
    this.dirty = true;
    this.flush(true);
  }

  undoLeft(now = Date.now()) {
    return this.lastRound ? Math.max(0, UNDO_RESET_MS - (now - this.lastRound.at)) : 0;
  }

  // 誤按清票時，限時內可還原上一輪。期間的新票併回，每人仍以三票為限，演奏紀錄也保留。
  undoReset(roundId, now = Date.now()) {
    const last = this.lastRound;
    if (!last || roundId !== this.roundId || now - last.at > UNDO_RESET_MS) return false;
    for (const [clientId, added] of this.clientVotes) {
      const used = { ...last.clientVotes.get(clientId) };
      let left = MAX_VOTES_PER_CLIENT - Object.values(used).reduce((a, b) => a + b, 0);
      for (const [songId, count] of Object.entries(added)) {
        const kept = Math.min(count, left);
        if (kept <= 0) continue;
        left -= kept;
        used[songId] = (used[songId] || 0) + kept;
        last.votes.set(songId, (last.votes.get(songId) || 0) + kept);
      }
      last.clientVotes.set(clientId, used);
    }
    this.votes = last.votes;
    this.clientVotes = last.clientVotes;
    this.played = new Set([...last.played, ...this.played]);
    this.roundId += 1;
    this.roundNumber = last.roundNumber;
    this.lastRound = null;
    this.dirty = true;
    this.flush(true);
    return true;
  }

  addManualTitle(title) {
    if (!this.manualTitles.includes(title)) {
      this.manualTitles.push(title);
      this.dirty = true;
    }
  }

  removeManualTitle(title) {
    const i = this.manualTitles.indexOf(title);
    if (i >= 0) { this.manualTitles.splice(i, 1); this.dirty = true; }
  }

  // 刪歌時總票、個人紀錄和已演奏標記一起移除，額度還給投票的人。剛清掉、仍可復原的一輪也照做。
  removeSong(songId) {
    for (const round of [this, this.lastRound]) {
      if (!round) continue;
      round.votes.delete(songId);
      round.played.delete(songId);
      for (const [clientId, { [songId]: removed, ...rest }] of round.clientVotes) {
        if (removed === undefined) continue;
        if (Object.keys(rest).length) round.clientVotes.set(clientId, rest);
        else round.clientVotes.delete(clientId);
      }
    }
    this.playedMarks.delete(songId);
    this.dirty = true;
  }

  voteCount(songId) { return this.votes.get(songId) || 0; }

  leaderboard(songs, limit) {
    const rows = songs.map((s) => ({ id: s.id, title: s.title, playable: s.playable, votes: this.voteCount(s.id), played: this.played.has(s.id) }));
    rows.sort(compareSongs);
    return typeof limit === 'number' ? rows.slice(0, limit) : rows;
  }
}

module.exports = { Store, MAX_VOTES_PER_CLIENT, UNDO_RESET_MS };
