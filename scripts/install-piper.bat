@echo off
setlocal
cd /d "%~dp0.."

where py >nul 2>nul
if errorlevel 1 (
  echo Python 3 is required for the local Piper voice engine.
  echo Install Python 3 from https://www.python.org/downloads/windows/
  echo During setup, enable the Python launcher.
  pause
  exit /b 1
)

echo Installing the free local Piper speech engine...
py -3 -m pip install --upgrade "piper-tts[http]"
if errorlevel 1 (
  echo Piper installation failed. Keep this window open and copy the error.
  pause
  exit /b 1
)

if not exist "models" mkdir "models"

echo Downloading the Greek medium-quality voice model...
curl.exe -L --fail --retry 3 "https://huggingface.co/rhasspy/piper-voices/resolve/main/el/el_GR/rapunzelina/medium/el_GR-rapunzelina-medium.onnx" -o "models\el_GR-rapunzelina-medium.onnx"
if errorlevel 1 (
  echo Voice model download failed.
  pause
  exit /b 1
)

echo Downloading the matching voice configuration...
curl.exe -L --fail --retry 3 "https://huggingface.co/rhasspy/piper-voices/resolve/main/el/el_GR/rapunzelina/medium/el_GR-rapunzelina-medium.onnx.json" -o "models\el_GR-rapunzelina-medium.onnx.json"
if errorlevel 1 (
  echo Voice configuration download failed.
  pause
  exit /b 1
)

echo.
echo Piper is installed and the Greek voice is ready.
echo Next time, run scripts\start-local-ai.bat as usual.
pause
