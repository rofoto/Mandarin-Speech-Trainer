# Mandarin Flash

Mandarin tone practice flashcard app with speech recognition. Built with Electron, React, and whisper.cpp.

## Download

**[Windows Portable (x64) — v1.0.0](#)** · 583 MB

No installer. No admin rights. No registry. No dependencies.

1. Download `Mandarin Flash 1.0.0.exe`
2. Double-click to run
3. That's it

Copy the `.exe` anywhere — USB drive, desktop, network share. All your data (decks, progress, settings, downloaded models) lives in a `data/` folder right next to the `.exe`. Move the `.exe` to a new machine and everything comes with it.

## System Requirements

- **OS:** Windows 10 or later (64-bit)
- **CPU:** Any x64 processor
- **GPU (optional):** NVIDIA GPU with CUDA support for faster speech recognition. The app works fine without a GPU (uses CPU instead).
- **Storage:** ~2 GB (app + optional whisper models)
- **Microphone:** Required for speech recognition

### GPU Support

| GPU | Status |
|-----|--------|
| NVIDIA (CUDA) | Supported |
| CPU (no GPU) | Supported |
| AMD GPU | Not yet — on the roadmap for a future update |

### Platform Status

| Platform | Status |
|----------|--------|
| Windows | Ready for release |
| Android | In progress |
| iOS | In progress |

## Features

- Import Anki `.apkg` decks
- Speech recognition with whisper.cpp (local, offline, no internet required)
- Mandarin tone detection and grading
- SM-2 spaced repetition algorithm
- Multiple scoring modes (all-or-nothing, characters-only, tone-only, partial credit, pinyin-only)
- Multiple card presentation modes (hide/show pinyin, audio hints)
- Polished dark-themed UI with GSAP animations
- Fully portable — cached data lives next to the executable

## Quick Start

### Download & Run

1. Download the latest release from the [Releases](https://github.com/rofoto/Mandarin-Speech-Trainer/releases) page
2. Double-click `Mandarin Flash 1.0.0.exe`

That's all. The app downloads a whisper model on first run (base model, ~142 MB) if you want to use speech recognition.

### Development

```bash
npm install
npm run dev
```

### whisper-bin-x64 (Development Only)

The `whisper-bin-x64/` directory is excluded from git (contains large CUDA binaries). For development, download from:

https://github.com/ghostrylin/whisper.cpp/releases

Extract the `whisper-bin-x64/Release/` folder into the project root. The 9 required files are: `whisper-cli.exe`, `whisper.dll`, `ggml.dll`, `ggml-base.dll`, `ggml-cpu.dll`, `cublas64_13.dll`, `cublasLt64_13.dll`, `cudart64_13.dll`, `SDL2.dll`.

## Architecture

```
Electron Main Process
  ├── Deck Parser (.apkg -> SQLite cache)
  ├── Progress DB (SM-2 scheduling)
  ├── Model Downloader (whisper.cpp models)
  └── Whisper IPC (spawn whisper-cli.exe directly)

React Frontend
  ├── Card Display (GSAP animations)
  ├── Mic Button (pulse animation)
  ├── Scoring Engine (tone + character comparison)
  ├── Settings Panel (scoring/presentation modes)
  └── Deck Sidebar (multi-deck support)
```

## Data Storage

### Portable Mode (Windows release)

All data lives in a `data/` folder next to the `.exe`:

```
Mandarin Flash 1.0.0.exe
data/
  ├── decks/          (parsed deck caches)
  ├── media/          (cached images/audio)
  ├── models/         (whisper.cpp models)
  └── progress.db     (SQLite)
```

### Dev Mode

All data lives in `cachedData/` next to the source code:

```
project/
  cachedData/
    ├── decks/
    ├── media/
    ├── models/
    └── progress.db
```

This makes the app portable — copy the entire folder to another machine and it just works.

## Whisper Models

Models are downloaded from HuggingFace (ggerganov/whisper.cpp) on first use:

| Model | Size | Speed | Mandarin Accuracy |
|-------|------|-------|-------------------|
| tiny | ~75 MB | Fastest | Basic |
| base | ~142 MB | Fast | OK |
| small | ~466 MB | Medium | Good |
| medium | ~1.5 GB | Slow | Very good |

Models are stored in `data/models/` (portable) or `cachedData/models/` (dev). You can download multiple models and switch between them in settings.

## Scoring Modes

| Mode | Description |
|------|-------------|
| All-or-nothing (default) | Characters AND tones must all match |
| Characters only | Only characters compared, tones ignored |
| Tones only | Only tones compared, characters ignored |
| Partial credit | Characters correct + configurable tone error tolerance |
| Pinyin only | Pinyin comparison only |

## Study Modes

| Mode | Description |
|------|-------------|
| SM-2 Spaced Repetition (default) | Anki's SM-2 algorithm schedules cards |
| Sequential | Cards in deck order, one pass |

## Tone Detection

Tone detection works by:

1. whisper.cpp transcribes speech to Hanzi + pinyin with tone marks
2. Pinyin is parsed to extract tone numbers (1-4)
3. Tone comparison compares expected vs spoken tones character by character
4. Scoring mode determines pass/fail criteria

## Building

### Windows Portable Build

```bash
npm run build
```

Output: `dist\Mandarin Flash 1.0.0.exe`

### Android Build

```bash
npm run cap:build:android
```

## Future Enhancements

- AMD GPU support
- Android and iOS releases
- Option B: Dedicated tone classifier for improved accuracy
- Custom card creation
- Statistics dashboard
- Cloud sync
