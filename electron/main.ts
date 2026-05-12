import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { WhisperIPC } from './whisper-ipc';
import { DeckParser } from './deck-parser';
import { ProgressDB } from './sqlite';
import { ModelDownloader } from './model-downloader';
import { UserConfig } from './user-config';

let mainWindow: BrowserWindow | null = null;
let whisperIPC: WhisperIPC | null = null;
let deckParser: DeckParser | null = null;
let progressDB: ProgressDB | null = null;
let modelDownloader: ModelDownloader | null = null;
let userConfig: UserConfig | null = null;

function getCacheDir(): string {
  // In dev mode, use project root
  const devPath = path.join(__dirname, '..', '..', 'cachedData');
  if (!fs.existsSync(devPath)) {
    fs.mkdirSync(devPath, { recursive: true });
  }
  return devPath;
}

function createWindow() {
  const savedWidth = userConfig?.getNumber('windowWidth', 900) ?? 900;
  const savedHeight = userConfig?.getNumber('windowHeight', 700) ?? 700;
  const savedX = userConfig?.get('windowX');
  const savedY = userConfig?.get('windowY');

  mainWindow = new BrowserWindow({
    width: savedWidth,
    height: savedHeight,
    x: savedX ? parseInt(savedX, 10) : undefined,
    y: savedY ? parseInt(savedY, 10) : undefined,
    minWidth: 700,
    minHeight: 550,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'default',
    backgroundColor: '#1a1a2e',
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  mainWindow.on('close', () => {
    if (mainWindow && userConfig) {
      const bounds = mainWindow.getBounds();
      userConfig.set('windowWidth', String(bounds.width));
      userConfig.set('windowHeight', String(bounds.height));
      userConfig.set('windowX', String(bounds.x));
      userConfig.set('windowY', String(bounds.y));
      userConfig.save();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function initDeckParser() {
  const cacheDir = getCacheDir();
  deckParser = new DeckParser(cacheDir);
}

function initProgressDB() {
  const cacheDir = getCacheDir();
  const dbPath = path.join(cacheDir, 'progress.db');
  progressDB = new ProgressDB(dbPath);
}

function initModelDownloader() {
  const cacheDir = getCacheDir();
  modelDownloader = new ModelDownloader(cacheDir);
  modelDownloader.setMainWindow(mainWindow);
}

function initUserConfig() {
  const cacheDir = getCacheDir();
  userConfig = new UserConfig(cacheDir);
}

function initWhisper() {
  const cacheDir = getCacheDir();
  whisperIPC = new WhisperIPC(cacheDir);

  // Load active model from user config
  if (userConfig) {
    const activeModel = userConfig.get('activeModel');
    if (activeModel) {
      whisperIPC.setActiveModel(activeModel);
    }
  }

  console.log('=== WHISPER STATUS ===');
  console.log('Model available:', whisperIPC.checkAvailable());
  console.log('Model path:', whisperIPC.getCachedModelPath() || 'default');
  console.log('Default model:', whisperIPC.getDefaultModelPath());
  console.log('======================');
}

// IPC Handlers
ipcMain.handle('import-deck', async (_event: any, filePath: string) => {
  if (!deckParser) throw new Error('Deck parser not initialized');
  return deckParser.importDeck(filePath);
});

ipcMain.handle('get-decks', async () => {
  if (!deckParser) throw new Error('Deck parser not initialized');
  return deckParser.getDecks();
});

ipcMain.handle('get-deck-cards', async (_event: any, deckId: string) => {
  if (!deckParser) throw new Error('Deck parser not initialized');
  return deckParser.getDeckCards(deckId);
});

ipcMain.handle('get-deck-progress', async (_event: any, deckId: string) => {
  if (!progressDB) throw new Error('Progress DB not initialized');
  return progressDB.getDeckProgress(deckId);
});

ipcMain.handle('record-rating', async (_event: any, deckId: string, cardId: string, rating: string) => {
  if (!progressDB) throw new Error('Progress DB not initialized');
  return progressDB.recordRating(deckId, cardId, rating);
});

ipcMain.handle('get-due-cards', async (_event: any, deckId: string) => {
  if (!progressDB) return [];
  return progressDB.getDueCards(deckId);
});

ipcMain.handle('get-seq-cards', async (_event: any, deckId: string) => {
  if (!deckParser) return [];
  return deckParser.getDeckCards(deckId);
});

ipcMain.handle('run-whisper-cli', async (_event: any, wavBuffer: any) => {
  console.error('>>> [IPC] run-whisper-cli called');
  if (!whisperIPC) { console.error('>>> [IPC] Whisper not initialized'); throw new Error('Whisper not initialized'); }
  const cacheDir = getCacheDir();
  const tempPath = path.join(cacheDir, 'temp-recording.wav');
  const buffer = Buffer.from(wavBuffer);
  fs.writeFileSync(tempPath, buffer);
  console.error('>>> [IPC] WAV written:', tempPath, buffer.length, 'bytes');

  try {
    const result = await whisperIPC.runWhisperCli(tempPath);
    console.error('>>> [IPC] Transcription result:', JSON.stringify(result));
    return result;
  } catch (e: any) {
    console.error('>>> [IPC] Whisper error:', e.message);
    throw e;
  } finally {
    try { fs.unlinkSync(tempPath); } catch {}
  }
});

ipcMain.handle('get-available-models', async () => {
  if (!modelDownloader) throw new Error('Model downloader not initialized');
  return modelDownloader.getAvailableModels();
});

ipcMain.handle('get-downloaded-models', async () => {
  if (!modelDownloader) throw new Error('Model downloader not initialized');
  return modelDownloader.getDownloadedModels();
});

ipcMain.handle('download-model', async (_event: any, modelSize: string) => {
  if (!modelDownloader) throw new Error('Model downloader not initialized');
  return modelDownloader.downloadModel(modelSize);
});

ipcMain.handle('delete-model', async (_event: any, modelSize: string) => {
  if (!modelDownloader) throw new Error('Model downloader not initialized');
  return modelDownloader.deleteModel(modelSize);
});

ipcMain.handle('get-download-progress', async (_event: any, modelSize: string) => {
  if (!modelDownloader) throw new Error('Model downloader not initialized');
  return modelDownloader.getDownloadProgress(modelSize);
});

ipcMain.handle('get-active-model', async () => {
  if (!whisperIPC) return null;
  const modelPath = whisperIPC.getCachedModelPath();
  if (!modelPath) return null;
  const match = modelPath.match(/ggml-model-whisper-(\w+)\.bin$/);
  return match ? match[1] : null;
});

ipcMain.handle('set-active-model', async (_event: any, modelSize: string) => {
  if (!whisperIPC) throw new Error('Whisper not initialized');
  const result = whisperIPC.setActiveModel(modelSize);
  if (result.success && userConfig) {
    userConfig.set('activeModel', modelSize);
  }
  return result.success;
});

ipcMain.handle('get-whisper-server-info', async () => {
  if (!modelDownloader) throw new Error('Model downloader not initialized');
  return modelDownloader.getWhisperServerInfo();
});

ipcMain.handle('get-user-config', async () => {
  if (!userConfig) return {};
  return Object.fromEntries(userConfig.getAll());
});

ipcMain.handle('save-user-config', async (_event: any, key: string, value: string) => {
  if (!userConfig) return false;
  userConfig.set(key, value);
  return true;
});

ipcMain.handle('get-settings', async () => {
  const cacheDir = getCacheDir();
  const settingsPath = path.join(cacheDir, 'settings.json');
  const defaultSettings = {
    scoringMode: 'all-or-nothing' as const,
    presentationMode: 'hide-pinyin' as const,
    studyMode: 'sm2' as const,
    partialToneErrors: 1,
  };
  if (!fs.existsSync(settingsPath)) {
    fs.writeFileSync(settingsPath, JSON.stringify(defaultSettings, null, 2));
  }
  const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));

  // Load from userConfig if available
  if (userConfig) {
    const scoringMode = userConfig.get('scoringMode');
    if (scoringMode) settings.scoringMode = scoringMode;
    const presentationMode = userConfig.get('presentationMode');
    if (presentationMode) settings.presentationMode = presentationMode;
    const studyMode = userConfig.get('studyMode');
    if (studyMode) settings.studyMode = studyMode;
    const partialToneErrors = userConfig.getNumber('partialToneErrors', 1);
    settings.partialToneErrors = partialToneErrors;
    const outputDeviceId = userConfig.get('outputDeviceId');
    if (outputDeviceId) settings.outputDeviceId = outputDeviceId;
    const microphoneDeviceId = userConfig.get('microphoneDeviceId');
    if (microphoneDeviceId) settings.microphoneDeviceId = microphoneDeviceId;
  }

  return settings;
});

ipcMain.handle('save-settings', async (_event: any, settings: any) => {
  const cacheDir = getCacheDir();
  const settingsPath = path.join(cacheDir, 'settings.json');
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));

  // Also persist to userConfig
  if (userConfig) {
    userConfig.set('scoringMode', settings.scoringMode);
    userConfig.set('presentationMode', settings.presentationMode);
    userConfig.set('studyMode', settings.studyMode);
    userConfig.set('partialToneErrors', String(settings.partialToneErrors));
    userConfig.set('outputDeviceId', settings.outputDeviceId || '');
    userConfig.set('microphoneDeviceId', settings.microphoneDeviceId || '');
  }

  return settings;
});

ipcMain.handle('select-csv-deck', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Select CSV Deck',
    filters: [{ name: 'CSV File', extensions: ['csv'] }],
    properties: ['openFile'],
  });
  return result;
});

ipcMain.handle('show-in-folder', async (_event: any, filePath: string) => {
  const { shell } = require('electron');
  shell.openPath(filePath).catch(() => {});
});

ipcMain.handle('select-whisper-server', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Select whisper-cli.exe',
    filters: [{ name: 'Executable', extensions: ['exe'] }],
    properties: ['openFile'],
  });
  return result;
});

ipcMain.handle('delete-deck', async (_event: any, deckId: string) => {
  console.log('>>> [MAIN] delete-deck called for:', deckId);
  if (!deckParser) {
    console.error('>>> [MAIN] deckParser is null!');
    return { success: false };
  }

  const success = deckParser.deleteDeck(deckId);
  console.log('>>> [MAIN] deleteDeck result:', success);
  return { success };
});

ipcMain.handle('import-csv', async (_event: any, filePath: string) => {
  if (!deckParser) throw new Error('Deck parser not initialized');
  if (!progressDB) throw new Error('Progress DB not initialized');

  const deck = deckParser.importCSV(filePath);

  const cardsPath = path.join(deckParser['decksDir'], deck.id, 'cards.json');
  const cardsData = JSON.parse(fs.readFileSync(cardsPath, 'utf-8')) as any[];

  for (const card of cardsData) {
    const existing = progressDB.getDb().prepare(
      'SELECT * FROM card_progress WHERE card_id = ? AND deck_id = ?'
    ).get(card.id, deck.id) as any;

    if (!existing) {
      progressDB.getDb().prepare(`
        INSERT INTO card_progress (card_id, deck_id, ease_factor, interval, repetitions, last_rating, next_review, due_date)
        VALUES (?, ?, 2.5, 0, 0, NULL, 0, NULL)
      `).run(card.id, deck.id);
    }
  }

  return deck;
});

ipcMain.handle('set-whisper-server-path', async (_event: any, filePath: string) => {
  const cacheDir = getCacheDir();
  const settingsPath = path.join(cacheDir, 'settings.json');
  const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  settings.whisperServerPath = filePath;
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  return settings;
});

// Audio device handlers
ipcMain.handle('get-audio-devices', async () => {
  const { desktopCapturer } = require('electron');
  const sources = await desktopCapturer.getSources({
    types: ['audio', 'screen'],
    thumbnailSize: { width: 1, height: 1 },
  });

  const inputDevices: Array<{ deviceId: string; label: string; type: 'input' }> = [];
  const outputDevices: Array<{ deviceId: string; label: string; type: 'output' }> = [];

  for (const source of sources) {
    if (source.name === 'Screen' || source.name.startsWith('Monitor') || source.name.includes('display')) {
      outputDevices.push({ deviceId: source.id, label: source.name || 'Screen Capture', type: 'output' });
    } else if (source.type === 'audio') {
      const isInput = !source.name.startsWith('Screen') && !source.name.includes('display');
      if (isInput) {
        inputDevices.push({ deviceId: source.id, label: source.name || `Microphone ${inputDevices.length + 1}`, type: 'input' });
      }
    }
  }

  if (inputDevices.length === 0) {
    inputDevices.push({ deviceId: 'default', label: 'Default Microphone', type: 'input' });
  }
  if (outputDevices.length === 0) {
    outputDevices.push({ deviceId: 'default', label: 'Default Output', type: 'output' });
  }

  return { outputDevices, inputDevices };
});

ipcMain.handle('set-output-device', async (_event: any, deviceId: string) => {
  const cacheDir = getCacheDir();
  const settingsPath = path.join(cacheDir, 'settings.json');
  const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  settings.outputDeviceId = deviceId;
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  return settings;
});

ipcMain.handle('set-microphone-device', async (_event: any, deviceId: string) => {
  const cacheDir = getCacheDir();
  const settingsPath = path.join(cacheDir, 'settings.json');
  const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  settings.microphoneDeviceId = deviceId;
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  return settings;
});

ipcMain.handle('test-output-device', async (_event: any, deviceId: string) => {
  return { success: true, message: 'Test sound would play through this device' };
});

ipcMain.handle('test-microphone-real', async () => {
  try {
    // This will trigger the browser permission prompt
    // We handle the actual getUserMedia in preload
    return { success: true, message: 'Permission requested — check the prompt' };
  } catch (err: any) {
    return { success: false, message: err.message || 'Microphone test failed' };
  }
});

ipcMain.handle('test-output-device-real', async () => {
  // Play a test tone using the renderer's AudioContext
  if (mainWindow) {
    mainWindow.webContents.send('test-output-tone');
  }
  return { success: true, message: 'Test tone playing...' };
});

// App lifecycle
app.whenReady().then(() => {
  initUserConfig();
  createWindow();
  initWhisper();
  initDeckParser();
  initProgressDB();
  initModelDownloader();
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
