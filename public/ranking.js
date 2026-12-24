'use strict';

// 排名保留全部歌曲，同票時缺檔的排後面。推薦只看本輪尚未演奏、有檔案且目前未播放的歌。
function compareSongs(a, b) {
  return b.votes - a.votes || (a.playable === false) - (b.playable === false) || a.title.localeCompare(b.title, 'zh-Hant');
}

function nextPlayable(songs, currentId, played) {
  return songs.reduce((best, song) => {
    if (!song.playable || song.id === currentId || song.played || (played && played.has(song.id))) return best;
    return !best || compareSongs(song, best) < 0 ? song : best;
  }, null);
}

if (typeof module !== 'undefined') module.exports = { compareSongs, nextPlayable };
