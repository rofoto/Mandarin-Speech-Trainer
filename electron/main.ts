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
let portableExecDir: string | null = null;

function getCacheDir(): string {
  if (portableExecDir) {
    const portableDataPath = path.join(portableExecDir, 'data');
    if (!fs.existsSync(portableDataPath)) {
      fs.mkdirSync(portableDataPath, { recursive: true });
    }
    return portableDataPath;
  }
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
  modelDownloader = new ModelDownloader(cacheDir, portableExecDir);
  modelDownloader.setMainWindow(mainWindow);
}

function initUserConfig() {
  const cacheDir = getCacheDir();
  userConfig = new UserConfig(cacheDir);
}

function initWhisper() {
  const cacheDir = getCacheDir();
  whisperIPC = new WhisperIPC(cacheDir, portableExecDir);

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

ipcMain.handle('get-whisper-cli-info', async () => {
  if (!whisperIPC) throw new Error('Whisper not initialized');
  const available = whisperIPC.checkAvailable();
  const modelPath = whisperIPC.getCachedModelPath();
  const defaultModelPath = whisperIPC.getDefaultModelPath();
  return { available, modelPath, defaultModelPath };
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
    cardAnimation: 'flip' as const,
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
    const cardAnimation = userConfig.get('cardAnimation');
    if (cardAnimation) settings.cardAnimation = cardAnimation;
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
    userConfig.set('cardAnimation', settings.cardAnimation);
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

ipcMain.handle('delete-deck', async (_event: any, deckId: string) => {
  console.log('>>> [MAIN] delete-deck called for:', deckId);
  if (!deckParser) {
    console.error('>>> [MAIN] deckParser is null!');
    return { success: false, error: 'Deck parser not initialized' };
  }
  console.log('>>> [MAIN] calling deckParser.deleteDeck...');
  const success = deckParser.deleteDeck(deckId);
  console.log('>>> [MAIN] deleteDeck result:', success);
  if (success) {
    const listPath = path.join(getCacheDir(), 'decks', 'deck-list.json');
    const decks = JSON.parse(fs.readFileSync(listPath, 'utf-8'));
    const filtered = decks.filter((d: any) => d.id !== deckId);
    fs.writeFileSync(listPath, JSON.stringify(filtered, null, 2));
    console.log('>>> [MAIN] deck removed from deck-list.json');
  }
  return { success };
});

ipcMain.handle('export-theme', async (_event: any, theme: any) => {
  return JSON.stringify(theme, null, 2);
});

ipcMain.handle('import-theme', async (_event: any, json: string) => {
  try {
    const theme = JSON.parse(json);
    if (!theme.id || !theme.name || !theme.colors || !theme.fonts) {
      return { success: false, error: 'Invalid theme: missing required fields' };
    }
    if (!theme.colors.toneColors || theme.colors.toneColors.length !== 4) {
      return { success: false, error: 'Invalid theme: must have 4 tone colors' };
    }
    const importId = theme.isCustom ? theme.id : `imported-${theme.id}-${Date.now()}`;
    const importedTheme = {
      ...theme,
      id: importId,
      isCustom: true,
      colors: { ...theme.colors },
      fonts: { ...theme.fonts },
    };
    if (!userConfig) return { success: false, error: 'User config not initialized' };
    const raw = userConfig.get('customThemes');
    let themes: any[] = [];
    if (raw) {
      try { themes = JSON.parse(raw); } catch { themes = []; }
    }
    themes = themes.filter((t: any) => t.id !== importId);
    themes.push(importedTheme);
    userConfig.set('customThemes', JSON.stringify(themes));
    userConfig.save();
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('delete-custom-theme', async (_event: any, id: string) => {
  if (!userConfig) return false;
  const raw = userConfig.get('customThemes');
  if (!raw) return false;
  let themes: any[] = [];
  try { themes = JSON.parse(raw); } catch { return false; }
  themes = themes.filter((t: any) => t.id !== id);
  userConfig.set('customThemes', JSON.stringify(themes));
  userConfig.save();
  return true;
});

ipcMain.handle('get-all-themes', async () => {
  if (!userConfig) return [];
  const raw = userConfig.get('customThemes');
  let customThemes: any[] = [];
  if (raw) {
    try { customThemes = JSON.parse(raw); } catch { customThemes = []; }
  }
  const builtin = [
    { id: 'dark', name: 'Dark', isDark: true, isCustom: false },
    { id: 'light', name: 'Light', isDark: false, isCustom: false },
    { id: 'sepia', name: 'Sepia', isDark: false, isCustom: false },
    { id: 'high-contrast', name: 'High Contrast', isDark: true, isCustom: false },
  ];
  return [...builtin, ...customThemes];
});

ipcMain.handle('get-theme-by-id', async (_event: any, id: string) => {
  if (!userConfig) return null;
  const raw = userConfig.get('customThemes');
  let customThemes: any[] = [];
  if (raw) {
    try { customThemes = JSON.parse(raw); } catch { customThemes = []; }
  }
  const builtin: Record<string, any> = {
    dark: { id: 'dark', name: 'Dark', isDark: true, isCustom: false, colors: { bgPrimary: '#0f0f1a', bgSurface: '#1a1a2e', bgSurfaceHover: '#2a2a4a', bgInput: '#0f0f1a', bgOverlay: 'rgba(0,0,0,0.5)', bgCard: '#1e1e3a', bgCardShadow: 'rgba(0,0,0,0.4)', bgProgress: '#2a2a4a', bgSuccess: '#052e16', bgWarning: '#1a1a2e', bgDanger: '#2e0505', bgGradientStart: '#0f0f1a', bgGradientEnd: '#1a1a3e', borderSubtle: '#2a2a4a', borderAccent: '#4f46e5', textPrimary: '#e0e0e0', textSecondary: '#888', textMuted: '#666', textAccent: '#60a5fa', textSuccess: '#34d399', textWarning: '#fbbf24', textDanger: '#f87171', accentPrimary: '#4f46e5', accentPrimaryHover: '#6366f1', accentPrimaryActive: '#7c3aed', accentSecondary: '#818cf8', toneColors: ['#60a5fa', '#34d399', '#fbbf24', '#f87171'], boxShadow: '0 20px 60px rgba(0,0,0,0.5)', boxShadowCard: '0 10px 40px rgba(0,0,0,0.4)', boxShadowMenu: '0 8px 24px rgba(0,0,0,0.4)', micShadow: 'rgba(79, 70, 229, 0.4)', micBg: '#4f46e5', micBgActive: '#6366f1', ratingAgain: '#dc2626', ratingHard: '#d97706', ratingGood: '#059669', ratingEasy: '#2563eb', codeBg: '#0f0f1a', codeText: '#4f46e5', linkColor: '#60a5fa' }, fonts: { english: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif", pinyin: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif", mandarin: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif", mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace" } },
    light: { id: 'light', name: 'Light', isDark: false, isCustom: false, colors: { bgPrimary: '#f5f5f5', bgSurface: '#ffffff', bgSurfaceHover: '#e8e8e8', bgInput: '#f0f0f0', bgOverlay: 'rgba(0,0,0,0.3)', bgCard: '#ffffff', bgCardShadow: 'rgba(0,0,0,0.1)', bgProgress: '#e0e0e0', bgSuccess: '#d1fae5', bgWarning: '#fef3c7', bgDanger: '#fee2e2', bgGradientStart: '#f0f0ff', bgGradientEnd: '#e8e8f8', borderSubtle: '#e0e0e0', borderAccent: '#4f46e5', textPrimary: '#1a1a2e', textSecondary: '#555555', textMuted: '#888888', textAccent: '#4f46e5', textSuccess: '#059669', textWarning: '#d97706', textDanger: '#dc2626', accentPrimary: '#4f46e5', accentPrimaryHover: '#6366f1', accentPrimaryActive: '#7c3aed', accentSecondary: '#818cf8', toneColors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'], boxShadow: '0 20px 60px rgba(0,0,0,0.1)', boxShadowCard: '0 10px 40px rgba(0,0,0,0.08)', boxShadowMenu: '0 8px 24px rgba(0,0,0,0.12)', micShadow: 'rgba(79, 70, 229, 0.3)', micBg: '#4f46e5', micBgActive: '#6366f1', ratingAgain: '#dc2626', ratingHard: '#d97706', ratingGood: '#059669', ratingEasy: '#2563eb', codeBg: '#f0f0f0', codeText: '#4f46e5', linkColor: '#4f46e5' }, fonts: { english: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif", pinyin: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif", mandarin: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif", mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace" } },
    sepia: { id: 'sepia', name: 'Sepia', isDark: false, isCustom: false, colors: { bgPrimary: '#f4ecd8', bgSurface: '#faf3e0', bgSurfaceHover: '#f0e8d0', bgInput: '#efe5cc', bgOverlay: 'rgba(60,40,10,0.4)', bgCard: '#faf3e0', bgCardShadow: 'rgba(60,40,10,0.15)', bgProgress: '#e0d5b8', bgSuccess: '#d4e8c8', bgWarning: '#f5e6b8', bgDanger: '#f0c8b8', bgGradientStart: '#f4ecd8', bgGradientEnd: '#e8dcc0', borderSubtle: '#d4c8a8', borderAccent: '#8b6914', textPrimary: '#3c2415', textSecondary: '#6b5a42', textMuted: '#9a8a70', textAccent: '#8b6914', textSuccess: '#4a7c3f', textWarning: '#a67c00', textDanger: '#a63d2a', accentPrimary: '#8b6914', accentPrimaryHover: '#a67c00', accentPrimaryActive: '#b8890a', accentSecondary: '#c49b2a', toneColors: ['#2563eb', '#16a34a', '#d97706', '#dc2626'], boxShadow: '0 20px 60px rgba(60,40,10,0.12)', boxShadowCard: '0 10px 40px rgba(60,40,10,0.1)', boxShadowMenu: '0 8px 24px rgba(60,40,10,0.15)', micShadow: 'rgba(139, 105, 20, 0.3)', micBg: '#8b6914', micBgActive: '#a67c00', ratingAgain: '#dc2626', ratingHard: '#d97706', ratingGood: '#16a34a', ratingEasy: '#2563eb', codeBg: '#efe5cc', codeText: '#8b6914', linkColor: '#8b6914' }, fonts: { english: "'Georgia', 'Noto Serif', serif", pinyin: "'Georgia', 'Noto Serif', serif", mandarin: "'Noto Serif SC', 'Source Han Serif SC', 'SimSun', serif", mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace" } },
    'high-contrast': { id: 'high-contrast', name: 'High Contrast', isDark: true, isCustom: false, colors: { bgPrimary: '#000000', bgSurface: '#0a0a0a', bgSurfaceHover: '#1a1a1a', bgInput: '#000000', bgOverlay: 'rgba(0,0,0,0.6)', bgCard: '#111111', bgCardShadow: 'rgba(0,0,0,0.6)', bgProgress: '#333333', bgSuccess: '#002200', bgWarning: '#222200', bgDanger: '#220000', bgGradientStart: '#000000', bgGradientEnd: '#0a0a0a', borderSubtle: '#444444', borderAccent: '#00ffff', textPrimary: '#ffffff', textSecondary: '#cccccc', textMuted: '#888888', textAccent: '#00ffff', textSuccess: '#00ff00', textWarning: '#ffff00', textDanger: '#ff0000', accentPrimary: '#00ffff', accentPrimaryHover: '#33ffff', accentPrimaryActive: '#66ffff', accentSecondary: '#ff00ff', toneColors: ['#00ffff', '#00ff00', '#ffff00', '#ff0000'], boxShadow: '0 20px 60px rgba(0,0,0,0.7)', boxShadowCard: '0 10px 40px rgba(0,0,0,0.5)', boxShadowMenu: '0 8px 24px rgba(0,0,0,0.6)', micShadow: 'rgba(0, 255, 255, 0.4)', micBg: '#00ffff', micBgActive: '#33ffff', ratingAgain: '#ff0000', ratingHard: '#ffff00', ratingGood: '#00ff00', ratingEasy: '#00ffff', codeBg: '#000000', codeText: '#00ffff', linkColor: '#00ffff' }, fonts: { english: "'Arial', 'Segoe UI', sans-serif", pinyin: "'Arial', 'Segoe UI', sans-serif", mandarin: "'Microsoft YaHei', 'SimHei', sans-serif", mono: "'Consolas', 'Courier New', monospace" } },
  };
  if (builtin[id]) return builtin[id];
  const custom = customThemes.find((t: any) => t.id === id);
  return custom || null;
});

ipcMain.handle('set-active-theme', async (_event: any, id: string) => {
  if (!userConfig) return false;
  userConfig.set('activeTheme', id);
  userConfig.save();
  return true;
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

ipcMain.handle('pick-csv-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Select CSV Deck',
    filters: [{ name: 'CSV File', extensions: ['csv'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths?.length) return null;
  const content = fs.readFileSync(result.filePaths[0], 'utf-8');
  return { name: path.basename(result.filePaths[0]), content };
});

ipcMain.handle('import-csv-from-text', async (_event: any, text: string, fileName: string) => {
  if (!deckParser) throw new Error('Deck parser not initialized');
  if (!progressDB) throw new Error('Progress DB not initialized');

  const tempPath = path.join(getCacheDir(), `temp-import-${Date.now()}.csv`);
  fs.writeFileSync(tempPath, text, 'utf-8');

  const deck = deckParser.importCSV(tempPath);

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

  try { fs.unlinkSync(tempPath); } catch {}

  return deck;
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
  portableExecDir = process.env.PORTABLE_EXECUTABLE_DIR || null;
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
