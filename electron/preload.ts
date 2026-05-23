import { contextBridge, ipcRenderer } from 'electron';

const safeInvoke = (channel: string, ...args: any[]) => {
  try {
    return ipcRenderer.invoke(channel, ...args);
  } catch (err) {
    console.error(`>>> [PRELOAD] IPC invoke failed for '${channel}':`, err);
    return null;
  }
};

const safeOn = (channel: string, handler: any) => {
  try {
    ipcRenderer.on(channel, handler);
  } catch (err) {
    console.error(`IPC on failed for '${channel}':`, err);
  }
};

const safeRemoveListener = (channel: string, handler: any) => {
  try {
    ipcRenderer.removeListener(channel, handler);
  } catch (err) {
    console.error(`IPC removeListener failed for '${channel}':`, err);
  }
};

contextBridge.exposeInMainWorld('electronAPI', {
  importDeck: (filePath: string) => safeInvoke('import-deck', filePath),
  getDecks: () => safeInvoke('get-decks'),
  getDeckCards: (deckId: string) => safeInvoke('get-deck-cards', deckId),
  getDeckProgress: (deckId: string) => safeInvoke('get-deck-progress', deckId),
  recordRating: (deckId: string, cardId: string, rating: string) =>
    safeInvoke('record-rating', deckId, cardId, rating),
  getDueCards: (deckId: string) => safeInvoke('get-due-cards', deckId),
  getSeqCards: (deckId: string) => safeInvoke('get-seq-cards', deckId),
  getAvailableModels: () => safeInvoke('get-available-models'),
  getDownloadedModels: () => safeInvoke('get-downloaded-models'),
  downloadModel: (modelSize: string) => safeInvoke('download-model', modelSize),
  deleteModel: (modelSize: string) => safeInvoke('delete-model', modelSize),
  getDownloadProgress: (modelSize: string) => safeInvoke('get-download-progress', modelSize),
  getActiveModel: () => safeInvoke('get-active-model'),
  setActiveModel: (modelSize: string) => safeInvoke('set-active-model', modelSize),
  onModelDownloadProgress: (cb: (data: any) => void) => {
    const handler = (_event: any, data: any) => cb(data);
    safeOn('model-download-progress', handler);
    return () => safeRemoveListener('model-download-progress', handler);
  },
  onModelDownloadComplete: (cb: (data: any) => void) => {
    const handler = (_event: any, data: any) => cb(data);
    safeOn('model-download-complete', handler);
    return () => safeRemoveListener('model-download-complete', handler);
  },
  onModelDeleted: (cb: (data: any) => void) => {
    const handler = (_event: any, data: any) => cb(data);
    safeOn('model-deleted', handler);
    return () => safeRemoveListener('model-deleted', handler);
  },
  getWhisperCliInfo: () => safeInvoke('get-whisper-cli-info'),
  getSettings: () => safeInvoke('get-settings'),
  saveSettings: (settings: any) => safeInvoke('save-settings', settings),
  selectCSVDeck: () => safeInvoke('select-csv-deck'),
  showInFolder: (filePath: string) => safeInvoke('show-in-folder', filePath),
  getAudioDevices: () => safeInvoke('get-audio-devices'),
  setOutputDevice: (deviceId: string) => safeInvoke('set-output-device', deviceId),
  setMicrophoneDevice: (deviceId: string) => safeInvoke('set-microphone-device', deviceId),
  testOutputDevice: (deviceId: string) => safeInvoke('test-output-device', deviceId),
  testMicrophone: () => safeInvoke('test-microphone'),
  testMicrophoneReal: async () => {
    return safeInvoke('test-microphone-real');
  },
  testOutputDeviceReal: async (deviceId: string) => {
    return safeInvoke('test-output-device-real', deviceId);
  },
  pollAudioDevices: async () => {
    return safeInvoke('get-audio-devices');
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
          outputDevices.push({ deviceId: device.deviceId, label: device.label || `Output ${outputDevices.length + 1}`, type: 'output' as const });
        } else if (device.kind === 'audioinput') {
          inputDevices.push({ deviceId: device.deviceId, label: device.label || `Microphone ${inputDevices.length + 1}`, type: 'input' as const });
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
    const handler = () => cb();
    safeOn('test-output-tone', handler);
    return () => safeRemoveListener('test-output-tone', handler);
  },
  runWhisperCli: async (wavBuffer: any) => {
    return safeInvoke('run-whisper-cli', wavBuffer);
  },
  getUserConfig: async () => {
    return safeInvoke('get-user-config');
  },
  saveUserConfig: async (key: string, value: string) => {
    return safeInvoke('save-user-config', key, value);
  },
  getCacheDir: () => safeInvoke('get-cache-dir'),
  deleteDeck: async (deckId: string) => safeInvoke('delete-deck', deckId),
  importCSV: (filePath: string) => safeInvoke('import-csv', filePath),
  pickCSVFile: async () => safeInvoke('pick-csv-file'),
  importCSVFromText: async (text: string, fileName: string) =>
    safeInvoke('import-csv-from-text', text, fileName),
  exportTheme: (theme: any) => safeInvoke('export-theme', theme),
  importTheme: (json: string) => safeInvoke('import-theme', json),
  deleteCustomTheme: (id: string) => safeInvoke('delete-custom-theme', id),
  getAllThemes: () => safeInvoke('get-all-themes'),
  setActiveTheme: (id: string) => safeInvoke('set-active-theme', id),
  getThemeById: (id: string) => safeInvoke('get-theme-by-id', id),
});
