import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { WhisperIPC } from './whisper-ipc';
import { DeckParser } from './deck-parser';
import { ProgressDB } from './sqlite';
import { ModelDownloader } from './model-downloader';

let mainWindow: BrowserWindow | null = null;
let whisperIPC: WhisperIPC | null = null;
let deckParser: DeckParser | null = null;
let progressDB: ProgressDB | null = null;
let modelDownloader: ModelDownloader | null = null;

function getCacheDir(): string {
  // In dev mode, use project root
  const devPath = path.join(__dirname, '..', '..', 'cachedData');
  if (!fs.existsSync(devPath)) {
    fs.mkdirSync(devPath, { recursive: true });
  }
  return devPath;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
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

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function initWhisper() {
  const cacheDir = getCacheDir();
  whisperIPC = new WhisperIPC(cacheDir);
  whisperIPC.start();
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

ipcMain.handle('transcribe', async (_event: any, audioPath: string) => {
  if (!whisperIPC) throw new Error('Whisper not initialized');
  return whisperIPC.transcribe(audioPath);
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
  return whisperIPC.getActiveModel();
});

ipcMain.handle('set-active-model', async (_event: any, modelSize: string) => {
  if (!whisperIPC) throw new Error('Whisper not initialized');
  return whisperIPC.setActiveModel(modelSize);
});

ipcMain.handle('get-whisper-server-info', async () => {
  if (!modelDownloader) throw new Error('Model downloader not initialized');
  return modelDownloader.getWhisperServerInfo();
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
  return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
});

ipcMain.handle('save-settings', async (_event: any, settings: any) => {
  const cacheDir = getCacheDir();
  const settingsPath = path.join(cacheDir, 'settings.json');
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  return settings;
});

ipcMain.handle('select-demo-deck', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Select Demo Deck',
    filters: [{ name: 'Anki Deck', extensions: ['apkg'] }],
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
    title: 'Select whisper-server.exe',
    filters: [{ name: 'Executable', extensions: ['exe'] }],
    properties: ['openFile'],
  });
  return result;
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
  createWindow();
  initWhisper();
  initDeckParser();
  initProgressDB();
  initModelDownloader();
});

app.on('window-all-closed', () => {
  if (whisperIPC) whisperIPC.stop();
  if (progressDB) progressDB.close();
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
