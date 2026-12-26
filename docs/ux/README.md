# Encore 介面對照與覆蓋清單

基準版本 `dd23aaf`，新版介面 `4918f14`，之後的 `998b1a9` 只修正程式複審找到的問題，抽拍 6 個受影響的狀態與這批圖比對，沒有可見差異。99 個情境各有桌機 1440 × 900 和手機 390 × 844 兩組對照，共 198 組。手機為瀏覽器視窗模擬。圖中採用合成歌曲、票數、裝置、範例網址和靜音測試影片。

之後的 `9653322` 修正補審找到的兩個問題，新增下面 4 個情境、8 組對照，抽拍 4 個既有的耳機狀態，畫面與原圖相同（播放秒數除外）。

## 補審修正對照

這 4 個情境的 Before 是審查時的版本 `8659291`，不是最初的 `dd23aaf`。裝置與輸出路由都是模擬，素材無聲。

| 情境 | 桌機 | 手機 |
| --- | --- | --- |
| 耳機中斷後重新整理，再繼續演奏 | [Before](before-host-reroute-desktop.png) / [After](after-host-reroute-desktop.png) | [Before](before-host-reroute-mobile.png) / [After](after-host-reroute-mobile.png) |
| 刪除有票的臨時歌 | [Before](before-host-deletevotes-desktop.png) / [After](after-host-deletevotes-desktop.png) | [Before](before-host-deletevotes-mobile.png) / [After](after-host-deletevotes-mobile.png) |
| 投過的歌被刪除後看「我的票」 | [Before](before-audience-deleted-desktop.png) / [After](after-audience-deleted-desktop.png) | [Before](before-audience-deleted-mobile.png) / [After](after-audience-deleted-mobile.png) |
| 刪除後加回同名歌曲 | [Before](before-audience-readded-desktop.png) / [After](after-audience-readded-desktop.png) | [Before](before-audience-readded-mobile.png) / [After](after-audience-readded-mobile.png) |

## 對照方式

- 「觀眾投票與排序選項」會沿用舊版觀眾首頁作為同一起點。舊版沒有對應的選項入口或功能，桌機和手機的 Before 分別與該尺寸首頁為同一張圖。
- 舊版點歌直接送出，沒有確認與一鍵投票的切換。提早收尾的舊版對照沿用停止後畫面，當時沒有手動標記已演奏的功能。
- 舊版沒有公開 Wi-Fi 名稱設定，使用觀眾入口與待機看板作為起點。
- 原生清票、加歌及刪歌對話框無法納入舊版截圖。對照使用觸發前畫面，已核對原生提示文字並取消。
- 斷線、回覆遺失、裝置和媒體失敗採用隔離模擬。未驗證實體音訊分流、遠距掃碼、讀屏或實體手機。
- 舊版沒有「待演奏」「我的票」、重試連線或音訊就緒檢查，採用相同資料下的清單、斷線或裝置設定畫面。舊版投票送出時先顯示加票結果，新版等待伺服器確認。
- 「分流測試後核對音響和耳機」使用模擬測試音。舊版沒有人工確認，「演奏者確認兩路聲音正確」的 Before 沿用同一尺寸測試後的畫面。伴奏音量為零時，舊版會直接播放。
- 兩版都在 0:12 操作停止或重播。舊版直接從頭播放，新版支援續播，從頭播放前會確認。曲終後的最新推薦保留原票數。
- 觀眾頁與控台兩種尺寸全部重拍。看板本版未改動，沿用同條件原圖，並抽驗逐像素相同。測試演奏中移除耳機和提前收尾，兩版都在 0:12 操作。
- 舊版選歌即開播，耳機設定對照沿用同一首歌播放後的裝置選單。舊版沒有略過測試的確認或導唱重試，Before 分別沿用同尺寸接回裝置和導唱失敗的畫面。
- 舊版沒有收尾確認或進度復原，Before 分別沿用 0:12 演奏中和停止後的畫面。偏移對照在兩路測試後均調為提前 10 毫秒。
- 停止後選取另一首，兩版都在 0:12 停止並點選第二首歌名。伴奏檔恢復後重試原曲，舊版按曲目列開吹，新版按提示中的重試。
- 兩版都模擬拒絕及允許讀取裝置，舊版分別實拍，選單收合時兩種結果畫面相同。演奏中搜尋「夏日」時兩版皆正在播放「晚風穿過竹林」。
- 演奏中接回耳機和只測耳機為新增情境。兩版都在 0:12 移除再接回同一副模擬耳機。舊版接回後沒有靜音保護，演奏中按「測試兩路」只提示播放中不能測試。新版可只送短音到耳機，伴奏不中斷。
- 舊版桌機的裝置、測試、偏移及快捷鍵畫面改用未捲動的首屏，呈現演奏者實際看到的範圍。先前取圖時的程式捲動會讓頁面上移。
- 演奏中確認開新一輪為新增情境。舊版清票使用瀏覽器原生對話框，截圖工具無法納入，Before 沿用同尺寸 0:12 演奏中的畫面。
- 桌機的混音列常駐在播放區上方，「控台混音」的桌機 After 與控台待機為同一畫面，手機則是獨立分頁。
- 測試音聽起來不對時的修正選項為新增情境。舊版測試後沒有人工確認或修正選項，Before 沿用同尺寸測試後的畫面。
- 新版停止後按「完成」會直接標記並可復原，結果見「提早收尾後標為已演奏」。
- 舊版按「開啟看板」會直接開啟，沒有詢問 Wi-Fi 名稱，「未公告 Wi-Fi 時開啟看板」的 Before 沿用控台待機畫面。
- 舊版清票後沒有復原入口，「開新一輪後可復原清票」兩版都在同一份票數清空後取圖。
- 舊版按一次「停止」就會中斷，「演奏中第一次按停止」的 Before 沿用同尺寸停止後的畫面。零票的觀眾頁與看板，兩版都在同一份票數清空後取圖。
- 舊版沒有兩路同播節拍，也不會接回重新整理前的進度，兩個新增情境的 Before 分別沿用同尺寸調整偏移與控台待機的畫面。
- 舊版看板中斷時，控台畫面與從未開過看板相同，「演奏中看板連線中斷」的 Before 沿用同尺寸 0:12 演奏中的畫面。新版以真實看板連線再關閉取圖。
- 「演奏長歌名」使用沒有導唱檔的歌。舊版遇到這類歌曲無法播放，會誤報瀏覽器擋住自動播放，按解鎖也無效，Before 為實際結果。「演奏中伺服器斷線」兩版都在 0:12 中斷連線。「演奏中一鍵投票」舊版點歌曲即投出，新版按 +1。
- 「新一輪還沒有票」與「看板等待第一票」的 4 張 Before 是後來補拍的，取圖時間紀錄已遺失，圖檔仍在。

## 逐情境對照

| 情境 | 桌機 | 手機 |
| --- | --- | --- |
| 觀眾點歌 | [Before](before-audience-desktop.png) / [After](after-audience-desktop.png) | [Before](before-audience-mobile.png) / [After](after-audience-mobile.png) |
| 觀眾點歌中顯示演出曲目 | [Before](before-audience-playing-desktop.png) / [After](after-audience-playing-desktop.png) | [Before](before-audience-playing-mobile.png) / [After](after-audience-playing-mobile.png) |
| 演奏控制台 | [Before](before-host-desktop.png) / [After](after-host-desktop.png) | [Before](before-host-mobile.png) / [After](after-host-mobile.png) |
| 看板待機 | [Before](before-screen-desktop.png) / [After](after-screen-desktop.png) | [Before](before-screen-mobile.png) / [After](after-screen-mobile.png) |
| 看板播放 MV | [Before](before-screen-playing-desktop.png) / [After](after-screen-playing-desktop.png) | [Before](before-screen-playing-mobile.png) / [After](after-screen-playing-mobile.png) |
| 看板純伴奏 | [Before](before-screen-instrumental-desktop.png) / [After](after-screen-instrumental-desktop.png) | [Before](before-screen-instrumental-mobile.png) / [After](after-screen-instrumental-mobile.png) |
| 投過一票 | [Before](before-audience-voted-desktop.png) / [After](after-audience-voted-desktop.png) | [Before](before-audience-voted-mobile.png) / [After](after-audience-voted-mobile.png) |
| 三票用完 | [Before](before-audience-spent-desktop.png) / [After](after-audience-spent-desktop.png) | [Before](before-audience-spent-mobile.png) / [After](after-audience-spent-mobile.png) |
| 觀眾斷線 | [Before](before-audience-offline-desktop.png) / [After](after-audience-offline-desktop.png) | [Before](before-audience-offline-mobile.png) / [After](after-audience-offline-mobile.png) |
| 投票回應遺失 | [Before](before-audience-unconfirmed-desktop.png) / [After](after-audience-unconfirmed-desktop.png) | [Before](before-audience-unconfirmed-mobile.png) / [After](after-audience-unconfirmed-mobile.png) |
| 控台混音 | [Before](before-host-mixer-desktop.png) / [After](after-host-mixer-desktop.png) | [Before](before-host-mixer-mobile.png) / [After](after-host-mixer-mobile.png) |
| 移除導唱耳機 | [Before](before-host-lost-desktop.png) / [After](after-host-lost-desktop.png) | [Before](before-host-lost-mobile.png) / [After](after-host-lost-mobile.png) |
| 同路輸出按開吹 | [Before](before-host-route-desktop.png) / [After](after-host-route-desktop.png) | [Before](before-host-route-mobile.png) / [After](after-host-route-mobile.png) |
| 控台暫停 | [Before](before-host-paused-desktop.png) / [After](after-host-paused-desktop.png) | [Before](before-host-paused-mobile.png) / [After](after-host-paused-mobile.png) |
| 停止後的恢復入口 | [Before](before-host-stopped-desktop.png) / [After](after-host-stopped-desktop.png) | [Before](before-host-stopped-mobile.png) / [After](after-host-stopped-mobile.png) |
| 演出中換歌 | [Before](before-host-switch-desktop.png) / [After](after-host-switch-desktop.png) | [Before](before-host-switch-mobile.png) / [After](after-host-switch-mobile.png) |
| 曲終與下一步 | [Before](before-host-ended-desktop.png) / [After](after-host-ended-desktop.png) | [Before](before-host-ended-mobile.png) / [After](after-host-ended-mobile.png) |
| 搜尋無結果 | [Before](before-host-miss-desktop.png) / [After](after-host-miss-desktop.png) | [Before](before-host-miss-mobile.png) / [After](after-host-miss-mobile.png) |
| 觀眾暫停狀態 | [Before](before-audience-paused-desktop.png) / [After](after-audience-paused-desktop.png) | [Before](before-audience-paused-mobile.png) / [After](after-audience-paused-mobile.png) |
| 看板暫停狀態 | [Before](before-screen-paused-desktop.png) / [After](after-screen-paused-desktop.png) | [Before](before-screen-paused-mobile.png) / [After](after-screen-paused-mobile.png) |
| 看板倒數 | [Before](before-screen-countdown-desktop.png) / [After](after-screen-countdown-desktop.png) | [Before](before-screen-countdown-mobile.png) / [After](after-screen-countdown-mobile.png) |
| 控台清票確認 | [Before](before-host-confirm-desktop.png) / [After](after-host-confirm-desktop.png) | [Before](before-host-confirm-mobile.png) / [After](after-host-confirm-mobile.png) |
| 臨時加歌 | [Before](before-host-add-desktop.png) / [After](after-host-add-desktop.png) | [Before](before-host-add-mobile.png) / [After](after-host-add-mobile.png) |
| 觀眾空曲庫 | [Before](before-audience-empty-desktop.png) / [After](after-audience-empty-desktop.png) | [Before](before-audience-empty-mobile.png) / [After](after-audience-empty-mobile.png) |
| 控制台空曲庫 | [Before](before-host-empty-desktop.png) / [After](after-host-empty-desktop.png) | [Before](before-host-empty-mobile.png) / [After](after-host-empty-mobile.png) |
| 看板空曲庫 | [Before](before-screen-empty-desktop.png) / [After](after-screen-empty-desktop.png) | [Before](before-screen-empty-mobile.png) / [After](after-screen-empty-mobile.png) |
| 導唱媒體失敗 | [Before](before-host-guide-desktop.png) / [After](after-host-guide-desktop.png) | [Before](before-host-guide-mobile.png) / [After](after-host-guide-mobile.png) |
| 控台播放失敗 | [Before](before-host-failure-desktop.png) / [After](after-host-failure-desktop.png) | [Before](before-host-failure-mobile.png) / [After](after-host-failure-mobile.png) |
| 控台連線中斷 | [Before](before-host-offline-desktop.png) / [After](after-host-offline-desktop.png) | [Before](before-host-offline-mobile.png) / [After](after-host-offline-mobile.png) |
| 看板連線中斷 | [Before](before-screen-offline-desktop.png) / [After](after-screen-offline-desktop.png) | [Before](before-screen-offline-mobile.png) / [After](after-screen-offline-mobile.png) |
| 刪除臨時曲目 | [Before](before-host-delete-desktop.png) / [After](after-host-delete-desktop.png) | [Before](before-host-delete-mobile.png) / [After](after-host-delete-mobile.png) |
| 停止後再次播放 | [Before](before-host-resumed-desktop.png) / [After](after-host-resumed-desktop.png) | [Before](before-host-resumed-mobile.png) / [After](after-host-resumed-mobile.png) |
| 重連並核對未送達的票 | [Before](before-audience-verified-desktop.png) / [After](after-audience-verified-desktop.png) | [Before](before-audience-verified-mobile.png) / [After](after-audience-verified-mobile.png) |
| 控台票數分頁與排行 | [Before](before-host-votes-desktop.png) / [After](after-host-votes-desktop.png) | [Before](before-host-votes-mobile.png) / [After](after-host-votes-mobile.png) |
| 練習控制 | [Before](before-host-practice-desktop.png) / [After](after-host-practice-desktop.png) | [Before](before-host-practice-mobile.png) / [After](after-host-practice-mobile.png) |
| 耳機接回後保持靜音 | [Before](before-host-restored-desktop.png) / [After](after-host-restored-desktop.png) | [Before](before-host-restored-mobile.png) / [After](after-host-restored-mobile.png) |
| 重連並核對已計入的票 | [Before](before-audience-recorded-desktop.png) / [After](after-audience-recorded-desktop.png) | [Before](before-audience-recorded-mobile.png) / [After](after-audience-recorded-mobile.png) |
| 導唱裝置中斷後按 M | [Before](before-host-unmute-desktop.png) / [After](after-host-unmute-desktop.png) | [Before](before-host-unmute-mobile.png) / [After](after-host-unmute-mobile.png) |
| 停止後選擇從頭播放 | [Before](before-host-restart-desktop.png) / [After](after-host-restart-desktop.png) | [Before](before-host-restart-mobile.png) / [After](after-host-restart-mobile.png) |
| 觀眾固定順序 | [Before](before-audience-locked-desktop.png) / [After](after-audience-locked-desktop.png) | [Before](before-audience-locked-mobile.png) / [After](after-audience-locked-mobile.png) |
| 看板演奏中斷線 | [Before](before-screen-interrupted-desktop.png) / [After](after-screen-interrupted-desktop.png) | [Before](before-screen-interrupted-mobile.png) / [After](after-screen-interrupted-mobile.png) |
| 投票前確認 | [Before](before-audience-confirm-desktop.png) / [After](after-audience-confirm-desktop.png) | [Before](before-audience-confirm-mobile.png) / [After](after-audience-confirm-mobile.png) |
| 設定要公開的 Wi-Fi 名稱 | [Before](before-host-wifi-desktop.png) / [After](after-host-wifi-desktop.png) | [Before](before-host-wifi-mobile.png) / [After](after-host-wifi-mobile.png) |
| 看板顯示公開的 Wi-Fi 名稱 | [Before](before-screen-wifi-desktop.png) / [After](after-screen-wifi-desktop.png) | [Before](before-screen-wifi-mobile.png) / [After](after-screen-wifi-mobile.png) |
| 停止後改播其他曲目 | [Before](before-host-change-desktop.png) / [After](after-host-change-desktop.png) | [Before](before-host-change-mobile.png) / [After](after-host-change-mobile.png) |
| 展開鍵盤快捷鍵 | [Before](before-host-keys-desktop.png) / [After](after-host-keys-desktop.png) | [Before](before-host-keys-mobile.png) / [After](after-host-keys-mobile.png) |
| 觀眾確認本輪已演奏的歌 | [Before](before-audience-ended-desktop.png) / [After](after-audience-ended-desktop.png) | [Before](before-audience-ended-mobile.png) / [After](after-audience-ended-mobile.png) |
| 看板曲終排行 | [Before](before-screen-ended-desktop.png) / [After](after-screen-ended-desktop.png) | [Before](before-screen-ended-mobile.png) / [After](after-screen-ended-mobile.png) |
| 提早收尾後標為已演奏 | [Before](before-host-marked-desktop.png) / [After](after-host-marked-desktop.png) | [Before](before-host-marked-mobile.png) / [After](after-host-marked-mobile.png) |
| 切換為一鍵投票 | [Before](before-audience-direct-desktop.png) / [After](after-audience-direct-desktop.png) | [Before](before-audience-direct-mobile.png) / [After](after-audience-direct-mobile.png) |
| 觀眾投票與排序選項 | [Before](before-audience-options-desktop.png) / [After](after-audience-options-desktop.png) | [Before](before-audience-options-mobile.png) / [After](after-audience-options-mobile.png) |
| 看板演奏時長曲名進入前五名 | [Before](before-screen-long-desktop.png) / [After](after-screen-long-desktop.png) | [Before](before-screen-long-mobile.png) / [After](after-screen-long-mobile.png) |
| 調整伴奏和導唱輸出 | [Before](before-host-audio-desktop.png) / [After](after-host-audio-desktop.png) | [Before](before-host-audio-mobile.png) / [After](after-host-audio-mobile.png) |
| 演奏中按重播 | [Before](before-host-replay-desktop.png) / [After](after-host-replay-desktop.png) | [Before](before-host-replay-mobile.png) / [After](after-host-replay-mobile.png) |
| 觀眾查看待演奏的歌曲 | [Before](before-audience-next-desktop.png) / [After](after-audience-next-desktop.png) | [Before](before-audience-next-mobile.png) / [After](after-audience-next-mobile.png) |
| 查看已投的歌 | [Before](before-audience-mine-desktop.png) / [After](after-audience-mine-desktop.png) | [Before](before-audience-mine-mobile.png) / [After](after-audience-mine-mobile.png) |
| 尚未投票時查看我的票 | [Before](before-audience-nomine-desktop.png) / [After](after-audience-nomine-desktop.png) | [Before](before-audience-nomine-mobile.png) / [After](after-audience-nomine-mobile.png) |
| 投給已演奏的歌曲 | [Before](before-audience-encore-desktop.png) / [After](after-audience-encore-desktop.png) | [Before](before-audience-encore-mobile.png) / [After](after-audience-encore-mobile.png) |
| 投票送出中 | [Before](before-audience-sending-desktop.png) / [After](after-audience-sending-desktop.png) | [Before](before-audience-sending-mobile.png) / [After](after-audience-sending-mobile.png) |
| 中斷後手動重試 | [Before](before-audience-retry-desktop.png) / [After](after-audience-retry-desktop.png) | [Before](before-audience-retry-mobile.png) / [After](after-audience-retry-mobile.png) |
| 看板與兩路輸出已連線 | [Before](before-host-ready-desktop.png) / [After](after-host-ready-desktop.png) | [Before](before-host-ready-mobile.png) / [After](after-host-ready-mobile.png) |
| 靜音時檢查混音 | [Before](before-host-muted-desktop.png) / [After](after-host-muted-desktop.png) | [Before](before-host-muted-mobile.png) / [After](after-host-muted-mobile.png) |
| 載入歌曲 | [Before](before-host-loading-desktop.png) / [After](after-host-loading-desktop.png) | [Before](before-host-loading-mobile.png) / [After](after-host-loading-mobile.png) |
| 控台倒數 | [Before](before-host-countdown-desktop.png) / [After](after-host-countdown-desktop.png) | [Before](before-host-countdown-mobile.png) / [After](after-host-countdown-mobile.png) |
| 瀏覽器阻擋播放 | [Before](before-host-blocked-desktop.png) / [After](after-host-blocked-desktop.png) | [Before](before-host-blocked-mobile.png) / [After](after-host-blocked-mobile.png) |
| 待機時長曲名進榜 | [Before](before-screen-wide-desktop.png) / [After](after-screen-wide-desktop.png) | [Before](before-screen-wide-mobile.png) / [After](after-screen-wide-mobile.png) |
| 分流測試後核對音響和耳機 | [Before](before-host-tested-desktop.png) / [After](after-host-tested-desktop.png) | [Before](before-host-tested-mobile.png) / [After](after-host-tested-mobile.png) |
| 演奏者確認兩路聲音正確 | [Before](before-host-checked-desktop.png) / [After](after-host-checked-desktop.png) | [Before](before-host-checked-mobile.png) / [After](after-host-checked-mobile.png) |
| 曲終後核對票數與下一首 | [Before](before-host-result-desktop.png) / [After](after-host-result-desktop.png) | [Before](before-host-result-mobile.png) / [After](after-host-result-mobile.png) |
| 伴奏音量為零的開演提醒 | [Before](before-host-silent-desktop.png) / [After](after-host-silent-desktop.png) | [Before](before-host-silent-mobile.png) / [After](after-host-silent-mobile.png) |
| 從開演確認進入耳機設定 | [Before](before-host-return-desktop.png) / [After](after-host-return-desktop.png) | [Before](before-host-return-mobile.png) / [After](after-host-return-mobile.png) |
| 接回耳機後核對測試音 | [Before](before-host-heard-desktop.png) / [After](after-host-heard-desktop.png) | [Before](before-host-heard-mobile.png) / [After](after-host-heard-mobile.png) |
| 接回耳機後略過測試的確認 | [Before](before-host-skip-desktop.png) / [After](after-host-skip-desktop.png) | [Before](before-host-skip-mobile.png) / [After](after-host-skip-mobile.png) |
| 演奏中提早完成的入口 | [Before](before-host-active-desktop.png) / [After](after-host-active-desktop.png) | [Before](before-host-active-mobile.png) / [After](after-host-active-mobile.png) |
| 導唱失敗後重試成功 | [Before](before-host-recovered-desktop.png) / [After](after-host-recovered-desktop.png) | [Before](before-host-recovered-mobile.png) / [After](after-host-recovered-mobile.png) |
| 播放期間導唱耳機中斷 | [Before](before-host-unplugged-desktop.png) / [After](after-host-unplugged-desktop.png) | [Before](before-host-unplugged-mobile.png) / [After](after-host-unplugged-mobile.png) |
| 演奏中確認提早結束 | [Before](before-host-finish-desktop.png) / [After](after-host-finish-desktop.png) | [Before](before-host-finish-mobile.png) / [After](after-host-finish-mobile.png) |
| 撤銷收尾並復原進度 | [Before](before-host-revert-desktop.png) / [After](after-host-revert-desktop.png) | [Before](before-host-revert-mobile.png) / [After](after-host-revert-mobile.png) |
| 核對輸出後調整導唱提前 10 毫秒 | [Before](before-host-offset-desktop.png) / [After](after-host-offset-desktop.png) | [Before](before-host-offset-mobile.png) / [After](after-host-offset-mobile.png) |
| 停止後選取另一首但尚未改播 | [Before](before-host-selected-desktop.png) / [After](after-host-selected-desktop.png) | [Before](before-host-selected-mobile.png) / [After](after-host-selected-mobile.png) |
| 伴奏檔恢復後重試原曲 | [Before](before-host-retry-desktop.png) / [After](after-host-retry-desktop.png) | [Before](before-host-retry-mobile.png) / [After](after-host-retry-mobile.png) |
| 讀取耳機名稱被拒絕 | [Before](before-host-denied-desktop.png) / [After](after-host-denied-desktop.png) | [Before](before-host-denied-mobile.png) / [After](after-host-denied-mobile.png) |
| 允許讀取耳機名稱 | [Before](before-host-permitted-desktop.png) / [After](after-host-permitted-desktop.png) | [Before](before-host-permitted-mobile.png) / [After](after-host-permitted-mobile.png) |
| 演奏中搜尋其他曲目 | [Before](before-host-filtered-desktop.png) / [After](after-host-filtered-desktop.png) | [Before](before-host-filtered-mobile.png) / [After](after-host-filtered-mobile.png) |
| 演奏中接回導唱耳機 | [Before](before-host-rejoin-desktop.png) / [After](after-host-rejoin-desktop.png) | [Before](before-host-rejoin-mobile.png) / [After](after-host-rejoin-mobile.png) |
| 演奏中只測耳機後核對 | [Before](before-host-earcheck-desktop.png) / [After](after-host-earcheck-desktop.png) | [Before](before-host-earcheck-mobile.png) / [After](after-host-earcheck-mobile.png) |
| 演奏中確認開新一輪 | [Before](before-host-resetlive-desktop.png) / [After](after-host-resetlive-desktop.png) | [Before](before-host-resetlive-mobile.png) / [After](after-host-resetlive-mobile.png) |
| 測試音聽起來不對時的修正選項 | [Before](before-host-wrong-desktop.png) / [After](after-host-wrong-desktop.png) | [Before](before-host-wrong-mobile.png) / [After](after-host-wrong-mobile.png) |
| 未公告 Wi-Fi 時開啟看板 | [Before](before-host-announce-desktop.png) / [After](after-host-announce-desktop.png) | [Before](before-host-announce-mobile.png) / [After](after-host-announce-mobile.png) |
| 開新一輪後可復原清票 | [Before](before-host-cleared-desktop.png) / [After](after-host-cleared-desktop.png) | [Before](before-host-cleared-mobile.png) / [After](after-host-cleared-mobile.png) |
| 演奏中第一次按停止 | [Before](before-host-stoparm-desktop.png) / [After](after-host-stoparm-desktop.png) | [Before](before-host-stoparm-mobile.png) / [After](after-host-stoparm-mobile.png) |
| 新一輪還沒有票 | [Before](before-audience-fresh-desktop.png) / [After](after-audience-fresh-desktop.png) | [Before](before-audience-fresh-mobile.png) / [After](after-audience-fresh-mobile.png) |
| 看板等待第一票 | [Before](before-screen-fresh-desktop.png) / [After](after-screen-fresh-desktop.png) | [Before](before-screen-fresh-mobile.png) / [After](after-screen-fresh-mobile.png) |
| 兩路同播節拍並調整偏移 | [Before](before-host-beat-desktop.png) / [After](after-host-beat-desktop.png) | [Before](before-host-beat-mobile.png) / [After](after-host-beat-mobile.png) |
| 重新整理後接回進度 | [Before](before-host-reloaded-desktop.png) / [After](after-host-reloaded-desktop.png) | [Before](before-host-reloaded-mobile.png) / [After](after-host-reloaded-mobile.png) |
| 演奏中看板連線中斷 | [Before](before-host-boardlost-desktop.png) / [After](after-host-boardlost-desktop.png) | [Before](before-host-boardlost-mobile.png) / [After](after-host-boardlost-mobile.png) |
| 演奏長歌名 | [Before](before-host-longplay-desktop.png) / [After](after-host-longplay-desktop.png) | [Before](before-host-longplay-mobile.png) / [After](after-host-longplay-mobile.png) |
| 演奏中伺服器斷線 | [Before](before-host-liveoffline-desktop.png) / [After](after-host-liveoffline-desktop.png) | [Before](before-host-liveoffline-mobile.png) / [After](after-host-liveoffline-mobile.png) |
| 演奏中一鍵投票 | [Before](before-audience-directlive-desktop.png) / [After](after-audience-directlive-desktop.png) | [Before](before-audience-directlive-mobile.png) / [After](after-audience-directlive-mobile.png) |
