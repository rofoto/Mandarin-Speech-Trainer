interface AudioDevice {
  deviceId: string;
  label: string;
  type: 'input' | 'output';
}

interface AudioDeviceList {
  outputDevices: AudioDevice[];
  inputDevices: AudioDevice[];
}

interface TestResult {
  success: boolean;
  message: string;
}

interface TranscriptionResult {
  text: string;
  pinyin: string;
  confidence: number;
  tones: number[];
}

interface ElectronAPI {
  importDeck: (filePath: string) => Promise<any>;
  getDecks: () => Promise<any[]>;
  getDeckCards: (deckId: string) => Promise<any[]>;
  getDeckProgress: (deckId: string) => Promise<any>;
  recordRating: (deckId: string, cardId: string, rating: string) => Promise<void>;
  getDueCards: (deckId: string) => Promise<string[]>;
  getSeqCards: (deckId: string) => Promise<any[]>;
  getAvailableModels: () => Promise<any[]>;
  getDownloadedModels: () => Promise<any[]>;
  downloadModel: (modelSize: string) => Promise<{ success: boolean; error?: string }>;
  deleteModel: (modelSize: string) => Promise<boolean>;
  getDownloadProgress: (modelSize: string) => Promise<any>;
  getActiveModel: () => Promise<string | null>;
  setActiveModel: (modelSize: string) => Promise<boolean>;
  onModelDownloadProgress: (cb: (data: any) => void) => (() => void) | void;
  onModelDownloadComplete: (cb: (data: any) => void) => (() => void) | void;
  onModelDeleted: (cb: (data: any) => void) => (() => void) | void;
  getWhisperCliInfo: () => Promise<any>;
  getSettings: () => Promise<any>;
  saveSettings: (settings: any) => Promise<any>;
  selectCSVDeck: () => Promise<any>;
  showInFolder: (filePath: string) => Promise<void>;
  getAudioDevices: () => Promise<AudioDeviceList>;
  setOutputDevice: (deviceId: string) => Promise<any>;
  setMicrophoneDevice: (deviceId: string) => Promise<any>;
  testOutputDevice: (deviceId: string) => Promise<TestResult>;
  testMicrophone: () => Promise<TestResult>;
  testMicrophoneReal: () => Promise<TestResult>;
  testOutputDeviceReal: (deviceId: string) => Promise<TestResult>;
  pollAudioDevices: () => Promise<AudioDeviceList>;
  requestAudioPermission: () => Promise<{ success: boolean; message?: string }>;
  enumerateAudioDevices: () => Promise<AudioDeviceList>;
  runWhisperCli: (wavBuffer: any) => Promise<TranscriptionResult>;
  getUserConfig: () => Promise<Record<string, string>>;
  saveUserConfig: (key: string, value: string) => Promise<boolean>;
  deleteDeck: (deckId: string) => Promise<{ success: boolean }>;
  importCSV: (filePath: string) => Promise<any>;
  pickCSVFile: () => Promise<{ name: string; content: string } | { mode: 'paste' } | null>;
  importCSVFromText: (text: string, fileName: string) => Promise<any>;
  exportTheme: (theme: any) => Promise<string>;
  importTheme: (json: string) => Promise<{ success: boolean; error?: string }>;
  deleteCustomTheme: (id: string) => Promise<boolean>;
  getAllThemes: () => Promise<any[]>;
  setActiveTheme: (id: string) => Promise<boolean>;
  getThemeById: (id: string) => Promise<any>;
  onTestOutputTone: (cb: () => void) => (() => void) | void;
  getCacheDir: () => Promise<string>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
