#!/bin/bash
# 一次性安裝:Node 依賴 + ffmpeg
set -e
cd "$(dirname "$0")"

echo "▸ 檢查 ffmpeg…"
if ! command -v ffmpeg >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then
    echo "  沒裝,用 Homebrew 安裝 ffmpeg(抽 MV 音軌當導唱用)"
    brew install ffmpeg
  else
    echo "  ⚠️ 找不到 ffmpeg 也找不到 Homebrew。請先裝 Homebrew(https://brew.sh)再重跑本腳本。"
    exit 1
  fi
else
  echo "  已安裝:$(ffmpeg -version | head -1)"
fi

echo "▸ 安裝 Node 依賴…"
if ! command -v npm >/dev/null 2>&1; then
  echo "  ⚠️ 找不到 npm,請先安裝 Node.js(brew install node)"
  exit 1
fi
npm install --no-audit --no-fund

mkdir -p tracks data
echo ""
echo "✅ 安裝完成。把「曲名.mp4 + 曲名.inst.mp3」丟進 tracks/,然後 ./start.sh 開演。"
