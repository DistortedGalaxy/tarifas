@echo off
setlocal
cd /d "%~dp0.."

if not exist "tools\whisper\whisper-server.exe" (
  echo Missing tools\whisper\whisper-server.exe
  echo Put the whisper.cpp Windows server executable there.
  pause
  exit /b 1
)
if not exist "models\ggml-small.bin" (
  echo Missing models\ggml-small.bin
  echo Put a multilingual whisper.cpp ggml-small.bin model there.
  pause
  exit /b 1
)

if not exist "models\el_GR-rapunzelina-medium.onnx" (
  echo Missing Greek Piper voice model.
  echo Run scripts\install-piper.bat once, then start this script again.
  pause
  exit /b 1
)
if not exist "models\el_GR-rapunzelina-medium.onnx.json" (
  echo Missing Greek Piper voice configuration.
  echo Run scripts\install-piper.bat once, then start this script again.
  pause
  exit /b 1
)
py -3 -c "import piper_tts" >nul 2>nul
if errorlevel 1 (
  echo Piper is not installed for Python.
  echo Run scripts\install-piper.bat once.
  pause
  exit /b 1
)

echo Checking Ollama...
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing http://127.0.0.1:11434/api/tags -TimeoutSec 2 ^| Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo Starting Ollama...
  start "Ollama local server" cmd /k ollama serve
  timeout /t 3 /nobreak >nul
)

echo Starting whisper.cpp on 127.0.0.1:8178...
start "Whisper.cpp local server" cmd /k ""%CD%\tools\whisper\whisper-server.exe" --host 127.0.0.1 --port 8178 -t 4 --no-gpu -m "%CD%\models\ggml-small.bin""

echo Starting Greek Piper voice on 127.0.0.1:5000...
start "Piper Greek TTS server" cmd /k py -3 -m piper_tts.http_server -m "%CD%\models\el_GR-rapunzelina-medium.onnx" --host 127.0.0.1 --port 5000

echo.
echo Local AI services launched. Keep all service windows open.
echo Now run npm run dev and npm run city in separate terminals.
pause
