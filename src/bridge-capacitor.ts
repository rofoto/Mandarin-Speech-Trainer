import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { listDecks, getDeckCards, getSeqCards, deleteDeck, importFromFile } from '../capacitor/deck-store';

// Builtin themes data (mirrors themes.ts for Capacitor mode)
const BUILTIN_THEMES = [
  {
    id: 'dark', name: 'Dark', isDark: true, isCustom: false,
    colors: {
      bgPrimary: '#0f0f1a', bgSurface: '#1a1a2e', bgSurfaceHover: '#2a2a4a', bgInput: '#0f0f1a',
      bgOverlay: 'rgba(0,0,0,0.5)', bgCard: '#1e1e3a', bgCardShadow: 'rgba(0,0,0,0.4)',
      bgProgress: '#2a2a4a', bgSuccess: '#052e16', bgWarning: '#1a1a2e', bgDanger: '#2e0505',
      bgGradientStart: '#0f0f1a', bgGradientEnd: '#1a1a3e', borderSubtle: '#2a2a4a', borderAccent: '#4f46e5',
      textPrimary: '#e0e0e0', textSecondary: '#888', textMuted: '#666', textAccent: '#60a5fa',
      textSuccess: '#34d399', textWarning: '#fbbf24', textDanger: '#f87171',
      accentPrimary: '#4f46e5', accentPrimaryHover: '#6366f1', accentPrimaryActive: '#7c3aed',
      accentSecondary: '#818cf8', toneColors: ['#60a5fa', '#34d399', '#fbbf24', '#f87171'],
      boxShadow: '0 20px 60px rgba(0,0,0,0.5)', boxShadowCard: '0 10px 40px rgba(0,0,0,0.4)',
      boxShadowMenu: '0 8px 24px rgba(0,0,0,0.4)', micShadow: 'rgba(79,70,229,0.4)',
      micBg: '#4f46e5', micBgActive: '#6366f1', ratingAgain: '#dc2626', ratingHard: '#d97706',
      ratingGood: '#059669', ratingEasy: '#2563eb', codeBg: '#0f0f1a', codeText: '#4f46e5',
      linkColor: '#60a5fa',
    },
    fonts: {
      english: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
      pinyin: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
      mandarin: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif",
      mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
    },
    sizes: {
      cardFrontHanzi: 120, cardFrontPinyin: 48, cardBackHanzi: 40, cardBackPinyin: 54,
      cardBackExtra: 14, toneLabel: 10, resultScore: 48,
    },
  },
  {
    id: 'light', name: 'Light', isDark: false, isCustom: false,
    colors: {
      bgPrimary: '#f5f5f5', bgSurface: '#ffffff', bgSurfaceHover: '#e8e8e8', bgInput: '#f0f0f0',
      bgOverlay: 'rgba(0,0,0,0.3)', bgCard: '#ffffff', bgCardShadow: 'rgba(0,0,0,0.1)',
      bgProgress: '#e0e0e0', bgSuccess: '#d1fae5', bgWarning: '#fef3c7', bgDanger: '#fee2e2',
      bgGradientStart: '#f0f0ff', bgGradientEnd: '#e8e8f8', borderSubtle: '#e0e0e0', borderAccent: '#4f46e5',
      textPrimary: '#1a1a2e', textSecondary: '#555555', textMuted: '#888888', textAccent: '#4f46e5',
      textSuccess: '#059669', textWarning: '#d97706', textDanger: '#dc2626',
      accentPrimary: '#4f46e5', accentPrimaryHover: '#6366f1', accentPrimaryActive: '#7c3aed',
      accentSecondary: '#818cf8', toneColors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'],
      boxShadow: '0 20px 60px rgba(0,0,0,0.1)', boxShadowCard: '0 10px 40px rgba(0,0,0,0.08)',
      boxShadowMenu: '0 8px 24px rgba(0,0,0,0.12)', micShadow: 'rgba(79,70,229,0.3)',
      micBg: '#4f46e5', micBgActive: '#6366f1', ratingAgain: '#dc2626', ratingHard: '#d97706',
      ratingGood: '#059669', ratingEasy: '#2563eb', codeBg: '#f0f0f0', codeText: '#4f46e5',
      linkColor: '#4f46e5',
    },
    fonts: {
      english: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
      pinyin: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
      mandarin: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif",
      mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
    },
    sizes: {
      cardFrontHanzi: 120, cardFrontPinyin: 48, cardBackHanzi: 40, cardBackPinyin: 54,
      cardBackExtra: 14, toneLabel: 10, resultScore: 48,
    },
  },
  {
    id: 'sepia', name: 'Sepia', isDark: false, isCustom: false,
    colors: {
      bgPrimary: '#f4ecd8', bgSurface: '#faf3e0', bgSurfaceHover: '#f0e8d0', bgInput: '#efe5cc',
      bgOverlay: 'rgba(60,40,10,0.4)', bgCard: '#faf3e0', bgCardShadow: 'rgba(60,40,10,0.15)',
      bgProgress: '#e0d5b8', bgSuccess: '#d4e8c8', bgWarning: '#f5e6b8', bgDanger: '#f0c8b8',
      bgGradientStart: '#f4ecd8', bgGradientEnd: '#e8dcc0', borderSubtle: '#d4c8a8', borderAccent: '#8b6914',
      textPrimary: '#3c2415', textSecondary: '#6b5a42', textMuted: '#9a8a70', textAccent: '#8b6914',
      textSuccess: '#4a7c3f', textWarning: '#a67c00', textDanger: '#a63d2a',
      accentPrimary: '#8b6914', accentPrimaryHover: '#a67c00', accentPrimaryActive: '#b8890a',
      accentSecondary: '#c49b2a', toneColors: ['#2563eb', '#16a34a', '#d97706', '#dc2626'],
      boxShadow: '0 20px 60px rgba(60,40,10,0.12)', boxShadowCard: '0 10px 40px rgba(60,40,10,0.1)',
      boxShadowMenu: '0 8px 24px rgba(60,40,10,0.15)', micShadow: 'rgba(139,105,20,0.3)',
      micBg: '#8b6914', micBgActive: '#a67c00', ratingAgain: '#dc2626', ratingHard: '#d97706',
      ratingGood: '#16a34a', ratingEasy: '#2563eb', codeBg: '#efe5cc', codeText: '#8b6914',
      linkColor: '#8b6914',
    },
    fonts: {
      english: "'Georgia', 'Noto Serif', serif",
      pinyin: "'Georgia', 'Noto Serif', serif",
      mandarin: "'Noto Serif SC', 'Source Han Serif SC', 'SimSun', serif",
      mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
    },
    sizes: {
      cardFrontHanzi: 120, cardFrontPinyin: 48, cardBackHanzi: 40, cardBackPinyin: 54,
      cardBackExtra: 14, toneLabel: 10, resultScore: 48,
    },
  },
  {
    id: 'high-contrast', name: 'High Contrast', isDark: true, isCustom: false,
    colors: {
      bgPrimary: '#000000', bgSurface: '#0a0a0a', bgSurfaceHover: '#1a1a1a', bgInput: '#000000',
      bgOverlay: 'rgba(0,0,0,0.6)', bgCard: '#111111', bgCardShadow: 'rgba(0,0,0,0.6)',
      bgProgress: '#333333', bgSuccess: '#002200', bgWarning: '#222200', bgDanger: '#220000',
      bgGradientStart: '#000000', bgGradientEnd: '#0a0a0a', borderSubtle: '#444444', borderAccent: '#00ffff',
      textPrimary: '#ffffff', textSecondary: '#cccccc', textMuted: '#888888', textAccent: '#00ffff',
      textSuccess: '#00ff00', textWarning: '#ffff00', textDanger: '#ff0000',
      accentPrimary: '#00ffff', accentPrimaryHover: '#33ffff', accentPrimaryActive: '#66ffff',
      accentSecondary: '#ff00ff', toneColors: ['#00ffff', '#00ff00', '#ffff00', '#ff0000'],
      boxShadow: '0 20px 60px rgba(0,0,0,0.7)', boxShadowCard: '0 10px 40px rgba(0,0,0,0.5)',
      boxShadowMenu: '0 8px 24px rgba(0,0,0,0.6)', micShadow: 'rgba(0,255,255,0.4)',
      micBg: '#00ffff', micBgActive: '#33ffff', ratingAgain: '#ff0000', ratingHard: '#ffff00',
      ratingGood: '#00ff00', ratingEasy: '#00ffff', codeBg: '#000000', codeText: '#00ffff',
      linkColor: '#00ffff',
    },
    fonts: {
      english: "'Arial', 'Segoe UI', sans-serif",
      pinyin: "'Arial', 'Segoe UI', sans-serif",
      mandarin: "'Microsoft YaHei', 'SimHei', sans-serif",
      mono: "'Consolas', 'Courier New', monospace",
    },
    sizes: {
      cardFrontHanzi: 120, cardFrontPinyin: 48, cardBackHanzi: 40, cardBackPinyin: 54,
      cardBackExtra: 14, toneLabel: 10, resultScore: 48,
    },
  },
];

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

async function getCustomThemes(): Promise<any[]> {
  try {
    const raw = await (Preferences as any).get({ key: 'customThemes' });
    if (raw.value) return JSON.parse(raw.value);
  } catch { /* ignore */ }
  return [];
}

async function setCustomThemes(themes: any[]): Promise<void> {
  await Preferences.set({ key: 'customThemes', value: JSON.stringify(themes) });
}

async function getActiveThemeId(): Promise<string> {
  try {
    const raw = await (Preferences as any).get({ key: 'activeTheme' });
    if (raw.value) return raw.value;
  } catch { /* ignore */ }
  return 'dark';
}

async function setActiveThemeId(id: string): Promise<void> {
  await Preferences.set({ key: 'activeTheme', value: id });
}

async function getSettings(): Promise<any> {
  try {
    const raw = await (Preferences as any).get({ key: 'settings' });
    if (raw.value) return JSON.parse(raw.value);
  } catch { /* ignore */ }
  return {
    scoringMode: 'all-or-nothing' as const,
    presentationMode: 'hide-pinyin' as const,
    studyMode: 'sm2' as const,
    cardAnimation: 'flip' as const,
    partialToneErrors: 1,
  };
}

async function saveSettings(settings: any): Promise<any> {
  await Preferences.set({ key: 'settings', value: JSON.stringify(settings) });
  return settings;
}

async function getThemeById(id: string): Promise<any> {
  const builtin = BUILTIN_THEMES.find(t => t.id === id);
  if (builtin) return deepClone(builtin);
  const custom = await getCustomThemes();
  const found = custom.find((t: any) => t.id === id);
  if (found) return deepClone(found);
  return null;
}

async function getAllThemes(): Promise<any[]> {
  const custom = await getCustomThemes();
  return [...BUILTIN_THEMES, ...custom];
}

export const bridge = {
  // === Deck operations ===
  importDeck: async (filePath: string) => {
    return { success: false, error: 'Not available on mobile' };
  },

  getDecks: async (): Promise<any[]> => {
    try {
      return await listDecks();
    } catch {
      return [];
    }
  },

  getDeckCards: async (deckId: string): Promise<any[]> => {
    try {
      return await getDeckCards(deckId);
    } catch {
      return [];
    }
  },

  getDeckProgress: async (deckId: string): Promise<any> => {
    // Simple progress tracking via Preferences
    try {
      const raw = await (Preferences as any).get({ key: `progress:${deckId}` });
      if (raw.value) return JSON.parse(raw.value);
    } catch { /* ignore */ }
    return { deckId, totalCards: 0, studiedCards: 0, masteredCards: 0, dueCards: 0, mastery: 0 };
  },

  recordRating: async (deckId: string, cardId: string, rating: string): Promise<void> => {
    // Simple progress tracking via Preferences
    try {
      const raw = await (Preferences as any).get({ key: `progress:${deckId}` });
      let progress: any = {};
      if (raw.value) progress = JSON.parse(raw.value);
      if (!progress.cards) progress.cards = {};

      const card = progress.cards[cardId] || { easeFactor: 2.5, interval: 0, repetitions: 0 };
      let easeFactor = card.easeFactor || 2.5;
      let interval = card.interval || 0;
      let repetitions = card.repetitions || 0;

      switch (rating) {
        case 'again':
          interval = 0;
          repetitions = 0;
          easeFactor = Math.max(1.3, easeFactor - 0.2);
          break;
        case 'hard':
          if (repetitions <= 1) { interval = 6; }
          else { interval = Math.round(interval * 1.2); }
          easeFactor = Math.max(1.3, easeFactor - 0.15);
          repetitions++;
          break;
        case 'good':
          if (repetitions === 0) { interval = 1; }
          else if (repetitions === 1) { interval = 6; }
          else { interval = Math.round(interval * easeFactor); }
          repetitions++;
          break;
        case 'easy':
          if (repetitions === 0) { interval = 4; }
          else if (repetitions === 1) { interval = 10; }
          else { interval = Math.round(interval * easeFactor * 1.3); }
          easeFactor += 0.15;
          repetitions++;
          break;
      }

      progress.cards[cardId] = { easeFactor, interval, repetitions, lastRating: rating, nextReview: Date.now() + interval * 24 * 60 * 60 * 1000 };
      await Preferences.set({ key: `progress:${deckId}`, value: JSON.stringify(progress) });
    } catch (e) {
      console.error('Failed to record rating:', e);
    }
  },

  getDueCards: async (deckId: string): Promise<string[]> => {
    try {
      const raw = await (Preferences as any).get({ key: `progress:${deckId}` });
      if (!raw.value) return [];
      const progress = JSON.parse(raw.value);
      if (!progress.cards) return [];
      const now = new Date().toISOString();
      return Object.entries(progress.cards)
        .filter(([_, card]: [string, any]) => !card.nextReview || card.nextReview <= Date.now())
        .map(([cardId]: [string, any]) => cardId);
    } catch {
      return [];
    }
  },

  getSeqCards: async (deckId: string): Promise<any[]> => {
    try {
      return await getSeqCards(deckId);
    } catch {
      return [];
    }
  },

  // === Model operations ===
  getAvailableModels: async (): Promise<any[]> => [],
  getDownloadedModels: async (): Promise<any[]> => [],
  downloadModel: async (): Promise<{ success: boolean }> => ({ success: false }),
  deleteModel: async (): Promise<boolean> => false,
  getDownloadProgress: async (): Promise<any> => ({ progress: 0 }),
  getActiveModel: async (): Promise<string | null> => null,
  setActiveModel: async (): Promise<boolean> => false,

  // === Model event listeners (no-ops on mobile) ===
  onModelDownloadProgress: (cb: (data: any) => void): (() => void) | void => { return () => {}; },
  onModelDownloadComplete: (cb: (data: any) => void): (() => void) | void => { return () => {}; },
  onModelDeleted: (cb: (data: any) => void): (() => void) | void => { return () => {}; },

  // === Whisper ===
  getWhisperCliInfo: async (): Promise<any> => ({ available: false }),
  runWhisperCli: async (): Promise<any> => {
    throw new Error('Speech recognition not available on mobile');
  },

  // === Settings ===
  getSettings,
  saveSettings,

  // === File operations ===
  selectCSVDeck: async (): Promise<any> => ({ canceled: true, filePaths: [] }),
  showInFolder: async (): Promise<void> => {},
  importCSV: async (filePath: string): Promise<any> => {
    try {
      const deck = await importFromFile(filePath);
      return {
        id: deck.id,
        name: deck.name,
        cardCount: deck.cardCount,
        importDate: new Date().toISOString(),
        mediaPath: '',
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  pickCSVFile: async (): Promise<
    | { name: string; content: string }
    | { mode: 'paste' }
    | null
  > => {
    return new Promise(resolve => {
      let input = (window as any).__mandarinFlashCSVInput;
      if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv,text/csv';
        input.style.display = 'none';
        (window as any).__mandarinFlashCSVInput = input;
        document.body.appendChild(input);
      }

      const cleanup = () => {
        input.removeEventListener('change', onChange);
        input.removeEventListener('error', onError);
        input.value = '';
      };

      const onError = () => {
        cleanup();
        resolve({ mode: 'paste' });
      };

      const onChange = () => {
        const file = input.files?.[0];
        cleanup();
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const content = reader.result as string;
          resolve({ name: file.name, content });
        };
        reader.onerror = () => {
          resolve({ mode: 'paste' });
        };
        reader.readAsText(file);
      };

      input.addEventListener('change', onChange);
      input.addEventListener('error', onError, true);

      try {
        input.click();
      } catch {
        cleanup();
        resolve({ mode: 'paste' });
      }
    });
  },

  importCSVFromText: async (text: string, fileName: string): Promise<any> => {
    try {
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) throw new Error('CSV must have a header row and at least one data row');

      const header = lines[0].split(',').map(h => h.trim().toLowerCase());
      const hanziIdx = header.findIndex(h => h.includes('hanzi') || h.includes('char') || h.includes('front'));
      const backIdx = header.findIndex(h => h.includes('pinyin') || h.includes('answer') || h.includes('back'));

      if (hanziIdx === -1) throw new Error('CSV must have a column for Hanzi characters');
      if (backIdx === -1) throw new Error('CSV must have a column for pinyin/answer');

      const deckId = `deck-${Date.now()}`;
      const cards: any[] = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        if (cols.length <= Math.max(hanziIdx, backIdx)) continue;

        const hanzi = cols[hanziIdx] || '';
        const back = backIdx !== -1 ? cols[backIdx] : '';

        if (!hanzi && !back) continue;

        cards.push({
          id: `${deckId}-card-${i}`,
          deckId,
          front: hanzi,
          back,
          tags: [],
          mediaFiles: [],
        });
      }

      if (cards.length === 0) throw new Error('No valid cards found in CSV');

      // Save to Capacitor Filesystem
      const deckDir = `decks/${deckId}`;
      await Filesystem.mkdir({ path: deckDir, directory: Directory.Data, recursive: true });

      await Filesystem.writeFile({
        path: `${deckDir}/cards.json`,
        data: JSON.stringify(cards, null, 2),
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });

      // Update deck list
      const deckListPath = 'decks/deck-list.json';
      let deckList: any[] = [];
      try {
        const existing = await Filesystem.readFile({ path: deckListPath, directory: Directory.Data, encoding: Encoding.UTF8 });
        deckList = JSON.parse(typeof existing.data === 'string' ? existing.data : new TextDecoder().decode(existing.data as unknown as ArrayBuffer));
      } catch { /* empty */ }

      deckList.push({
        id: deckId,
        name: fileName.replace('.csv', ''),
        cardCount: cards.length,
        importDate: new Date().toISOString(),
        mediaPath: '',
      });

      await Filesystem.writeFile({
        path: deckListPath,
        data: JSON.stringify(deckList, null, 2),
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });

      return {
        id: deckId,
        name: fileName.replace('.csv', ''),
        cardCount: cards.length,
        importDate: new Date().toISOString(),
        mediaPath: '',
      };
    } catch (e: any) {
      throw e;
    }
  },

  // === Audio operations ===
  getAudioDevices: async (): Promise<any> => ({ outputDevices: [], inputDevices: [] }),
  setOutputDevice: async (): Promise<any> => ({}),
  setMicrophoneDevice: async (): Promise<any> => ({}),
  testOutputDevice: async (): Promise<any> => ({ success: true, message: 'Test sound would play' }),
  testMicrophone: async (): Promise<any> => ({ success: true, message: 'Permission requested' }),

  testMicrophoneReal: async (): Promise<any> => {
    try {
      const stream = await (navigator as any).mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.message || 'Permission denied' };
    }
  },

  testOutputDeviceReal: async (): Promise<any> => {
    try {
      const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
      const audioCtx = new AudioContextClass();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.5);
      setTimeout(() => audioCtx.close(), 1000);
      return { success: true, message: 'Test tone playing...' };
    } catch (e: any) {
      return { success: false, message: e.message || 'Failed to play test tone' };
    }
  },

  pollAudioDevices: async (): Promise<any> => {
    return bridge.enumerateAudioDevices();
  },

  requestAudioPermission: async (): Promise<any> => {
    try {
      const stream = await (navigator as any).mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.message || 'Permission denied' };
    }
  },

  enumerateAudioDevices: async (): Promise<any> => {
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

  onTestOutputTone: (cb: () => void): (() => void) | void => {
    const handler = () => cb();
    window.addEventListener('test-output-tone', handler);
    return () => window.removeEventListener('test-output-tone', handler);
  },

  // === Config ===
  getUserConfig: async (): Promise<Record<string, string>> => {
    const result = await (Preferences as any).getAll();
    return result.value as Record<string, string>;
  },

  saveUserConfig: async (key: string, value: string): Promise<boolean> => {
    await Preferences.set({ key, value });
    return true;
  },

  // === Deck management ===
  deleteDeck: async (deckId: string): Promise<{ success: boolean }> => {
    try {
      const deleted = await deleteDeck(deckId);
      return { success: deleted };
    } catch {
      return { success: false };
    }
  },

  // === Theme operations ===
  exportTheme: async (theme: any): Promise<string> => JSON.stringify(theme, null, 2),

  importTheme: async (json: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const theme = JSON.parse(json);
      if (!theme.id || !theme.name || !theme.colors || !theme.fonts) {
        return { success: false, error: 'Invalid theme: missing required fields (id, name, colors, fonts)' };
      }
      if (!theme.colors.toneColors || theme.colors.toneColors.length !== 4) {
        return { success: false, error: 'Invalid theme: must have 4 tone colors' };
      }
      const importId = theme.isCustom ? theme.id : `imported-${theme.id}-${Date.now()}`;
      const custom = await getCustomThemes();
      const filtered = custom.filter((t: any) => t.id !== importId);
      filtered.push({ ...theme, id: importId, isCustom: true, colors: { ...theme.colors }, fonts: { ...theme.fonts } });
      await setCustomThemes(filtered);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  deleteCustomTheme: async (id: string): Promise<boolean> => {
    const themes = await getCustomThemes();
    const filtered = themes.filter((t: any) => t.id !== id);
    await setCustomThemes(filtered);
    return true;
  },

  getAllThemes,
  setActiveTheme: async (id: string): Promise<boolean> => {
    await setActiveThemeId(id);
    return true;
  },
  getThemeById,
};
