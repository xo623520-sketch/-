# 星辰王國｜櫻花噴泉 3D 試玩版

直接開啟 index.html 或雙擊 tools/start-kingdom.cmd。首次遇到 raw.githack 外部內容提示，核對網址後按 Open the page。

點地尋路或用搖桿與 WASD，拖曳轉鏡頭，滾輪縮放。按 E 交談，空白鍵攻擊，Q 技能，R 護盾。從主畫面開啟任務領取每日狩獵獎勵。背包側欄的序號頁可輸入 STAR20，每名本機角色一次。

## 星辰王國 · 每日狩獵修繕

一般野外傳送 $5000，回村一律免費，世界 BOSS 報名仍為 $25000。移除祭壇導航，保留場內報名員。角色職業與性別建立後固定，用角色或設置的登出換角回選角。

每日以角色及裝置當地日期計算。所有地區合計每擊殺 50 隻可領一次，每日上限 20 次，額外進度保留至午夜。領取時按角色等級在主武器和衣甲之間二選一，同時發紅藥水 20 瓶及經驗。任一品項放不進背包時不扣進度。角色上限 50。裝備屬性待 Boss 拍板，強化至 +4 必成，其後 20%，失敗銷毀裝備，上限 +10。

點怪、點名牌或使用攻擊鍵追擊。點野生寵物攻擊到殘血後停手，再靠近按捕捉。捕獲後預設跟隨助戰，可在寵物頁改為跟隨或待命。商人只開商店，主畫面分開背包、角色、任務與裝備。活動碼 STAR20 每名本機角色限兌換紅藥水 20 瓶一次。跨裝置防重領需伺服器支援。

按住 Shift 或推滿搖桿奔跑。從噴泉向南走可到市集水道，橋上通行，河岸禁止穿越。按 B 開背包、M 開地圖、K 開技能、P 開寵物、C 開本機角色。F1–F8 可重新配置。掛機時手動移動即停止，選單開啟時暫停戰鬥。

角色資料只存在當前瀏覽器與網站來源，請勿在不同分頁同時操作同名角色。分頁組隊與聊天限本機測試，沒有跨裝置同步。Godot 內部測試版另存。執行 node tools/check.cjs 驗收網頁。

## 以下為歷史紀錄，交付以上述入口為準

# 星辰王國（暫名）｜Godot 首發縮減版

用 Godot 4.8 開啟 [既有工程](興辰王國/project.godot) 後按 F5。本機亦可從根目錄以 PowerShell 7 執行 `./tools/play-village.ps1`。也能雙擊 tools/start-kingdom.cmd。使用本機帳號建立角色，M 地圖選目的地後步行至傳送師，按對話再確認扣款。右鍵轉視角，滾輪縮放。遊戲使用與興辰王國同層的首發圖片包，缺圖顯示文字。詳見[驗收與補件](tools/first-release.md)。

[首發規格](tools/launch-scope.md) · [模型清單](興辰王國/assets/models/catalog.md) · 驗收執行 `./tools/check-kingdom.ps1`。

## 以下是舊版 Three.js 原型，與 Godot 分開執行

# 星辰王國（暫名）｜3D 單機戰鬥試煉

開啟 index.html，使用支援 WebGL 的橫向瀏覽器。點地直行，遇障礙物需自行繞行。拖曳旋轉鏡頭，使用＋／－或滾輪縮放。按回正重設視角。觸控搖桿或 WASD 可連續行走。

村莊左側武器商人提供試用長劍，右側傳送師通往櫻花林與世界 BOSS 地圖。點選怪物後自行接近，空白鍵普攻，Q 重擊斬，E 與最近的 NPC 交談。手機可直接點選操作。首領地圖需另找報名員。金幣與裝備每次重載重設。尚無帳號與多人服務。離開時以 star3d:walk:v1 儲存本機座標，保留原 sk_v3_save。舊版入口及測試封存於 1d10573。Three.js 0.160.1 隨附於 data，授權見 data/three-LICENSE.txt。場景由 data/main3d.js 載入，戰鬥與試煉由 data/adventure.js 控制。

## 高清美術預覽

開啟 [新手村美術預覽](data/vista.html)，橫向查看，使用視角選單、拖曳、滾輪或雙指縮放。點場景可隱藏或叫出選單。美術預覽與可玩版分開，不存取角色存檔。

## 開發環境

唯一開發目錄為 `D:\遊戲創作`。開啟專案後先讀 [AGENTS.md](AGENTS.md) 和 [DESIGN.md](DESIGN.md)，再檢查目前分支 `xo623520-sketch-game-project-init` 及遠端 [xo623520-sketch/-](https://github.com/xo623520-sketch/-)。保留所有既有工作樹。

- 遊戲入口為 index.html。原有的 atlas0–6.js 與 stride0–5.js 保留原路徑。
- 新功能依需求加入 data/，素材放 assets/，樣式放 css/。不要執行舊產生器覆蓋入口。
- 根目錄有不屬於網頁遊戲的工具與測試資料。.gitignore 預設排除未列入的根目錄項目。日後如需新增根目錄檔案，先檢查授權與內容，再明確更新清單。
- 使用 Git、GitHub CLI、Node.js 26、PowerShell 7 及 Edge 或 Chrome。認證由 GitHub CLI 處理，勿在專案內存放憑證。

## 測試與提交

在專案根目錄執行 `node tools/check.cjs`。測試會使用隔離的瀏覽器資料夾，檢查入口引用、腳本語法、地圖、背包、戰鬥獎勵、存檔及讀檔。另須依實際變更驗證對應功能。

依 AGENTS.md 在每次完成修改、更新 CHANGELOG.md 並審閱差異後，由開發助手主動執行下列流程。範例中的檔案及訊息應換成本次實際變更。這是開發流程，不是監控所有檔案的背景服務。

```powershell
# Claude Code 使用 -Agent Claude，取得票號後再開始修改
$ticket = ./tools/edit-lock.ps1 Start -Agent Codex -Task '更新專案說明'
./tools/publish.ps1 -Ticket $ticket -Files @('README.md','CHANGELOG.md') -Message '更新專案說明' -CheckOnly
./tools/publish.ps1 -Ticket $ticket -Files @('README.md','CHANGELOG.md') -Message '更新專案說明'
./tools/edit-lock.ps1 End -Ticket $ticket
```

如已建立本機提交，先核對未推送的內容，再以 `./tools/publish.ps1 -Ticket $ticket -PushExisting` 續傳。遇到分歧、保護規則或權限問題時停止並照正式流程處理，不強制推送。

推送後另行核對發布來源。可執行 `node tools/check.cjs 完整提交SHA` 檢查 RawGitHack 固定版本。首次開啟可能出現外部內容提示。固定 SHA 網址不會自動切到新版本。

## Claude Code

從同一專案執行 `./tools/start-claude.ps1`。加上 `-Check` 可檢查共用工具和分支。啟動器僅調整本次程序的環境。若 Codex 內建工具位置改變，請重新確認路徑。首次提示信任專案或匯入規則時，先核對位置與文件。

編輯鎖適用於遵循工作流程的助手，無法阻止外部程式直接改檔。若只需要推送先前提交，在取得新工作票號後使用 PushExisting，完成後釋放。
