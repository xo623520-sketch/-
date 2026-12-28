#requires -Version 7.0
$ErrorActionPreference='Stop'
$engine=if($env:GODOT_BIN){$env:GODOT_BIN}else{'D:\GODOT\Godot_v4.8-stable_win64_console.exe'}
$project=(Resolve-Path "$PSScriptRoot/../興辰王國").Path
function Invoke-KingdomCheck([string[]]$Options,[string]$Marker){
 $lines=& $engine --path $project @Options 2>&1
 $lines
 if($LASTEXITCODE -or ($lines -match 'ERROR:') -or ($Marker -and !($lines -match $Marker))){throw "測試未通過 $Marker"}
}
$id=[string][datetime]::UtcNow.Ticks
Invoke-KingdomCheck @('--headless','--script','res://save_check.gd','--','write',$id) ''
Invoke-KingdomCheck @('--headless','--script','res://save_check.gd','--','read',$id) 'REOPEN PASS'
Invoke-KingdomCheck @('--headless','--fixed-fps','60','--quit-after','1000','--','--check-village') 'VILLAGE CHECK.*errors=\[\]'
Invoke-KingdomCheck @('--headless','--fixed-fps','60','--quit-after','2600','--','--check-ui','--long') 'UI CHECK errors=\[\]'
Invoke-KingdomCheck @('--resolution','1280x720','--quit-after','500','--','--check-ui') 'UI CHECK errors=\[\]'
