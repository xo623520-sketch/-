#requires -Version 7.0
param([switch]$Check)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Resolve-Path "$PSScriptRoot\..").Path
if((Get-Location).Path -ne 'D:\遊戲創作'){throw '只允許從 D 槽原始專案啟動'}
$runtime="$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\native"
$env:Path="$runtime\git\cmd;$runtime\powershell;$env:ProgramFiles\GitHub CLI;$env:LOCALAPPDATA\Microsoft\WinGet\Links;$env:Path"
$env:CLAUDE_CODE_USE_POWERSHELL_TOOL='1'
if((git rev-parse --show-toplevel) -ne 'D:/遊戲創作' -or (git remote get-url origin) -ne 'https://github.com/xo623520-sketch/-.git' -or (git branch --show-current) -cne 'xo623520-sketch-game-project-init'){throw '專案位置、分支或遠端不符'}
if($Check){
 git --version
 gh --version
 node --version
 claude --version
 git status -sb
 exit $LASTEXITCODE
}
claude
exit $LASTEXITCODE
