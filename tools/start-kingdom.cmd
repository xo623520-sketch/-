@echo off
setlocal
chcp 65001 >nul
set "project=%~dp0..\興辰王國"
set "engine=D:\GODOT\Godot_v4.8-stable_win64.exe"
if defined GODOT_BIN set "engine=%GODOT_BIN%"
if not exist "%project%\project.godot" (
    echo 找不到遊戲專案 "%project%"
    goto fail
)
if not exist "%engine%" (
    echo 找不到 Godot "%engine%"
    goto fail
)
start "星辰王國" /D "%project%" "%engine%" --path "%project%"
if errorlevel 1 goto fail
exit /b 0
:fail
echo 遊戲啟動失敗，請確認上述路徑。
pause
exit /b 1
