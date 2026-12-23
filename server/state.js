'use strict';
const fs = require('fs');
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
    this.roundId = 1;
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

  resetRound() {
    this.votes.clear();
    this.clientVotes.clear();
    this.played.clear();
    this.roundId += 1;
    this.dirty = true;
    this.flush(true);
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
