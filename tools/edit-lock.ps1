#requires -Version 7.0
[CmdletBinding()]
param(
 [Parameter(Mandatory)][ValidateSet('Start','Status','Verify','End')][string]$Action,
 [ValidateSet('Codex','Claude')][string]$Agent,
 [string]$Ticket,
 [string]$Task
)
$ErrorActionPreference='Stop'
$root='D:\遊戲創作'
$branch='xo623520-sketch-game-project-init'
if((Get-Location).Path -ne $root -or (Resolve-Path "$PSScriptRoot\..").Path -ne $root){throw '請使用原始 D 槽專案'}
$path=Join-Path $root '.game-edit.lock'
if($Action -eq 'Start'){
 if(!$Agent -or !$Task){throw '需要助手名稱和工作摘要'}
 if((git branch --show-current) -cne $branch -or (git remote get-url origin) -cne 'https://github.com/xo623520-sketch/-.git'){throw '分支或遠端不符'}
 $base=git rev-parse HEAD
 if($LASTEXITCODE -ne 0){throw '無法讀取 HEAD'}
 $state=[ordered]@{agent=$Agent;task=$Task;head=$base;started=(Get-Date -Format o);ticket=[guid]::NewGuid().ToString('N')}
 $bytes=[Text.Encoding]::UTF8.GetBytes(($state|ConvertTo-Json))
 try{$stream=[IO.File]::Open($path,'CreateNew','Write','None')}catch{throw '無法取得編輯鎖，請查詢 Status，勿覆寫或搶鎖'}
 try{$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
 return $state.ticket
}
if($Action -eq 'Status'){
 if(Test-Path -LiteralPath $path){Get-Content -Raw -LiteralPath $path|ConvertFrom-Json|Select-Object agent,task,head,started}else{'目前無編輯鎖'}
 return
}
$state=Get-Content -Raw -LiteralPath $path|ConvertFrom-Json
if(!$Ticket -or $state.ticket -cne $Ticket){throw '編輯鎖不屬於本次工作'}
if($Action -eq 'Verify'){
 if($state.head -ne (git rev-parse HEAD)){throw '取得編輯鎖後 HEAD 已改變，請重新檢查差異'}
 return
}
Remove-Item -LiteralPath $path
