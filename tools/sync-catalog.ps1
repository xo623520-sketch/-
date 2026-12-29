#requires -Version 7.0
[CmdletBinding()]
param([switch]$Preview)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$base=Join-Path $root '01-蒼藍幻想'
if(!(Test-Path -LiteralPath $base)){return}
$current=Join-Path $base '新版'
$history=Join-Path $root '04-歷史版本封存'
$archive=Join-Path $history '進度包舊版'
$inbox=Join-Path $root '02-奶茶更新放這裡'
foreach($dir in $base,$current,$history,$archive,$inbox){
 $obj=Get-Item -LiteralPath $dir -Force
 if(!$obj.PSIsContainer -or $obj.LinkType -or $obj.FullName -cne $dir){throw "非正常資料夾 $dir"}
}
if(Get-ChildItem -LiteralPath $base,$inbox,$archive -Force -Recurse -Attributes ReparsePoint){throw '進度包包含連結，請先確認路徑'}
$allowed='01-現行規格','02-拍板圖片','03-分類素材','04-參考資料','05-原始壓縮包'
$live=@(foreach($dir in $allowed){Get-ChildItem -LiteralPath (Join-Path $current $dir) -Recurse -File})
$queue=@(Get-ChildItem -LiteralPath $inbox -File -Recurse|Sort-Object LastWriteTimeUtc -Descending)
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$hash=@{}
foreach($file in $live){$hash[$file.FullName]=(Get-FileHash -LiteralPath $file.FullName).Hash}
foreach($same in ($hash.GetEnumerator()|Group-Object Value|Where-Object Count -gt 1)){
 $names=$same.Group.Name|ForEach-Object {[IO.Path]::GetRelativePath($current,$_)}
 Write-Output ('相同內容，分用途保留 '+($names -join '、'))
}
foreach($outside in Get-ChildItem -LiteralPath $base -Force){
 if($outside.Name -notin '新版','00-資料總覽.html','啟動遊戲.lnk','開發規格.lnk'){Write-Warning ('外層新增資料待整理 '+$outside.Name)}
}
function Move-ReviewedFile([string]$Source,[string]$Target){
 $full=[IO.Path]::GetFullPath($Target)
 if((!$Source.StartsWith($current+'\') -and !$Source.StartsWith($inbox+'\')) -or (!$full.StartsWith($archive+'\') -and !$full.StartsWith($current+'\')) -or (Test-Path -LiteralPath $full)){throw "路徑有衝突 $full"}
 if(!$Preview){
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($full))|Out-Null
  Move-Item -LiteralPath $Source -Destination $full -ErrorAction Stop
 }
}
foreach($file in $queue){
 $rel=[IO.Path]::GetRelativePath($inbox,$file.FullName)
 $digest=(Get-FileHash -LiteralPath $file.FullName).Hash
 if(!$file.Length -or $file.Extension -notin '.webp','.jpg','.jpeg','.png','.md','.txt','.zip','.mp4','.glb','.ogg','.wav','.mp3'){Write-Warning "待核對 $rel";continue}
 $exact=Join-Path $current $rel
 $matchesByName=@($hash.Keys|Where-Object {[IO.Path]::GetFileName($_) -eq $file.Name})
 $target=$null
 if($allowed -contains ($rel -split '\\')[0]){$target=$exact}
 elseif($rel -eq $file.Name -and $matchesByName.Count -eq 1){$target=$matchesByName[0]}
 if(!$target){Write-Warning "待分類或核對用途 $rel";continue}
 if($hash[$target] -eq $digest){
  Move-ReviewedFile $file.FullName (Join-Path $archive "$stamp\重複副本\$rel")
  Write-Output "相同副本已辨識 $rel"
  continue
 }
 if($hash.ContainsKey($target)){
  $prior=Get-Item -LiteralPath $target
  if($prior.LastWriteTimeUtc -ge $file.LastWriteTimeUtc){Write-Warning "時間較早或相同，保留待確認 $rel";continue}
  $saved=Join-Path $archive ($stamp+'\被取代\'+[IO.Path]::GetRelativePath($current,$target))
  Move-ReviewedFile $target $saved
  try{Move-ReviewedFile $file.FullName $target}
  catch{if(!$Preview -and !(Test-Path -LiteralPath $target)){Move-Item -LiteralPath $saved -Destination $target};throw}
 }else{Move-ReviewedFile $file.FullName $target}
 if(!$Preview){$hash[$target]=$digest}
 Write-Output "更新項目 $rel"
}
if(!$Preview){
 node (Join-Path $PSScriptRoot 'catalog.cjs')
 if($LASTEXITCODE -ne 0){throw '索引建立失敗'}
}

# 跨分類比對僅產出本機報告，不依同名自動取代不同用途的檔案。
if($Preview){node "$PSScriptRoot/workspace-catalog.cjs" --preview}
else{node "$PSScriptRoot/workspace-catalog.cjs"}
if($LASTEXITCODE -ne 0){throw '工作目錄查重失敗'}
