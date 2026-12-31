# 蒼藍幻想｜櫻花噴泉 3D 試玩版

遊戲版本只依 [現行設計規格](DESIGN.md)。直接開啟 index.html，進度保存在該瀏覽器。本機歷史規格見 04-歷史版本封存／規格基準-cd1b6b1。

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

### 工作目錄總覽
開啟根目錄「00-遊戲創作總覽.html」可搜尋原位程式、素材與重複檔案。01 和 02 分別為正式資料與收件目錄。執行 node tools/workspace-catalog.cjs 只刷新本機總覽。發布時自動核對。查重針對開發素材、根目錄常用檔案及遊戲資源，排除私人資料、瀏覽器設定、獨立工程內部及壓縮檔內部。相同內容可能用於不同位置，跨目錄比對只列出供核對。

## 五區整理（優先於舊路徑）
01-蒼藍幻想內的新版存放現行規格和拍板素材。新檔統一放根目錄 02-奶茶更新放這裡。03-美術與企劃資料內保留分類來源，04-歷史版本封存收納舊版、測試與去重紀錄，05-其他專案收納獨立工具。00-遊戲創作總覽.html 可搜尋原位檔案。遊戲入口、程式依賴和其他工程留在根目錄，檔案總管預設隱藏技術項目，盤點時請使用 Get-ChildItem -Force。查重比對實際內容，保留程式引用和唯一資料。
