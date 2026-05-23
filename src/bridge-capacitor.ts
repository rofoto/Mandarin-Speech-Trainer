import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { listDecks, getDeckCards, getSeqCards, deleteDeck, importFromFile } from '../capacitor/deck-store';
import { BUILTIN_THEMES } from './themes';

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

  getCacheDir: async (): Promise<string> => {
    return 'data';
  },
};
