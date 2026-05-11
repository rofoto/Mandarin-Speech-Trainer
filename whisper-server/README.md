# whisper-server

Standalone whisper.cpp IPC server for Mandarin Flash.

## Building

### Prerequisites (Windows)

1. **Visual Studio 2022** (Community is fine) with:
   - "Desktop development with C++" workload
   - Windows 10/11 SDK

2. **CMake 3.16+**:
   ```
   winget install Kitware.CMake
   ```
   Or download from: https://cmake.org/download/

### Build Steps

```bash
cd whisper-server
cmake -B build -G "Visual Studio 17 2022"
cmake --build build --config Release
```

### Output

`whisper-server/build/Release/whisper-server.exe`

This file will be bundled with the app and placed in the `cachedData/` directory.

## IPC Protocol

### Starting the server
```
whisper-server.exe -m <path_to_model.bin>
```

### Sending audio
Write audio file path to stdin (one per line):
```
C:\path\to\audio.wav
```

### Receiving output
Read JSON from stdout:
```json
{"text":"你好世界","pinyin":"nǐ hǎo shì jiè","confidence":0.85,"tones":"3 3 4 4"}
```

### Quitting
Write `quit` or `exit` to stdin.

## Model Files

Download whisper.cpp models from:
https://huggingface.co/ggerganov/whisper.cpp/tree/main

Models are named: `ggml-model-whisper-{tiny,base,small,medium}.bin`
