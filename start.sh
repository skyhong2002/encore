#!/bin/bash
# 一行啟動:caffeinate 防睡眠 + 伺服器 + 自動開 /host
set -e
cd "$(dirname "$0")"

PORT="${PORT:-8080}"

if [ ! -d node_modules ]; then
  echo "▸ 第一次啟動,先跑安裝…"
  ./install.sh
fi

# 開演奏控制台(必須 localhost,setSinkId 才能用)+ 提示大螢幕
(
  sleep 1.2
  if [ -d "/Applications/Google Chrome.app" ]; then
    open -a "Google Chrome" "http://localhost:${PORT}/host"
  else
    open "http://localhost:${PORT}/host"
    echo "⚠️ 沒找到 Chrome — Safari 的音訊輸出選擇(setSinkId)支援不完整,強烈建議裝 Chrome。"
  fi
  echo ""
  echo "💡 大螢幕:再開一個視窗到 http://localhost:${PORT}/screen,拖到外接螢幕按 F 全螢幕。"
) &

# caffeinate:演出中不准睡(-d 螢幕、-i 系統、-m 磁碟、-s AC 供電)
exec caffeinate -dims node server/index.js
