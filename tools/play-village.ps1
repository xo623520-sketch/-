param([switch]$Check)
$ErrorActionPreference='Stop'
$engine = if($env:GODOT_BIN){$env:GODOT_BIN}else{'D:\GODOT\Godot_v4.8-stable_win64_console.exe'}
$project = (Resolve-Path "$PSScriptRoot/../興辰王國").Path
if($Check){
 $log = & $engine --path $project --fixed-fps 60 --quit-after 1000 -- --check-village 2>&1
 $log
 if($LASTEXITCODE -or !($log -match 'VILLAGE CHECK obstacles=\d+ errors=\[\] renderer=mobile') -or ($log -match 'ERROR:')){throw '新手村驗收未通過'}
}else{
 Start-Process -FilePath (Resolve-Path "$PSScriptRoot/../index.html").Path
}
