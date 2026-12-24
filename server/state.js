'use strict';
const fs = require('fs');
const { randomUUID } = require('node:crypto');
const path = require('path');
const { compareSongs } = require('../public/ranking');

const MAX_VOTES_PER_CLIENT = 3;

class Store {
  constructor({ file }) {
    this.file = file;
    this.votes = new Map();        // songId -> count
    this.clientVotes = new Map();  // clientId -> { songId: n }
    this.manualTitles = [];
    this.played = new Set();
    this.playedMarks = new Map();
    this.roundId = 1;
    this.lastRound = null;         // 剛清掉的一輪，新一輪有人投票或演奏後就不能復原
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

  vote(songId, clientId) {
    const used = this.clientVotes.get(clientId) || {};
    const total = Object.values(used).reduce((a, b) => a + b, 0);
    if (total >= MAX_VOTES_PER_CLIENT) {
      return { ok: false, reason: 'limit', remaining: 0 };
    }
    this.votes.set(songId, (this.votes.get(songId) || 0) + 1);
    used[songId] = (used[songId] || 0) + 1;
    this.clientVotes.set(clientId, used);
    this.dirty = true;
    return { ok: true, remaining: MAX_VOTES_PER_CLIENT - (total + 1) };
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
    this.lastRound = {
      roundId: this.roundId, votes: new Map(this.votes), clientVotes: new Map(this.clientVotes), played: new Set(this.played),
    };
    this.votes.clear();
    this.clientVotes.clear();
    this.played.clear();
    this.playedMarks.clear();
    this.roundId += 1;
    this.dirty = true;
    this.flush(true);
  }

  // 誤按清票時，在新一輪的第一票或第一首演奏紀錄前可整輪還原。
  undoReset(roundId) {
    const last = this.lastRound;
    if (!last || roundId !== this.roundId || this.votes.size || this.played.size) return false;
    this.votes = last.votes;
    this.clientVotes = last.clientVotes;
    this.played = last.played;
    this.roundId = last.roundId;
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

  voteCount(songId) { return this.votes.get(songId) || 0; }

  leaderboard(songs, limit) {
    const rows = songs.map((s) => ({ id: s.id, title: s.title, playable: s.playable, votes: this.voteCount(s.id), played: this.played.has(s.id) }));
    rows.sort(compareSongs);
    return typeof limit === 'number' ? rows.slice(0, limit) : rows;
  }
}

module.exports = { Store, MAX_VOTES_PER_CLIENT };
