#requires -Version 7.0
[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$Ticket,
 [string[]]$Files=@(),
 [string]$Message,
 [switch]$CheckOnly,
 [switch]$PushExisting
)
$ErrorActionPreference='Stop'
function Invoke-CheckedCommand {
 param([string]$Program,[string[]]$Arguments)
 & $Program @Arguments
 if($LASTEXITCODE -ne 0){throw "$Program 執行失敗，已停止"}
}
$branch='xo623520-sketch-game-project-init'
$repo='xo623520-sketch/-'
$root='D:\遊戲創作'
if((Get-Location).Path -ne $root -or (Resolve-Path "$PSScriptRoot\..").Path -ne $root){throw '請在 D 槽原始專案執行'}
if((git rev-parse --show-toplevel) -replace '/','\' -ne $root){throw 'Git 根目錄不符'}
if((git branch --show-current) -cne $branch){throw '分支不符'}
foreach($url in @((git remote get-url origin),(git remote get-url --push origin))){
 if($url -cne "https://github.com/$repo.git"){throw 'origin 不符'}
}
& "$PSScriptRoot/edit-lock.ps1" Verify -Ticket $Ticket
$gh=(Get-Command gh -ErrorAction SilentlyContinue).Source
if(!$gh){$gh="$env:ProgramFiles\GitHub CLI\gh.exe"}
Invoke-CheckedCommand $gh @('auth','status','--hostname','github.com','--active','--json','hosts','--jq','.hosts["github.com"][] | {login,active,state}')
$account=Invoke-CheckedCommand $gh @('api','user','--jq','.login')
if($account -ne 'xo623520-sketch'){throw 'GitHub 使用者不符'}
$canWrite=Invoke-CheckedCommand $gh @('api',"repos/$repo",'--jq','.permissions.push')
if($canWrite -ne 'true'){throw '儲存庫沒有寫入權限'}
Invoke-CheckedCommand git @('fetch','origin')
$ref="refs/heads/$branch"
$remote=Invoke-CheckedCommand git @('ls-remote','--heads','origin',$ref)
$base=if($remote){($remote -split '\s+')[0]}else{git rev-parse origin/main}
Invoke-CheckedCommand git @('merge-base','--is-ancestor',$base,'HEAD')
git status --short
git diff --stat $base
if(git diff --cached --name-only){throw '已有暫存變更，請先核對內容'}
if($PushExisting){
 if(git status --porcelain){throw '尚有變更未提交'}
 $Files=@(git -c core.quotePath=false diff --name-only "$base..HEAD")
}else{
 if(!$Files.Count -or !$Message -or $Message -notmatch '[\p{IsCJKUnifiedIdeographs}]'){throw '需要列出本次檔案及中文提交訊息'}
 if(git rev-list "$base..HEAD"){throw '已有尚未推送的提交，請先檢查'}
}
if($Files -cnotcontains 'CHANGELOG.md'){throw '需要更新 CHANGELOG.md'}
# 已核准的封存只接受基準提交內同路徑且內容相符的原檔。
$archived=@{}
function Get-ReviewedHashes {
 $original=@{}
 $paths=@($archived.Keys | Sort-Object)
 if($paths.Count){
  foreach($line in (Invoke-CheckedCommand git @('-c','core.quotePath=false','ls-tree','-r',$baseline))){
   if($line -match 'blob ([a-f0-9]+)\t(.+)$'){$original[$Matches[2]]=$Matches[1]}
  }
  # Godot 的 .gitattributes 隨工程移動，使用封存路徑套用原有 LF 規則。
  $copies=@($paths | ForEach-Object {$archived[$_]})
  $actual=@(Invoke-CheckedCommand git (@('hash-object','--')+$copies))
  if($actual.Count -ne $paths.Count){throw '封存雜湊數量不符'}
  for($i=0;$i -lt $paths.Count;$i++){
   $f=$paths[$i]
   if(Test-Path -LiteralPath $f){throw "已封存檔案重新出現 $f"}
   # 此檔原有的 CRLF 規則仍在 tools/.gitattributes。
   if($f -ceq 'tools/start-kingdom.cmd'){$actual[$i]=Invoke-CheckedCommand git @('hash-object',"--path=$f",'--',$copies[$i])}
   if($actual[$i] -cne $original[$f]){throw "封存原檔與基準不符 $f"}
  }
 }
 foreach($path in $Files){
  if($archived.ContainsKey($path)){$original[$path]}else{(Get-FileHash -LiteralPath $path).Hash}
 }
}
foreach($f in $Files){
 if($f -notmatch '^(\.gitignore|AGENTS\.md|CLAUDE\.md|DESIGN\.md|CHANGELOG\.md|README\.md|index\.html|興辰王國/(project\.godot|Main\.tscn|[a-z_]+\.gd(\.uid)?|icon\.svg|\.gitignore|assets/models/catalog\.md)|atlas[0-6]\.js|stride[0-5]\.js|(data|assets|css|tools)/[\w./ -]+)$' -or $f.Contains('..')){throw "不允許的路徑 $f"}
 if(!(Test-Path -LiteralPath $f)){
  $baseline='f6743f2ee584f87f6105bc8ae18b3a1a793e9208'
  if($base -cne $baseline -or $f -notmatch '^(興辰王國/|data/|css/|assets/|tools/|atlas[0-6]\.js$|stride[0-5]\.js$)'){throw "未核准封存 $f"}
  $copy=Join-Path $root "04-歷史版本封存/2027-01-01-f6743f2/$f"
  if(!(Test-Path -LiteralPath $copy -PathType Leaf) -or (Get-Item -Force -LiteralPath $copy).LinkType){throw "缺少封存檔 $f"}
  $archived[$f]=[IO.Path]::GetRelativePath($root,$copy).Replace('\','/')
  continue
 }
 if(!(Test-Path -LiteralPath $f -PathType Leaf) -or (Get-Item -Force -LiteralPath $f).LinkType){throw "需要人工檢查刪除或連結 $f"}
 git check-ignore --no-index -q -- $f
 if($LASTEXITCODE -ne 1){throw "檔案被排除 $f"}
 if(Select-String -LiteralPath $f -Quiet -Pattern '-----BEGIN (?:\w+ )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{32,}|github_pat_[a-zA-Z0-9_]{40,}'){throw "可能包含密鑰 $f"}
}
if(!$CheckOnly){& "$PSScriptRoot/sync-catalog.ps1"}
$before=@(Get-ReviewedHashes) -join ','
Invoke-CheckedCommand node @('tools/check.cjs')
& "$PSScriptRoot/edit-lock.ps1" Verify -Ticket $Ticket
$after=@(Get-ReviewedHashes) -join ','
if($before -ne $after){throw '測試期間檔案被改動，請重新測試'}
if(!$PushExisting){
 Invoke-CheckedCommand git (@('--literal-pathspecs','add','--dry-run','--')+$Files)
 if(!$CheckOnly){
  Invoke-CheckedCommand git (@('--literal-pathspecs','add','--')+$Files)
  Invoke-CheckedCommand git @('diff','--cached','--check')
  $staged=@(git diff --cached --name-only)
  if(!$staged.Count -or $staged -cnotcontains 'CHANGELOG.md' -or (git status --porcelain | Where-Object {$_ -match '^.([^ ])'})){throw '暫存內容或未提交項目需要檢查'}
  Invoke-CheckedCommand git @('commit','-m',$Message)
 }
}
Invoke-CheckedCommand git @('push','--dry-run','origin',"HEAD:$ref")
if($CheckOnly){return}
if(git status --porcelain){throw '提交後有額外變更，暫停上傳'}
Invoke-CheckedCommand git @('push','--set-upstream','origin',"HEAD:$ref")
$sha=git rev-parse HEAD
$confirmed=Invoke-CheckedCommand git @('ls-remote','--heads','origin',$ref)
if(($confirmed -split '\s+')[0] -ne $sha){throw '遠端提交未同步'}
Write-Output "遠端已確認 $branch $sha"
& "$PSScriptRoot/sync-catalog.ps1" -Preview
Invoke-CheckedCommand $gh @('api',"repos/$repo",'--jq','{default_branch,has_pages}')
Write-Output '推送已完成，網站發布結果須另行核對。'
