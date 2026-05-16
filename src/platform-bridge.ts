import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

let sqliteDb: any = null;

const initDB = async () => {
  if (!sqliteDb) {
    const mod = await import('@capacitor-community/sqlite');
    sqliteDb = (mod as any).CapacitorSQLite || (mod as any).default;
  }
  return sqliteDb;
};

const bridge = {
  runWhisperCli: async (wavBuffer: ArrayBuffer) => {
    if (Capacitor.getPlatform() !== 'android') {
      throw new Error('Vosk speech recognition only available on Android');
    }
    const SpeechRecognition = (await import('../capacitor/plugins/speech-recognition/index')) as any;
    const result = await SpeechRecognition.recognize({ audio: wavBuffer });
    return {
      text: result.text || '',
      pinyin: '',
      confidence: result.confidence || 0,
      tones: [],
    };
  },

  importDeck: async (filePath: string) => {
    const deckStore = await import('../capacitor/deck-store');
    return deckStore.importFromFile(filePath);
  },

  getDecks: async () => {
    const deckStore = await import('../capacitor/deck-store');
    return deckStore.listDecks();
  },

  getDeckCards: async (deckId: string) => {
    const deckStore = await import('../capacitor/deck-store');
    return deckStore.getDeckCards(deckId);
  },

  getSeqCards: async (deckId: string) => {
    const deckStore = await import('../capacitor/deck-store');
    return deckStore.getSeqCards(deckId);
  },

  getDeckProgress: async (deckId: string) => {
    const db = await initDB();
    const result = await (db as any).run('SELECT * FROM card_progress WHERE deck_id = ?', [deckId]);
    return (result as any)?.rows?.toArray() || [];
  },

  recordRating: async (deckId: string, cardId: string, rating: string) => {
    const db = await initDB();
    await (db as any).run(
      'INSERT OR REPLACE INTO card_progress (card_id, deck_id, ease_factor, interval, repetitions, last_rating, next_review, due_date) VALUES (?, ?, 2.5, 0, 0, ?, 0, NULL)',
      [cardId, deckId, rating]
    );
  },

  getDueCards: async (deckId: string) => {
    const db = await initDB();
    const result = await (db as any).run('SELECT card_id FROM card_progress WHERE deck_id = ? AND due_date <= ?', [deckId, Date.now()]);
    return (result as any)?.rows?.toArray().map((r: any) => r.card_id) || [];
  },

  getAvailableModels: async () => [
    { id: 'vosk-small-cn-0.22', name: 'Vosk Chinese Small 0.22', size: '42 MB', bundled: true },
  ],

  getDownloadedModels: async () => [
    { id: 'vosk-small-cn-0.22', name: 'Vosk Chinese Small 0.22', size: '42 MB' },
  ],

  downloadModel: async () => ({ success: true }),

  deleteModel: async () => true,

  getDownloadProgress: async () => ({ progress: 100 }),

  getActiveModel: async () => 'vosk-small-cn-0.22',

  setActiveModel: async () => true,

  getWhisperCliInfo: async () => ({
    available: true,
    modelPath: 'bundled',
    defaultModelPath: 'bundled',
  }),

  getSettings: async () => {
    const s = await Preferences.get({ key: 'settings' });
    return s.value ? JSON.parse(s.value) : {
      scoringMode: 'all-or-nothing' as const,
      presentationMode: 'hide-pinyin' as const,
      studyMode: 'sm2' as const,
      cardAnimation: 'flip' as const,
      partialToneErrors: 1,
    };
  },

  saveSettings: async (settings: any) => {
    await Preferences.set({ key: 'settings', value: JSON.stringify(settings) });
    return settings;
  },

  selectCSVDeck: async () => {
    return { canceled: true, filePaths: [] };
  },

  showInFolder: async (filePath: string) => {
    // Mobile sharing not available without @capacitor/sharing
    console.warn('showInFolder not implemented without @capacitor/sharing');
  },

  getAudioDevices: async () => {
    return { outputDevices: [], inputDevices: [] };
  },

  setOutputDevice: async (deviceId: string) => {
    await Preferences.set({ key: 'outputDeviceId', value: deviceId });
    return {};
  },

  setMicrophoneDevice: async (deviceId: string) => {
    await Preferences.set({ key: 'microphoneDeviceId', value: deviceId });
    return {};
  },

  testOutputDevice: async () => ({ success: true, message: 'Test sound would play through this device' }),

  testMicrophone: async () => ({ success: true, message: 'Permission requested' }),

  testMicrophoneReal: async () => {
    try {
      const stream = await (navigator as any).mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.message || 'Permission denied' };
    }
  },

  testOutputDeviceReal: async () => {
    return { success: true, message: 'Test tone playing...' };
  },

  pollAudioDevices: async () => {
    return { outputDevices: [], inputDevices: [] };
  },

  requestAudioPermission: async () => {
    try {
      const stream = await (navigator as any).mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.message || 'Permission denied' };
    }
  },

  enumerateAudioDevices: async () => {
    try {
      const devices = await (navigator as any).mediaDevices.enumerateDevices();
      const outputDevices: Array<{ deviceId: string; label: string; type: 'output' }> = [];
      const inputDevices: Array<{ deviceId: string; label: string; type: 'input' }> = [];
      for (const device of devices) {
        if (device.kind === 'audiooutput') {
          outputDevices.push({ deviceId: device.deviceId, label: device.label || `Output ${outputDevices.length + 1}`, type: 'output' });
        } else if (device.kind === 'audioinput') {
          inputDevices.push({ deviceId: device.deviceId, label: device.label || `Microphone ${inputDevices.length + 1}`, type: 'input' });
        }
      }
      const seenOutput = new Set<string>();
      const seenInput = new Set<string>();
      const uniqueOutput: typeof outputDevices = [];
      const uniqueInput: typeof inputDevices = [];
      for (const d of outputDevices) {
        if (!seenOutput.has(d.deviceId)) { seenOutput.add(d.deviceId); uniqueOutput.push(d); }
      }
      for (const d of inputDevices) {
        if (!seenInput.has(d.deviceId)) { seenInput.add(d.deviceId); uniqueInput.push(d); }
      }
      return { outputDevices: uniqueOutput, inputDevices: uniqueInput };
    } catch (err: any) {
      console.error('Failed to enumerate audio devices:', err);
      return { outputDevices: [], inputDevices: [] };
    }
  },

  onTestOutputTone: (cb: () => void) => {
    window.addEventListener('test-output-tone', cb);
    return () => window.removeEventListener('test-output-tone', cb);
  },

  getUserConfig: async () => {
    const result = await (Preferences as any).getAll();
    return (result as any).value as Record<string, string>;
  },

  saveUserConfig: async (key: string, value: string) => {
    await Preferences.set({ key, value });
    return true;
  },

  deleteDeck: async (deckId: string) => {
    const deckStore = await import('../capacitor/deck-store');
    return { success: await deckStore.deleteDeck(deckId) };
  },

  importCSV: async (filePath: string) => {
    const deckStore = await import('../capacitor/deck-store');
    return deckStore.importFromFile(filePath);
  },

  exportTheme: async (theme: any) => JSON.stringify(theme, null, 2),

  importTheme: async (json: string) => {
    try {
      const theme = JSON.parse(json);
      if (!theme.id || !theme.name || !theme.colors || !theme.fonts) {
        return { success: false, error: 'Invalid theme: missing required fields' };
      }
      if (!theme.colors.toneColors || theme.colors.toneColors.length !== 4) {
        return { success: false, error: 'Invalid theme: must have 4 tone colors' };
      }
      const importId = theme.isCustom ? theme.id : `imported-${theme.id}-${Date.now()}`;
      const raw = await Preferences.get({ key: 'customThemes' });
      let themes: any[] = [];
      if (raw.value) { themes = JSON.parse(raw.value); }
      themes = themes.filter((t: any) => t.id !== importId);
      themes.push({ ...theme, id: importId, isCustom: true, colors: { ...theme.colors }, fonts: { ...theme.fonts } });
      await Preferences.set({ key: 'customThemes', value: JSON.stringify(themes) });
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  deleteCustomTheme: async (id: string) => {
    const raw = await Preferences.get({ key: 'customThemes' });
    if (!raw.value) return true;
    let themes: any[] = [];
    try { themes = JSON.parse(raw.value); } catch { return true; }
    themes = themes.filter((t: any) => t.id !== id);
    await Preferences.set({ key: 'customThemes', value: JSON.stringify(themes) });
    return true;
  },

  getAllThemes: async () => {
    const raw = await Preferences.get({ key: 'customThemes' });
    let customThemes: any[] = [];
    if (raw.value) {
      try { customThemes = JSON.parse(raw.value); } catch { customThemes = []; }
    }
    const builtin = [
      { id: 'dark', name: 'Dark', isDark: true, isCustom: false },
      { id: 'light', name: 'Light', isDark: false, isCustom: false },
      { id: 'sepia', name: 'Sepia', isDark: false, isCustom: false },
      { id: 'high-contrast', name: 'High Contrast', isDark: true, isCustom: false },
    ];
    return [...builtin, ...customThemes];
  },

  setActiveTheme: async (id: string) => {
    await Preferences.set({ key: 'activeTheme', value: id });
    return true;
  },

  getThemeById: async (id: string) => {
    const raw = await Preferences.get({ key: 'customThemes' });
    let customThemes: any[] = [];
    if (raw.value) {
      try { customThemes = JSON.parse(raw.value); } catch { customThemes = []; }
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
  },
};

export { bridge };
