# Mandarin Flash

Mandarin tone practice flashcard app with speech recognition. Built with Electron, React, and whisper.cpp.

## Features

- Import Anki `.apkg` decks
- Speech recognition with whisper.cpp (local, offline)
- Mandarin tone detection and grading
- SM-2 spaced repetition algorithm
- Multiple scoring modes (all-or-nothing, characters-only, tone-only, partial credit, pinyin-only)
- Multiple card presentation modes (hide/show pinyin, audio hints)
- Polished dark-themed UI with GSAP animations
- Portable: cached data lives next to the executable

## Quick Start

### Prerequisites

- **Node.js 18+**: https://nodejs.org/
- **Visual Studio 2022** (Community is fine) with "Desktop development with C++" workload
- **CMake 3.16+**: `winget install Kitware.CMake`

### Install & Run

```bash
npm install
npm run dev
```

### Build whisper-server (for speech recognition)

```bash
cd whisper-server
cmake -B build -G "Visual Studio 17 2022"
cmake --build build --config Release
```

This compiles the whisper.cpp IPC server. Output: `whisper-server/build/Release/whisper-server.exe`

**Prerequisites:**
- Visual Studio 2022 (Community) with "Desktop development with C++" workload
- CMake 3.16+: `winget install Kitware.CMake`

### Without C++ Build

The app will run without whisper-server but speech recognition will be disabled.
You can still use the demo deck and test the UI.

## Demo Deck

A 20-card demo deck is included in `demo-deck/basic-tones.apkg` covering all 4 Mandarin tones with minimal pairs:

| Tones | Characters |
|-------|-----------|
| 1st | 妈 八 衣 天 高 糕 |
| 2nd | 麻 拔 牙 田 |
| 3rd | 马 把 眼 点 好 |
| 4th | 骂 爸 燕 电 号 |

## Architecture

```
Electron Main Process
  ├── Deck Parser (.apkg -> SQLite cache)
  ├── Progress DB (SM-2 scheduling)
  ├── Model Downloader (whisper.cpp models)
  └── Whisper IPC (stdin/stdout with whisper-server.exe)

React Frontend
  ├── Card Display (GSAP animations)
  ├── Mic Button (pulse animation)
  ├── Scoring Engine (tone + character comparison)
  ├── Settings Panel (scoring/presentation modes)
  └── Deck Sidebar (multi-deck support)
```

## Data Storage

All data lives in `cachedData/` next to the executable:

```
YourApp.exe
cachedData/
  ├── decks/          (parsed deck caches)
  ├── media/          (cached images/audio)
  ├── models/         (whisper.cpp models)
  └── progress.db     (SQLite)
```

This makes the app portable - copy the entire folder to another machine.

## Whisper Models

Models are downloaded from HuggingFace (ggerganov/whisper.cpp):

| Model | Size | Speed | Mandarin Accuracy |
|-------|------|-------|-------------------|
| tiny | ~75 MB | Fastest | Basic |
| base | ~142 MB | Fast | OK |
| small | ~466 MB | Medium | Good |
| medium | ~1.5 GB | Slow | Very good |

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

## Building whisper-server

The whisper-server is a standalone C++ process that communicates with Electron via stdin/stdout IPC.

```bash
# From the project root:
cd whisper-server
cmake -B build -G "Visual Studio 17 2022"
cmake --build build --config Release
```

Output: `whisper-server/build/Release/whisper-server.exe`

## Tone Detection

Tone detection works by:

1. whisper.cpp transcribes speech to Hanzi + pinyin with tone marks
2. Pinyin is parsed to extract tone numbers (1-4)
3. Tone comparison compares expected vs spoken tones character by character
4. Scoring mode determines pass/fail criteria

The tone comparison layer is abstracted for future Option B integration (dedicated tone classifier).

## Development

```bash
# Development mode (hot reload for Electron, manual for React)
npm run dev

# Compile TypeScript
npx tsc

# Build Windows installer
npm run build
```

## Future Enhancements

- Option B: Dedicated tone classifier for improved accuracy
- Real audio capture (MediaRecorder API) for speech input
- Media caching for deck images/audio
- Multiple study sessions per deck
- Export/import progress data
- Custom card creation
- Statistics dashboard
