import * as React from 'react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { animate, keyframes, easeInOut, easeOut, easeIn } from 'popmotion';
import { pinyin } from 'pinyin-pro';
import { Theme, BUILTIN_THEMES, SYSTEM_FONTS, DEFAULT_DARK_COLORS, DEFAULT_DARK_FONTS, DEFAULT_DARK_SIZES, ThemeColors, ThemeFonts } from './themes';
import { themeManager } from './theme-manager';

interface ThemeState {
  activeThemeId: string;
  allThemes: Theme[];
  themePreviews: Record<string, Theme>;
  customThemeEditor: Theme | null;
  showThemeEditor: boolean;
  themeImportText: string;
  showImportEditor: boolean;
  originalTheme: Theme | null;
}

interface Card {
  id: string;
  deckId: string;
  front: string;
  back: string;
  frontExtra?: string;
  backExtra?: string;
  tags: string[];
  mediaFiles: string[];
}

interface Deck {
  id: string;
  name: string;
  cardCount: number;
  importDate: string;
  mediaPath: string;
}

interface DeckProgress {
  deckId: string;
  totalCards: number;
  studiedCards: number;
  masteredCards: number;
  dueCards: number;
  mastery: number;
}

interface ScoringResult {
  passed: boolean;
  characterMatch: boolean;
  toneMatch: boolean;
  expectedChars: string;
  spokenChars: string;
  expectedTones: string;
  spokenTones: string;
  toneErrors: Array<{ position: number; expected: number; spoken: number }>;
  score: number;
}

interface AppSettings {
  scoringMode: 'all-or-nothing' | 'characters-only' | 'tone-only' | 'partial' | 'pinyin-only';
  presentationMode: 'hide-pinyin' | 'show-pinyin' | 'show-audio' | 'show-both';
  studyMode: 'sm2' | 'sequential';
  cardAnimation: 'flip' | 'slide-right' | 'slide-up' | 'none';
  partialToneErrors: number;
  outputDeviceId?: string;
  microphoneDeviceId?: string;
}

interface AudioDevice {
  deviceId: string;
  label: string;
  type: 'input' | 'output';
}

interface TranscriptionResult {
  text: string;
  pinyin: string;
  confidence: number;
  tones: number[];
}

const TONE_MAP: Record<string, number> = {
  '妈': 1, '麻': 2, '马': 3, '骂': 4,
  '八': 1, '拔': 2, '把': 3, '爸': 4,
  '衣': 1, '牙': 2, '眼': 3, '燕': 4,
  '天': 1, '田': 2, '点': 3, '电': 4,
  '高': 1, '糕': 1, '好': 3, '号': 4,
  '人': 2, '日': 4, '大': 4, '地': 4,
  '一': 1, '不': 4, '了': 4, '是': 4,
  '在': 4, '有': 3, '我': 3, '他': 1,
  '这': 4, '中': 1, '上': 4, '为': 2,
  '与': 3, '国': 2, '家': 1, '学': 2,
  '道': 4, '可': 3, '月': 4, '来': 2,
  '发': 3, '对': 4, '明': 2, '里': 3,
  '开': 1, '心': 1, '看': 1, '你': 3,
  '她': 1, '时': 2, '到': 4, '说': 1,
  '想': 3, '去': 4, '会': 4, '做': 4,
  '年': 2, '三': 3, '万': 4, '两': 3,
  '后': 4, '自': 4, '过': 4, '前': 2,
  '面': 4, '子': 3, '头': 2, '成': 2,
  '要': 3, '出': 1, '下': 4, '给': 3,
  '那': 4, '西': 1, '又': 4, '多': 1,
};

const TONE_MARK_MAP: Record<string, number> = {
  'ā': 1, 'á': 2, 'ǎ': 3, 'à': 4,
  'ē': 1, 'é': 2, 'ě': 3, 'è': 4,
  'ī': 1, 'í': 2, 'ǐ': 3, 'ì': 4,
  'ō': 1, 'ó': 2, 'ǒ': 3, 'ò': 4,
  'ū': 1, 'ú': 2, 'ǔ': 3, 'ù': 4,
  'ǖ': 1, 'ǘ': 2, 'ǚ': 3, 'ǜ': 4,
  'ń': 2, 'ň': 3,
};

const PINYIN_DATA: Record<string, { pinyin: string; tones: number[] }> = {
  '妈': { pinyin: 'm\u0101', tones: [1] },
  '麻': { pinyin: 'm\u00e1', tones: [2] },
  '马': { pinyin: 'm\u01ce', tones: [3] },
  '骂': { pinyin: 'm\u00e0', tones: [4] },
  '八': { pinyin: 'b\u0101', tones: [1] },
  '拔': { pinyin: 'b\u00e1', tones: [2] },
  '把': { pinyin: 'b\u01ce', tones: [3] },
  '爸': { pinyin: 'b\u00e0', tones: [4] },
  '衣': { pinyin: 'y\u012b', tones: [1] },
  '牙': { pinyin: 'y\u00e1', tones: [2] },
  '眼': { pinyin: 'y\u01cen', tones: [3] },
  '燕': { pinyin: 'y\u00e0n', tones: [4] },
  '天': { pinyin: 'ti\u0101n', tones: [1] },
  '田': { pinyin: 'ti\u00e1n', tones: [2] },
  '点': { pinyin: 'di\u01cen', tones: [3] },
  '电': { pinyin: 'di\u00e0n', tones: [4] },
  '高': { pinyin: 'g\u0101o', tones: [1] },
  '糕': { pinyin: 'g\u0101o', tones: [1] },
  '好': { pinyin: 'h\u01ceo', tones: [3] },
  '号': { pinyin: 'h\u00e0o', tones: [4] },
};

const DEMO_DECK_CARDS: Card[] = [
  { id: 'demo-1', deckId: 'demo', front: '\u5988', back: 'm\u0101', backExtra: 'mother (of)', tags: ['tones', 'family'], mediaFiles: [] },
  { id: 'demo-2', deckId: 'demo', front: '\u9ebb', back: 'm\u00e1', backExtra: 'hemp', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-3', deckId: 'demo', front: '\u9a6c', back: 'm\u01ce', backExtra: 'horse', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-4', deckId: 'demo', front: '\u9a82', back: 'm\u00e0', backExtra: 'to scold', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-5', deckId: 'demo', front: '\u516b', back: 'b\u0101', backExtra: 'eight', tags: ['tones', 'numbers'], mediaFiles: [] },
  { id: 'demo-6', deckId: 'demo', front: '\u62d4', back: 'b\u00e1', backExtra: 'to pull out', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-7', deckId: 'demo', front: '\u628a', back: 'b\u01ce', backExtra: 'classifier / to hold', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-8', deckId: 'demo', front: '\u7238', back: 'b\u00e0', backExtra: 'father', tags: ['tones', 'family'], mediaFiles: [] },
  { id: 'demo-9', deckId: 'demo', front: '\u8863', back: 'y\u012b', backExtra: 'clothing', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-10', deckId: 'demo', front: '\u7259', back: 'y\u00e1', backExtra: 'tooth', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-11', deckId: 'demo', front: '\u773c', back: 'y\u01cen', backExtra: 'eye', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-12', deckId: 'demo', front: '\u71d5', back: 'y\u00e0n', backExtra: 'swallow (bird)', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-13', deckId: 'demo', front: '\u5929', back: 'ti\u0101n', backExtra: 'sky / day', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-14', deckId: 'demo', front: '\u7530', back: 'ti\u00e1n', backExtra: 'field', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-15', deckId: 'demo', front: '\u70b9', back: 'di\u01cen', backExtra: 'point / dot', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-16', deckId: 'demo', front: '\u7535', back: 'di\u00e0n', backExtra: 'electricity', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-17', deckId: 'demo', front: '\u9ad8', back: 'g\u0101o', backExtra: 'tall / high', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-18', deckId: 'demo', front: '\u7cd5', back: 'g\u0101o', backExtra: 'cake / pastry', tags: ['tones', 'homophone'], mediaFiles: [] },
  { id: 'demo-19', deckId: 'demo', front: '\u597d', back: 'h\u01ceo', backExtra: 'good', tags: ['tones'], mediaFiles: [] },
  { id: 'demo-20', deckId: 'demo', front: '\u53f7', back: 'h\u00e0o', backExtra: 'number / mark', tags: ['tones'], mediaFiles: [] },
];

const DEMO_DECK: Deck = {
  id: 'demo',
  name: 'Demo - All 4 Tones',
  cardCount: 20,
  importDate: new Date().toISOString(),
  mediaPath: '',
};

const TONE_COLORS = ['#60a5fa', '#34d399', '#fbbf24', '#f87171'];
const TONE_NAMES = ['1st (flat)', '2nd (rising)', '3rd (dipping)', '4th (falling)'];

function extractTonesFromText(text: string): number[] {
  const tones: number[] = [];
  // If input has no Hanzi characters, it's already pinyin — extract tones directly
  let hasHanzi = false;
  for (const char of text) {
    const code = char.charCodeAt(0);
    if (code >= 0x4E00 && code <= 0x9FFF) {
      hasHanzi = true;
      break;
    }
  }
  let pinyins: string;
  if (hasHanzi) {
    pinyins = pinyin(text, { toneType: 'symbol', v: true, toneSandhi: false });
  } else {
    pinyins = text;
  }
  for (const p of pinyins) {
    for (const char of p) {
      const tone = TONE_MARK_MAP[char];
      if (tone) tones.push(tone);
    }
  }
  return tones;
}

function stripPunctuation(text: string): string {
  return text.replace(/[^\p{L}\p{N}\p{Mn}\p{Mc}\p{Me}]/gu, '').trim();
}

function textToPinyinStr(text: string): string {
  // If input has no Hanzi characters, it's already pinyin — return as-is
  for (const char of text) {
    const code = char.charCodeAt(0);
    if (code >= 0x4E00 && code <= 0x9FFF) {
      // Contains Hanzi — convert and strip spaces
      return pinyin(text, { toneType: 'symbol', v: true, toneSandhi: false }).replace(/\s/g, '');
    }
  }
  return text; // Already pinyin
}

function scoreAnswer(expected: string, spoken: string, settings: AppSettings): ScoringResult {
  const result: ScoringResult = {
    passed: false,
    characterMatch: false,
    toneMatch: false,
    expectedChars: expected,
    spokenChars: spoken,
    expectedTones: '',
    spokenTones: '',
    toneErrors: [],
    score: 0,
  };

  if (!spoken.trim()) return result;

  const expectedClean = stripPunctuation(expected);
  const spokenClean = stripPunctuation(spoken);

  const expectedPinyin = textToPinyinStr(expectedClean);
  const spokenPinyin = textToPinyinStr(spokenClean);

  result.characterMatch = expectedPinyin === spokenPinyin;

  const expectedTones = extractTonesFromText(expectedPinyin);
  const spokenTones = extractTonesFromText(spokenPinyin);

  const maxLen = Math.max(expectedTones.length, spokenTones.length);
  let toneErrorCount = 0;

  for (let i = 0; i < maxLen; i++) {
    const exp = expectedTones[i] || 0;
    const spk = spokenTones[i] || 0;
    if (exp !== spk) {
      toneErrorCount++;
      result.toneErrors.push({ position: i, expected: exp, spoken: spk });
    }
  }

  result.expectedTones = expectedTones.join(' ');
  result.spokenTones = spokenTones.join(' ');
  result.toneMatch = toneErrorCount === 0 && expectedTones.length > 0;

  switch (settings.scoringMode) {
    case 'all-or-nothing':
      result.passed = result.characterMatch && result.toneMatch;
      result.score = result.passed ? 100 : Math.max(0, 100 - (toneErrorCount * 25));
      break;
    case 'characters-only':
      result.passed = result.characterMatch;
      result.score = result.characterMatch ? 100 : 0;
      break;
    case 'tone-only':
      result.passed = result.toneMatch;
      result.score = result.toneMatch ? 100 : Math.max(0, 100 - (toneErrorCount * 25));
      break;
    case 'partial':
      result.passed = result.characterMatch && toneErrorCount <= settings.partialToneErrors;
      result.score = result.characterMatch
        ? Math.max(0, 100 - (toneErrorCount * (100 / (settings.partialToneErrors + 1))))
        : Math.max(0, 50 - (toneErrorCount * 15));
      break;
    case 'pinyin-only':
      result.passed = expectedPinyin === spokenPinyin;
      result.score = result.passed ? 100 : 0;
      break;
  }

  return result;
}

interface ToastState {
  visible: boolean;
  message: string;
}

function ColorPickerRow({ label, value, onChange, showToast }: { label: string; value: string; onChange: (v: string) => void; showToast: (msg: string) => void }) {
  const [tempValue, setTempValue] = React.useState(value);

  React.useEffect(() => {
    setTempValue(value);
  }, [value]);

  const commit = () => {
    if (tempValue && /^#[0-9a-fA-F]{6}$/.test(tempValue)) {
      onChange(tempValue);
    } else {
      showToast('Invalid color value');
      setTempValue(value);
    }
  };

  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
      <label style={{fontSize: 12, color: 'var(--text-secondary)', width: 55, flexShrink: 0}}>{label}</label>
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{width: 36, height: 28, border: '1px solid var(--border-subtle)', borderRadius: 4, cursor: 'pointer', background: 'transparent', padding: 1}}
      />
      <input
        type="text"
        value={tempValue}
        onChange={e => setTempValue(e.target.value)}
        onBlur={commit}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }}
        style={{...styles.numberInput, flex: 1, fontSize: 12, fontFamily: 'monospace', minWidth: 0}}
      />
    </div>
  );
}

function App() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<Card[]>(DEMO_DECK_CARDS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [scoringResult, setScoringResult] = useState<ScoringResult | null>(null);
  const [deckProgress, setDeckProgress] = useState<DeckProgress | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    scoringMode: 'all-or-nothing',
    presentationMode: 'hide-pinyin',
    studyMode: 'sm2',
    cardAnimation: 'flip',
    partialToneErrors: 1,
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [availableModels, setAvailableModels] = useState<any[]>([
    { size: 'tiny', name: 'Tiny', fileSize: '~75 MB', huggingfaceUrl: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-tiny.bin', url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin', downloaded: false },
    { size: 'base', name: 'Base', fileSize: '~142 MB', huggingfaceUrl: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-base.bin', url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin', downloaded: false },
    { size: 'small', name: 'Small', fileSize: '~466 MB', huggingfaceUrl: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-small.bin', url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin', downloaded: false },
    { size: 'medium', name: 'Medium', fileSize: '~1.5 GB', huggingfaceUrl: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-medium.bin', url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium.bin', downloaded: false },
  ]);
  const [downloadedModels, setDownloadedModels] = useState<any[]>([]);
  const [activeModel, setActiveModelState] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, any>>({});
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});
  const [whisperCliInfo, setWhisperCliInfo] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [showDeckSidebar, setShowDeckSidebar] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [cardsQueue, setCardsQueue] = useState<Card[]>([]);
  const [studyMode, setStudyMode] = useState<'sm2' | 'sequential'>('sm2');
  const [outputDevices, setOutputDevices] = useState<AudioDevice[]>([]);
  const [inputDevices, setInputDevices] = useState<AudioDevice[]>([]);
  const [selectedOutputDevice, setSelectedOutputDevice] = useState<string>('');
  const [selectedMicrophoneDevice, setSelectedMicrophoneDevice] = useState<string>('');
  const [testingOutput, setTestingOutput] = useState(false);
  const [testingMic, setTestingMic] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [permissionRequested, setPermissionRequested] = useState(false);
  const [whisperAvailable, setWhisperAvailable] = useState<boolean | null>(null);
  const [whisperCliAvailable, setWhisperCliAvailable] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [openMenuDeckId, setOpenMenuDeckId] = useState<string | null>(null);
  const [themeState, setThemeState] = useState<ThemeState>({
    activeThemeId: 'dark',
    allThemes: BUILTIN_THEMES,
    themePreviews: BUILTIN_THEMES.reduce((acc, t) => ({ ...acc, [t.id]: t }), {}),
    customThemeEditor: null,
    showThemeEditor: false,
    themeImportText: '',
    showImportEditor: false,
    originalTheme: null,
  });
  const [toast, setToast] = useState<ToastState>({ visible: false, message: '' });
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteCSVText, setPasteCSVText] = useState('');
  const showToast = useCallback((message: string) => {
    setToast({ visible: true, message });
    setTimeout(() => setToast({ visible: false, message: '' }), 2500);
  }, []);
  const cardRef = useRef<HTMLDivElement>(null);
  const micRef  = useRef<HTMLButtonElement>(null);
  const cardAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const micAnimRef = useRef<number | null>(null);
  const [expandedExtra, setExpandedExtra] = useState(false);
  const extraRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptNodeRef = useRef<ScriptProcessorNode | null>(null);
  const pcmSamplesRef = useRef<Float32Array>(new Float32Array(0));
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadSettings();
    loadDecks();
    loadModels();
    loadUserConfig();
    checkWhisperCliAvailability();
    loadTheme();
  }, []);

  async function loadTheme() {
    try {
      const activeId = await themeManager.getActiveThemeId();
      const allThemes = await themeManager.getAllThemes();
      const previews: Record<string, Theme> = {};
      for (const theme of allThemes) {
        const full = await themeManager.getThemeById(theme.id);
        if (full) previews[theme.id] = full;
      }
      setThemeState(prev => ({ ...prev, activeThemeId: activeId, allThemes, themePreviews: previews }));
      const theme = await themeManager.getActiveTheme();
      if (theme) {
        await themeManager.applyToDocument(theme);
      }
    } catch (e) {
      console.error('Failed to load theme:', e);
    }
  }

  async function applyThemeById(id: string) {
    const theme = await themeManager.getThemeById(id);
    if (theme) {
      await themeManager.applyToDocument(theme);
      setThemeState(prev => ({ ...prev, activeThemeId: id }));
      await themeManager.setActiveThemeId(id);
    }
  }

  async function loadUserConfig() {
    try {
      const config = await window.electronAPI.getUserConfig();
      if (config?.activeModel) {
        setActiveModelState(config.activeModel);
      }
    } catch (e) {
      console.error('Failed to load user config:', e);
    }
  }

  async function checkWhisperCliAvailability() {
    try {
      const info = await window.electronAPI.getWhisperCliInfo();
      setWhisperAvailable(info?.available ?? false);
      setWhisperCliAvailable(info?.available ?? false);
    } catch {
      setWhisperAvailable(false);
      setWhisperCliAvailable(false);
    }
  }

  useEffect(() => {
    if (showOnboarding) return;
    if (!activeDeck && decks.length === 0) {
      setActiveDeck(DEMO_DECK);
      setCards(DEMO_DECK_CARDS);
      setDeckProgress({
        deckId: 'demo',
        totalCards: 20,
        studiedCards: 0,
        masteredCards: 0,
        dueCards: 20,
        mastery: 0,
      });
    }
  }, [showOnboarding, activeDeck, decks]);

  // Listen for model download events
  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      window.electronAPI.onModelDownloadProgress((data: any) => {
        setDownloadProgress(prev => ({ ...prev, [data.modelSize]: data.progress }));
      });

      window.electronAPI.onModelDownloadComplete((data: any) => {
        loadModels();
        // Auto-set as active model
        window.electronAPI.setActiveModel(data.modelSize).then(() => {
          setActiveModelState(data.modelSize);
          loadModels();
          setSuccessMessage(`✓ ${data.modelSize} model downloaded and activated`);
          setTimeout(() => setSuccessMessage(''), 5000);
        });
      });

      window.electronAPI.onModelDeleted((data: any) => {
        loadModels();
      });
    }
    return () => {
      // Cleanup listeners would go here in production
    };
  }, []);

  // Poll audio devices when settings panel opens
  useEffect(() => {
    if (showSettings && typeof window !== 'undefined' && window.electronAPI) {
      pollDevices();
      // Refresh devices every 5 seconds while settings panel is open
      const interval = setInterval(pollDevices, 5000);
      return () => clearInterval(interval);
    }
  }, [showSettings]);

  // Listen for test output tone event from main process
  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      const playTestTone = () => {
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
          setTestResult({ success: true, message: 'Test tone played' });
          setTimeout(() => setTestResult(null), 2000);
        } catch (e: any) {
          console.error('Failed to play test tone:', e);
          setTestResult({ success: false, message: e.message || 'Failed to play test tone' });
        }
      };
      return window.electronAPI.onTestOutputTone(playTestTone);
    }
    return () => {};
  }, []);

  useEffect(() => {
    if (!activeDeck || showOnboarding) return;
    loadStudyQueue();
  }, [studyMode]);

  useEffect(() => {
    if (!cardRef.current) return;

    if (settings.cardAnimation === 'none') {
      if (cardRef.current) {
        cardRef.current.style.opacity = '1';
        cardRef.current.style.transform = '';
      }
      return;
    }

    const card = cardRef.current;

    switch (settings.cardAnimation) {
      case 'flip':
        cardAnimRef.current = animate({
          from: { scale: 0.95, opacity: 0, rotateY: 90 },
          to: { scale: 1, opacity: 1, rotateY: 0 },
          duration: 450, ease: easeInOut,
          onUpdate: v => {
            card.style.transform = `scale(${v.scale}) rotateY(${v.rotateY}deg)`;
            card.style.opacity = String(v.opacity);
          },
          onComplete: () => { card.style.transform = ''; card.style.opacity = '1'; },
        });
        break;
      case 'slide-right':
        cardAnimRef.current = animate({
          from: { x: 100, opacity: 0 },
          to: { x: 0, opacity: 1 },
          duration: 450, ease: easeInOut,
          onUpdate: v => {
            card.style.transform = `translateX(${v.x}px)`;
            card.style.opacity = String(v.opacity);
          },
          onComplete: () => { card.style.transform = ''; card.style.opacity = '1'; },
        });
        break;
      case 'slide-up':
        cardAnimRef.current = animate({
          from: { y: 100, opacity: 0 },
          to: { y: 0, opacity: 1 },
          duration: 450, ease: easeInOut,
          onUpdate: v => {
            card.style.transform = `translateY(${v.y}px)`;
            card.style.opacity = String(v.opacity);
          },
          onComplete: () => { card.style.transform = ''; card.style.opacity = '1'; },
        });
        break;
    }

    return () => { cardAnimRef.current?.stop(); };
  }, [currentIndex, showBack, settings.cardAnimation]);

  useEffect(() => {
    setExpandedExtra(false);
  }, [currentIndex]);

  useEffect(() => {
    if (!isListening || !micRef.current) {
      if (micAnimRef.current) { cancelAnimationFrame(micAnimRef.current); micAnimRef.current = null; }
      return;
    }

    const el = micRef.current;
    let startTime = 0;
    let rafId: number;

    const pulse = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = (timestamp - startTime) / 1000;
      const t = (elapsed % 1.6) / 1.6;
      const sine = Math.sin(t * Math.PI * 2);

      const scale = 1 + (sine * 0.075 + 0.075);
      const shadowAlpha = (sine + 1) / 2;

      el.style.transform = `scale(${scale})`;
      el.style.boxShadow = `0 0 ${30 * shadowAlpha}px rgba(99, 102, 241, ${0.6 * shadowAlpha})`;

      rafId = requestAnimationFrame(pulse);
    };

    rafId = requestAnimationFrame(pulse);
    micAnimRef.current = rafId;

    return () => { cancelAnimationFrame(rafId); };
  }, [isListening]);

  // Live preview: apply custom theme editor changes to the document immediately
  useEffect(() => {
    if (themeState.customThemeEditor) {
      themeManager.applyToDocument(themeState.customThemeEditor);
    }
  }, [themeState.customThemeEditor]);

  async function loadSettings() {
    try {
      const s = await window.electronAPI.getSettings();
      if (s) {
        setSettings(s);
        setStudyMode(s.studyMode);
      }
    } catch (e) { console.error('Failed to load settings:', e); }
  }

  async function loadDecks() {
    try {
      const d = await window.electronAPI.getDecks();
      setDecks(d);
    } catch (e) { console.error('Failed to load decks:', e); }
  }

  async function loadModels() {
    try {
      const avail = await window.electronAPI.getAvailableModels();
      const down = await window.electronAPI.getDownloadedModels();
      setAvailableModels(avail);
      setDownloadedModels(down);
      const active = await window.electronAPI.getActiveModel();
      setActiveModelState(active);

      // Check whisper-cli availability
      try {
        const serverInfo = await window.electronAPI.getWhisperCliInfo();
        setWhisperCliInfo(serverInfo);
        setWhisperAvailable(serverInfo?.available ?? false);
        setWhisperCliAvailable(serverInfo?.available ?? false);
      } catch (e) { /* ignore */ }
    } catch (e) { console.error('Failed to load models:', e); }
  }

  async function pollDevices() {
    try {
      const devices = await window.electronAPI.enumerateAudioDevices();
      if (!devices) return;
      setOutputDevices(devices.outputDevices || []);
      setInputDevices(devices.inputDevices || []);
      if (settings.outputDeviceId) {
        setSelectedOutputDevice(settings.outputDeviceId);
      }
      if (settings.microphoneDeviceId) {
        setSelectedMicrophoneDevice(settings.microphoneDeviceId);
      }
    } catch (e) {
      console.error('Failed to poll audio devices:', e);
    }
  }

  async function handleTestOutput() {
    if (!selectedOutputDevice) return;
    setTestingOutput(true);
    setTestResult(null);
    try {
      const result = await window.electronAPI.testOutputDeviceReal(selectedOutputDevice);
      if (result?.success !== undefined) {
        setTestResult(result);
        if (result.success) {
          setTimeout(() => setTestResult(null), 3000);
        }
      }
    } catch (e: any) {
      setTestResult({ success: false, message: e.message || 'Failed to play test sound' });
    }
    setTestingOutput(false);
  }

  async function handleTestMicrophone() {
    setTestingMic(true);
    setTestResult(null);
    try {
      const result = await window.electronAPI.testMicrophoneReal();
      if (result?.success !== undefined) {
        setTestResult(result);
        if (result.success) {
          setTimeout(() => setTestResult(null), 3000);
        }
      }
    } catch (e: any) {
      setTestResult({ success: false, message: e.message || 'Microphone access denied' });
    }
    setTestingMic(false);
  }

  async function handleSelectOutputDevice(deviceId: string) {
    setSelectedOutputDevice(deviceId);
    const ns = { ...settings, outputDeviceId: deviceId };
    setSettings(ns);
    await window.electronAPI.setOutputDevice(deviceId);
    await window.electronAPI.saveSettings(ns);
    setTestResult({ success: true, message: `Output set to ${outputDevices.find(d => d.deviceId === deviceId)?.label || deviceId}` });
    setTimeout(() => setTestResult(null), 2000);
  }

  async function handleSelectMicrophoneDevice(deviceId: string) {
    setSelectedMicrophoneDevice(deviceId);
    const ns = { ...settings, microphoneDeviceId: deviceId };
    setSettings(ns);
    await window.electronAPI.setMicrophoneDevice(deviceId);
    await window.electronAPI.saveSettings(ns);
    setTestResult({ success: true, message: `Microphone set to ${inputDevices.find(d => d.deviceId === deviceId)?.label || deviceId}` });
    setTimeout(() => setTestResult(null), 2000);
  }

  async function handleUseModel(modelSize: string) {
    try {
      await window.electronAPI.setActiveModel(modelSize);
      setActiveModelState(modelSize);
      loadModels();
      setSuccessMessage(`✓ ${modelSize} model activated`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (e) {
      console.error('Failed to set active model:', e);
    }
  }

  async function loadStudyQueue(overrideCards?: Card[]) {
    if (!activeDeck) return;
    try {
      let loadedCards: Card[];
      if (studyMode === 'sm2') {
        const dueIds = await window.electronAPI.getDueCards(activeDeck.id);
        loadedCards = (overrideCards || cards).filter(c => dueIds.includes(c.id));
        if (loadedCards.length === 0) loadedCards = overrideCards || cards;
      } else {
        loadedCards = await window.electronAPI.getSeqCards(activeDeck.id);
        if (!loadedCards.length) loadedCards = overrideCards || cards;
      }
      setCardsQueue(loadedCards);
      setCurrentIndex(0);
      setShowBack(false);
      setScoringResult(null);
    } catch (e) { console.error('Failed to load study queue:', e); }
  }

  async function handleImportDeck() {
    try {
      const file = await window.electronAPI.pickCSVFile();
      if (!file) return;
      if ('mode' in file && file.mode === 'paste') {
        setShowPasteModal(true);
        setPasteCSVText('');
        return;
      }
      const deck = await window.electronAPI.importCSVFromText((file as { name: string; content: string }).content, (file as { name: string; content: string }).name);
      await loadDecks();
      loadStudyQueue();
      setSuccessMessage(`Imported ${deck.name} (${deck.cardCount} cards)`);
    } catch (e: any) {
      setSuccessMessage(e.message || 'Import failed');
    }
  }

  async function handleSelectDeck(deck: Deck) {
    setActiveDeck(deck);
    setShowDeckSidebar(false);
    try {
      const loadedCards = await window.electronAPI.getDeckCards(deck.id);
      setCards(loadedCards);
      setCurrentIndex(0);
      setShowBack(false);
      setScoringResult(null);
      const progress = await window.electronAPI.getDeckProgress(deck.id);
      setDeckProgress(progress);
      loadStudyQueue(loadedCards);
    } catch (e) { console.error('Failed to load deck:', e); }
  }

  function handleFlipCard() {
    setShowBack(prev => !prev);
    setScoringResult(null);
  }

  async function handleSpeak() {
    if (isListening) return;
    setIsListening(true);
    setShowBack(false);
    setScoringResult(null);

    setTimeout(async () => {
      const currentCard = cardsQueue[currentIndex] || cards[currentIndex];
      if (currentCard) {
        const mockTranscription = currentCard.back;
        const result = scoreAnswer(currentCard.back, mockTranscription, settings);
        setScoringResult(result);
      }
      setIsListening(false);
    }, 1500);
  }

  function buildWavBuffer(samples: Float32Array, sampleRate: number): ArrayBuffer {
    const numSamples = samples.length;
    const dataSize = numSamples * 2; // PCM16
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // RIFF header
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(view, 8, 'WAVE');

    // fmt chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // chunk size
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // byte rate
    view.setUint16(32, 2, true); // block align
    view.setUint16(34, 16, true); // bits per sample

    // data chunk
    writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    for (let i = 0; i < numSamples; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }

    return buffer;
  }

  function writeString(view: DataView, offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, sampleRate: 48000 } });
      mediaStreamRef.current = stream;

      const audioCtx = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const scriptNode = audioCtx.createScriptProcessor(4096, 1, 1);

      audioContextRef.current.onstatechange = () => {
        if (audioContextRef.current?.state === 'closed') {
          audioContextRef.current = null;
        }
      };

      scriptNode.onaudioprocess = (e: AudioProcessingEvent) => {
        const input = e.inputBuffer.getChannelData(0);
        const current = pcmSamplesRef.current;
        const combined = new Float32Array(current.length + input.length);
        combined.set(current);
        combined.set(input, current.length);
        pcmSamplesRef.current = combined;
      };

      source.connect(scriptNode);
      scriptNode.connect(audioCtx.destination);
      scriptNodeRef.current = scriptNode;
    } catch (err: any) {
      console.error('Failed to start recording:', err);
    }
  }

  async function stopRecording(): Promise<TranscriptionResult | null> {
    const audioCtx = audioContextRef.current;
    const stream = mediaStreamRef.current;
    const scriptNode = scriptNodeRef.current;
    const samples = pcmSamplesRef.current;

    // Stop recording
    if (scriptNode) scriptNode.disconnect();
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
    }
    if (audioCtx) {
      await audioCtx.close();
    }

    audioContextRef.current = null;
    mediaStreamRef.current = null;
    scriptNodeRef.current = null;
    pcmSamplesRef.current = new Float32Array(0);

    if (samples.length < 4800) { // Less than 0.3 seconds of audio
      return null;
    }

    // Build WAV and send to whisper-cli
    const wavBuffer = buildWavBuffer(samples, 16000);
    try {
      const result = await window.electronAPI.runWhisperCli(wavBuffer);
      return result;
    } catch (err: any) {
      console.error('Transcription failed:', err);
      return null;
    }
  }

  async function handleMicDown() {
    if (isListening) return;
    setIsListening(true);
    setShowBack(false);
    setScoringResult(null);
    pcmSamplesRef.current = new Float32Array(0);
    recordingTimerRef.current = setTimeout(() => {
      handleMicUp();
    }, 30000); // 30s safety timeout
    await startRecording();
  }

  async function handleMicUp() {
    if (recordingTimerRef.current) {
      clearTimeout(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsListening(false);

    if (!whisperCliAvailable) {
      console.error('>>> [RENDERER] Using Web Speech API fallback');
      // Fallback to Web Speech API
      await handleWebSpeechRecognition();
      return;
    }

    console.error('>>> [RENDERER] Using whisper-cli.exe');
    setIsTranscribing(true);
    const result = await stopRecording();
    setIsTranscribing(false);
    if (!result) {
      console.error('>>> [RENDERER] stopRecording returned null');
      return;
    }

    const currentCard = cardsQueue[currentIndex] || cards[currentIndex];
    if (!currentCard) return;

    // Debug logging
    console.error('=== SPEECH RECOGNITION DEBUG ===');
    console.error('1. MODEL & AUDIO STATUS:');
    console.error('   - Whisper CLI available:', whisperCliAvailable);
    console.error('   - Active model:', activeModel);
    console.error('   - Audio devices polled:', inputDevices.length, 'inputs,', outputDevices.length, 'outputs');
    console.error('   - Selected mic:', selectedMicrophoneDevice || 'default');
    console.error('   - Selected output:', selectedOutputDevice || 'default');
    console.error('');
    console.error('2. RAW TRANSCRIPTION:');
    const spokenClean = stripPunctuation(result.text.trim());
    const spokenPinyin = textToPinyinStr(spokenClean);
    console.error('   - Raw text:', result.text);
    console.error('   - Stripped:', spokenClean);
    console.error('   - Pinyin:', spokenPinyin);
    console.error('   - Tones:', JSON.stringify(result.tones));
    console.error('   - Confidence:', result.confidence);
    console.error('');
    console.error('3. EXPECTED ANSWER:');
    console.error('   - Card back (raw):', currentCard.back);
    console.error('   - Card front:', currentCard.front);
    const expectedClean = stripPunctuation(currentCard.back);
    const expectedPinyin = textToPinyinStr(expectedClean);
    console.error('   - Stripped:', expectedClean);
    console.error('   - Pinyin:', expectedPinyin);
    console.error('');
    console.error('4. SCORING (pinyin comparison):');
    console.error('   - Expected pinyin:', expectedPinyin);
    console.error('   - Spoken pinyin:  ', spokenPinyin);
    console.error('   - Pinyin match:  ', expectedPinyin === spokenPinyin);
    const expTones = extractTonesFromText(expectedPinyin);
    const spkTones = extractTonesFromText(spokenPinyin);
    console.error('   - Expected tones:', expTones.join(' '));
    console.error('   - Spoken tones:  ', spkTones.join(' '));
    const scored = scoreAnswer(currentCard.back, result.text.trim(), settings);
    console.error('   - Scored result:', JSON.stringify(scored, null, 2));
    console.error('   - Passed:', scored.passed);
    console.error('   - Score:', scored.score);
    console.error('   - Character match:', scored.characterMatch);
    console.error('   - Tone match:', scored.toneMatch);
    console.error('   - Tone errors:', JSON.stringify(scored.toneErrors));
    console.error('==============================');
    console.error('');

    if (result.text && result.text.trim()) {
      setScoringResult(scored);
    } else {
      setScoringResult(null);
      setSuccessMessage('No speech detected — try speaking more clearly');
      setTimeout(() => setSuccessMessage(''), 3000);
    }
  }

  function isWhisperReady(): boolean {
    return whisperCliAvailable === true;
  }

  async function handleWebSpeechRecognition() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSuccessMessage('Speech recognition not supported in this browser');
      setTimeout(() => setSuccessMessage(''), 3000);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;

    const currentCard = cardsQueue[currentIndex] || cards[currentIndex];
    if (!currentCard) return;

    return new Promise<void>((resolve) => {
      recognition.onresult = (event: any) => {
        const alternatives = event.results[0];
        const text = alternatives[0].transcript.trim();
        const allAlts = Array.from(alternatives).map((a: any) => a.transcript.trim());
        console.log('=== WEB SPEECH FALLBACK DEBUG ===');
        console.log('Transcription:', text);
        console.log('All alternatives:', allAlts);
        console.log('Card back (expected):', currentCard.back);
        const scored = scoreAnswer(currentCard.back, text, settings);
        console.log('Scored:', JSON.stringify(scored, null, 2));
        console.log('===============================');
        if (text) {
          setScoringResult(scored);
        } else {
          setSuccessMessage('No speech detected');
          setTimeout(() => setSuccessMessage(''), 3000);
        }
        resolve();
      };
      recognition.onerror = () => {
        setSuccessMessage('Speech recognition error — try again');
        setTimeout(() => setSuccessMessage(''), 3000);
        resolve();
      };
      recognition.onend = () => resolve();
      recognition.start();
    });
  }

  function advanceToNextCard(rating?: string) {
    const card = cardsQueue[currentIndex] || cards[currentIndex];
    if (!card) return;

    if (rating && activeDeck) {
      window.electronAPI.recordRating(activeDeck.id, card.id, rating);

      if (deckProgress) {
        const newStudied = deckProgress.studiedCards + 1;
        const newMastered = rating === 'easy' || rating === 'good'
          ? deckProgress.masteredCards + 1
          : deckProgress.masteredCards;
        setDeckProgress({
          ...deckProgress,
          studiedCards: newStudied,
          masteredCards: newMastered,
          mastery: (newMastered / deckProgress.totalCards) * 100,
        });
      }
    }

    const totalCards = cardsQueue.length > 0 ? cardsQueue.length : cards.length;
    if (currentIndex < totalCards - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setCurrentIndex(0);
    }
    setShowBack(false);
    setScoringResult(null);
  }

  function handleRating(rating: string) {
    advanceToNextCard(rating);
  }

  function handleSkip() {
    setSuccessMessage('Skipped');
    setTimeout(() => setSuccessMessage(''), 1500);
    advanceToNextCard();
  }

  async function handleDeleteDeck(deckId: string) {
    console.error('>>> [RENDERER] handleDeleteDeck called for:', deckId);
    const result = await window.electronAPI.deleteDeck(deckId);
    console.error('>>> [RENDERER] deleteDeck result:', result);
    if (result?.success) {
      setOpenMenuDeckId(null);
      await loadDecks();
      if (activeDeck?.id === deckId) {
        setActiveDeck(null);
        setCards(DEMO_DECK_CARDS);
        setCardsQueue([]);
        setCurrentIndex(0);
        setShowBack(false);
        setDeckProgress(null);
      }
    }
  }

  function handleThemeClick() {
    setThemeState(prev => ({ ...prev, showThemeEditor: true }));
  }

  async function editTheme(theme: Theme) {
    if (theme.isCustom) {
      const full = await themeManager.getThemeById(theme.id);
      if (full) {
        setThemeState(prev => ({ ...prev, customThemeEditor: full, originalTheme: JSON.parse(JSON.stringify(full)) }));
      }
    } else {
      const full = await themeManager.getThemeById(theme.id);
      if (full) {
        const customTheme: Theme = {
          ...full,
          id: `custom-edit-${Date.now()}`,
          name: `My ${full.name}`,
          isCustom: true,
          colors: { ...full.colors },
          fonts: { ...full.fonts },
          sizes: { ...full.sizes },
        };
        setThemeState(prev => ({ ...prev, customThemeEditor: customTheme, originalTheme: JSON.parse(JSON.stringify(full)) }));
      }
    }
  }

  function getToneColor(tone: number): string {
    return `var(--tone-${tone})`;
  }

function getToneName(tone: number): string {
  return TONE_NAMES[tone - 1] || '';
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getCacheDir(): string {
  return 'cachedData/models';
}

function createEmptyTheme(): Theme {
  return {
    id: `custom-${Date.now()}`,
    name: 'My Theme',
    colors: { ...DEFAULT_DARK_COLORS },
    fonts: { ...DEFAULT_DARK_FONTS },
    sizes: { ...DEFAULT_DARK_SIZES },
    isDark: true,
    isCustom: true,
  };
}

function exportTheme(theme: Theme) {
  const json = JSON.stringify(theme, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${theme.name.replace(/\s+/g, '-').toLowerCase()}-theme.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

  const currentCard = cardsQueue[currentIndex] || cards[currentIndex];

  if (showOnboarding) {
    return (
      <div style={styles.onboardingContainer}>
        <div style={styles.onboardingCard}>
          <div style={styles.onboardingIcon}>📚</div>
          <h1 style={styles.onboardingTitle}>Mandarin Flash</h1>
          <p style={styles.onboardingSubtitle}>Practice Mandarin tones with speech recognition</p>
          <div style={styles.onboardingSteps}>
            <div style={styles.onboardingStep}><span style={styles.stepNumber}>1</span><span>Import a CSV deck or use the demo deck</span></div>
            <div style={styles.onboardingStep}><span style={styles.stepNumber}>2</span><span>Read the card aloud and speak your answer</span></div>
            <div style={styles.onboardingStep}><span style={styles.stepNumber}>3</span><span>Get instant tone feedback</span></div>
          </div>
          <button style={styles.onboardingButton} onClick={() => setShowOnboarding(false)}>Get Started</button>
          <button style={styles.onboardingButtonSecondary} onClick={handleImportDeck}>Import CSV Deck</button>
          <p style={styles.onboardingHint}>Or use the built-in demo deck to try it out</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.appContainer}>
      <div style={styles.header}>
        {toast.visible && (
          <div style={{...styles.toastBanner, backgroundColor: 'var(--rating-again)'}}>{toast.message}</div>
        )}
        <div style={styles.headerRight}>
          <button style={styles.iconButton} onClick={() => setShowDeckSidebar(!showDeckSidebar)} title="Decks">📖</button>
        </div>

        <div style={styles.headerLeft}>
          <button style={styles.iconButton} onClick={() => handleThemeClick()} title="Theme">🎨</button>
          <button style={styles.iconButton} onClick={() => setShowSettings(!showSettings)} title="Settings">⚙️</button>
        </div>
      </div>

      {successMessage && (
        <div style={{ position: 'absolute', top: '56px', left: 0, right: 0, zIndex: 100, pointerEvents: 'none', padding: '0 20px' }}>
          <div style={{ ...styles.successBanner, boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>{successMessage}</div>
        </div>
      )}

      {showDeckSidebar && (
        <div style={styles.sidebarOverlay} onClick={() => setShowDeckSidebar(false)}>
          <div style={styles.sidebar}>
            <div style={styles.sidebarHeader}>
              <h3 style={styles.sidebarTitle}>Your Decks</h3>
              <button style={styles.closeButton} onClick={() => setShowDeckSidebar(false)}>✕</button>
            </div>
            <div style={styles.deckList}>
              <div style={{...styles.deckItem, ...(activeDeck?.id === 'demo' ? styles.deckItemActive : {})}} onClick={() => handleSelectDeck(DEMO_DECK)}>
                <span style={styles.deckIcon}>📝</span>
                <div><div style={styles.deckName}>{DEMO_DECK.name}</div><div style={styles.deckMeta}>{DEMO_DECK.cardCount} cards</div></div>
              </div>
              {decks.map(deck => (
                <div key={deck.id} data-deck-item style={{...styles.deckItem, ...(activeDeck?.id === deck.id ? styles.deckItemActive : {}), position: 'relative'}} onClick={() => handleSelectDeck(deck)}>
                  <span style={styles.deckIcon}>📕</span>
                  <div><div style={styles.deckName}>{deck.name}</div><div style={styles.deckMeta}>{deck.cardCount} cards</div></div>
                  <button
                    style={{...styles.ellipsisButton, background: 'var(--bg-surface-hover)'}}
                    onMouseEnter={e => { (e.target as HTMLElement).style.background = 'var(--bg-surface-hover)'; }}
                    onMouseLeave={e => { (e.target as HTMLElement).style.background = 'transparent'; }}
                    onClick={e => {
                      e.stopPropagation();
                      setOpenMenuDeckId(openMenuDeckId === deck.id ? null : deck.id);
                    }}
                  >⋮</button>
                  {openMenuDeckId === deck.id && (
                    <div data-deck-menu style={styles.deckMenu}>
                      <button
                        style={styles.deleteButton}
                        onMouseEnter={e => { (e.target as HTMLElement).style.background = 'var(--bg-surface-hover)'; }}
                        onMouseLeave={e => { (e.target as HTMLElement).style.background = 'transparent'; }}
                        onClick={e => {
                          e.stopPropagation();
                          handleDeleteDeck(deck.id).catch(err => {
                            console.error('>>> Delete error:', err);
                          });
                        }}
                      >Delete</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <button style={styles.importButton} onClick={handleImportDeck}>+ Import CSV</button>
          </div>
        </div>
      )}

      {showSettings && (
        <div style={styles.settingsOverlay} onClick={() => setShowSettings(false)}>
          <div style={styles.settingsPanel} onClick={e => e.stopPropagation()}>
            <div style={styles.settingsHeader}>
              <h3 style={styles.settingsTitle}>Settings</h3>
              <button style={styles.closeButton} onClick={() => setShowSettings(false)}>✕</button>
            </div>
            {whisperAvailable === false && (
              <div style={styles.serverWarning}>
                <div style={styles.serverWarningTitle}>⚠️ Speech recognition unavailable</div>
                <div style={styles.serverWarningText}>
                  whisper-cli.exe is required for accurate Mandarin speech recognition.
                  <br /><br />
                  <strong>Download prebuilt:</strong>
                  <a href="https://github.com/ggerganov/whisper.cpp/releases" target="_blank" style={styles.link}>
                    whisper.cpp releases →
                  </a>
                  <br /><br />
                  <em>Speech recognition will fall back to browser API (less accurate for single characters).</em>
                </div>
              </div>
            )}
            {whisperAvailable === true && (
              <div style={{...styles.serverWarning, backgroundColor: 'var(--bg-success)', borderColor: 'var(--rating-good)'}}>
                <div style={{...styles.serverWarningTitle, color: 'var(--text-success)'}}>✓ Speech recognition ready</div>
                <div style={styles.serverWarningText}>
                  whisper-cli.exe is running with the <strong>{activeModel || 'base'}</strong> model.
                </div>
              </div>
            )}
            <div style={styles.settingGroup}>
              <label style={styles.settingLabel}>Scoring Mode</label>
              <select style={styles.select} value={settings.scoringMode} onChange={e => {
                const ns = {...settings, scoringMode: e.target.value as AppSettings['scoringMode']};
                setSettings(ns); window.electronAPI.saveSettings(ns);
              }}>
                <option value="all-or-nothing">All-or-nothing (strict)</option>
                <option value="characters-only">Characters only</option>
                <option value="tone-only">Tones only</option>
                <option value="partial">Partial credit</option>
                <option value="pinyin-only">Pinyin only</option>
              </select>
            </div>
            <div style={styles.settingGroup}>
              <label style={styles.settingLabel}>Card Presentation</label>
              <select style={styles.select} value={settings.presentationMode} onChange={e => {
                const ns = {...settings, presentationMode: e.target.value as AppSettings['presentationMode']};
                setSettings(ns); window.electronAPI.saveSettings(ns);
              }}>
                <option value="hide-pinyin">Hide pinyin</option>
                <option value="show-pinyin">Show pinyin</option>
                <option value="show-audio">Show audio hint</option>
                <option value="show-both">Show pinyin + audio</option>
              </select>
            </div>
            <div style={styles.settingGroup}>
              <label style={styles.settingLabel}>Study Mode</label>
              <select style={styles.select} value={studyMode} onChange={e => {
                const mode = e.target.value as 'sm2' | 'sequential';
                setStudyMode(mode);
                const ns = {...settings, studyMode: mode};
                setSettings(ns); window.electronAPI.saveSettings(ns);
                loadStudyQueue();
              }}>
                <option value="sm2">SM-2 Spaced Repetition</option>
                <option value="sequential">Sequential (deck order)</option>
              </select>
            </div>
            {settings.scoringMode === 'partial' && (
              <div style={styles.settingGroup}>
                <label style={styles.settingLabel}>Max Tone Errors (Partial Credit)</label>
                <input type="number" min={0} max={5} style={styles.numberInput} value={settings.partialToneErrors} onChange={e => {
                  const ns = {...settings, partialToneErrors: parseInt(e.target.value) || 1};
                  setSettings(ns); window.electronAPI.saveSettings(ns);
                }} />
              </div>
            )}
            <div style={styles.settingDivider} />
            <label style={styles.settingLabel}>Card Animation</label>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 4}}>
              {([
                { mode: 'flip' as const, icon: '🔄', label: 'Flip' },
                { mode: 'slide-right' as const, icon: '→', label: 'Slide Right' },
                { mode: 'slide-up' as const, icon: '↑', label: 'Slide Up' },
                { mode: 'none' as const, icon: '✕', label: 'None' },
              ]).map(({ mode, icon, label }) => (
                <button
                  key={mode}
                  style={{
                    ...styles.animationOptionButton,
                    border: settings.cardAnimation === mode ? '1px solid var(--border-accent)' : '1px solid var(--border-subtle)',
                    background: settings.cardAnimation === mode ? 'var(--bg-surface-hover)' : 'var(--bg-input)',
                    color: settings.cardAnimation === mode ? 'var(--text-accent)' : 'var(--text-secondary)',
                  }}
                  onClick={() => {
                    const ns = {...settings, cardAnimation: mode};
                    setSettings(ns);
                    window.electronAPI.saveSettings(ns);
                  }}
                >
                  <span style={{fontSize: 20}}>{icon}</span>
                  <span style={{fontSize: 12, fontWeight: 600}}>{label}</span>
                </button>
              ))}
            </div>
            <div style={styles.settingDivider} />
              <div style={styles.settingGroup}>
              <label style={styles.settingLabel}>Whisper Model</label>
              <button style={styles.modelButton} onClick={() => { setShowSettings(false); setShowModelSelector(true); loadModels(); window.electronAPI.getWhisperCliInfo().then((info: any) => setWhisperCliInfo(info)); }}>
                {activeModel ? `Active: ${activeModel}` : 'No model loaded'} → Manage Models
              </button>
            {whisperCliInfo && !whisperCliInfo.available && (
                <div style={styles.serverWarning}>
                   <div style={styles.serverWarningTitle}>⚠️ Speech recognition unavailable</div>
                   <div style={styles.serverWarningText}>
                     whisper-cli.exe is required for accurate speech recognition.
                     <br />
                     <a href="https://github.com/ggerganov/whisper.cpp/releases" target="_blank" style={styles.link}>
                       Download whisper.cpp releases →
                     </a>
                  </div>
                </div>
              )}
            </div>
            <div style={styles.settingDivider} />
            <div style={{...styles.settingGroup, marginTop: 8}}>
              <div style={styles.settingGroupHeader}>
                <label style={styles.settingLabel}>Sound Settings</label>
                <button style={styles.refreshButton} onClick={async () => {
                  if (!permissionRequested) {
                    const result = await window.electronAPI.requestAudioPermission();
                    if (result.success) {
                      setPermissionRequested(true);
                      setTestResult({ success: true, message: 'Microphone access granted — device list refreshed' });
                      setTimeout(() => setTestResult(null), 3000);
                      await pollDevices();
                    } else {
                      setTestResult({ success: false, message: result.message || 'Permission denied' });
                      setTimeout(() => setTestResult(null), 3000);
                    }
                  } else {
                    await pollDevices();
                  }
                }} title="Refresh device list">
                  ⟳ Refresh
                </button>
              </div>
              {!permissionRequested && (
                <div style={styles.permissionHint}>
                  Click "Grant Access" below to see your real audio devices
                </div>
              )}
              {!permissionRequested && (
                <button style={styles.grantButton} onClick={async () => {
                  const result = await window.electronAPI.requestAudioPermission();
                  if (result.success) {
                    setPermissionRequested(true);
                    setTestResult({ success: true, message: 'Microphone access granted' });
                    setTimeout(() => setTestResult(null), 3000);
                    await pollDevices();
                  } else {
                    setTestResult({ success: false, message: result.message || 'Permission denied' });
                    setTimeout(() => setTestResult(null), 3000);
                  }
                }}>
                  Grant Microphone Access
                </button>
              )}
              <div style={styles.audioSection}>
                <label style={styles.audioLabel}>Audio Output</label>
                <div style={styles.deviceSelector}>
                  <select
                    style={styles.select}
                    value={selectedOutputDevice}
                    onChange={e => handleSelectOutputDevice(e.target.value)}
                  >
                    <option value="">Default Output</option>
                    {outputDevices.map(device => (
                      <option key={device.deviceId} value={device.deviceId}>{device.label || `Output ${device.deviceId.slice(0, 8)}`}</option>
                    ))}
                  </select>
                  <button
                    style={{...styles.testButton, ...(testingOutput ? styles.testingButton : {})}}
                    onClick={handleTestOutput}
                    disabled={testingOutput}
                  >
                    {testingOutput ? '▶' : '♫'} Test
                  </button>
                </div>
              </div>
              <div style={styles.audioSection}>
                <label style={styles.audioLabel}>Microphone</label>
                <div style={styles.deviceSelector}>
                  <select
                    style={styles.select}
                    value={selectedMicrophoneDevice}
                    onChange={e => handleSelectMicrophoneDevice(e.target.value)}
                  >
                    <option value="">Default Microphone</option>
                    {inputDevices.map(device => (
                      <option key={device.deviceId} value={device.deviceId}>{device.label || `Microphone ${device.deviceId.slice(0, 8)}`}</option>
                    ))}
                  </select>
                  <button
                    style={{...styles.testButton, ...(testingMic ? styles.testingButton : {})}}
                    onClick={handleTestMicrophone}
                    disabled={testingMic}
                  >
                    {testingMic ? '🎤' : '🎤'} Test
                  </button>
                </div>
              </div>
              {testResult && (
                <div style={{
                  ...styles.testResultBanner,
                  backgroundColor: testResult.success ? 'var(--rating-good)' : 'var(--rating-again)',
                }}>
                  {testResult.message}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {themeState.showThemeEditor && (
        <div style={{...styles.settingsOverlay, width: 'calc(100% - 40px)', maxWidth: '440px', margin: '0 auto', height: '100%'}} onClick={() => setThemeState(prev => ({ ...prev, showThemeEditor: false }))}>
          <div style={{...styles.settingsPanel, width: '100%', height: '100%'}} onClick={e => e.stopPropagation()}>
            <div style={styles.settingsHeader}>
              <h3 style={styles.settingsTitle}>Themes</h3>
              <button style={styles.closeButton} onClick={() => setThemeState(prev => ({ ...prev, showThemeEditor: false, customThemeEditor: null, editingTheme: null }))}>✕</button>
            </div>

            {/* Live card preview */}
            <div style={{ height: '33%', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
              {!themeState.customThemeEditor ? (
                <ThemeCardPreview
                  theme={themeState.themePreviews[themeState.activeThemeId] || BUILTIN_THEMES[0]}
                  card={currentCard}
                  showBack={showBack}
                />
              ) : (
                <ThemeCardPreview
                  theme={themeState.customThemeEditor}
                  card={currentCard}
                  showBack={showBack}
                />
              )}
            </div>

            {!themeState.customThemeEditor ? (
              <>
                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Active Theme</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                    {themeState.allThemes.map(theme => {
                      const preview = themeState.themePreviews[theme.id];
                      if (!preview) return null;
                      return (
                        <div key={theme.id} style={{
                          display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                          borderRadius: 10, cursor: 'pointer',
                          background: themeState.activeThemeId === theme.id ? 'var(--bg-surface-hover)' : 'var(--bg-input)',
                          border: themeState.activeThemeId === theme.id ? '1px solid var(--border-accent)' : '1px solid transparent',
                        }} onClick={() => applyThemeById(theme.id)}>
                          <div style={{
                            width: 32, height: 32, borderRadius: 8,
                            background: `linear-gradient(135deg, ${preview.colors.bgPrimary}, ${preview.colors.bgSurface})`,
                            border: `1px solid ${preview.colors.borderSubtle}`,
                          }} />
                          <span style={{fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{theme.name}</span>
                          {themeState.activeThemeId === theme.id && (
                            <span style={{marginLeft: 'auto', fontSize: 12, color: 'var(--text-accent)'}}>✓ Active</span>
                          )}
                          <button style={{...styles.editThemeButton, fontSize: 11, padding: '4px 8px'}} onClick={e => { e.stopPropagation(); exportTheme(theme); }}>Export</button>
                          <button style={styles.editThemeButton} onClick={e => { e.stopPropagation(); editTheme(theme); }}>Edit</button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Dark / Light</label>
                  <div style={{display: 'flex', gap: 8}}>
                    <button style={{
                      ...styles.themeModeButton,
                      background: (() => {
                        const preview = themeState.themePreviews[themeState.activeThemeId];
                        const builtin = BUILTIN_THEMES.find(t => t.id === themeState.activeThemeId);
                        const isDark = preview?.isDark ?? builtin?.isDark;
                        return isDark ? 'var(--bg-surface-hover)' : 'var(--bg-input)';
                      })(),
                      color: (() => {
                        const preview = themeState.themePreviews[themeState.activeThemeId];
                        const builtin = BUILTIN_THEMES.find(t => t.id === themeState.activeThemeId);
                        const isDark = preview?.isDark ?? builtin?.isDark;
                        return isDark ? 'var(--text-muted)' : 'var(--text-primary)';
                      })(),
                    }} onClick={() => {
                      const preview = themeState.themePreviews[themeState.activeThemeId];
                      const builtin = BUILTIN_THEMES.find(t => t.id === themeState.activeThemeId);
                      const isDark = preview?.isDark ?? builtin?.isDark;
                      if (!isDark) {
                        applyThemeById('dark');
                      } else {
                        applyThemeById('light');
                      }
                    }}>
                      {(() => {
                        const preview = themeState.themePreviews[themeState.activeThemeId];
                        const builtin = BUILTIN_THEMES.find(t => t.id === themeState.activeThemeId);
                        const isDark = preview?.isDark ?? builtin?.isDark;
                        return isDark ? '☀️ Light' : '🌙 Dark';
                      })()}
                    </button>
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{display: 'flex', gap: 8, marginBottom: 16}}>
                  <button style={styles.themeActionButton} onClick={() => setThemeState(prev => ({ ...prev, customThemeEditor: createEmptyTheme() }))}>
                    + Create Theme
                  </button>
                  <button style={styles.themeActionButton} onClick={() => setThemeState(prev => ({ ...prev, showThemeEditor: false, showImportEditor: true }))}>
                    📥 Import
                  </button>
                </div>

                {themeState.allThemes.some(t => t.isCustom) && (
                  <>
                    <div style={styles.settingDivider} />
                    <label style={styles.settingLabel}>Export Custom Themes</label>
                    <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                      {themeState.allThemes.filter(t => t.isCustom).map(theme => {
                        const preview = themeState.themePreviews[theme.id];
                        return (
                          <div key={theme.id} style={{display: 'flex', gap: 8, alignItems: 'center'}}>
                            {preview && (
                              <div style={{
                                width: 24, height: 24, borderRadius: 4, flexShrink: 0,
                                background: `linear-gradient(135deg, ${preview.colors.bgPrimary}, ${preview.colors.bgSurface})`,
                                border: `1px solid ${preview.colors.borderSubtle}`,
                              }} />
                            )}
                            <span style={{fontSize: 13, color: 'var(--text-secondary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{theme.name}</span>
                            <button style={{...styles.themeActionButton, flex: 'none', padding: '6px 12px', fontSize: 12}} onClick={() => {
                              const full = themeState.themePreviews[theme.id];
                              if (full) {
                                const json = JSON.stringify(full, null, 2);
                                const blob = new Blob([json], { type: 'application/json' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `${theme.name.replace(/\s+/g, '-').toLowerCase()}-theme.json`;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                URL.revokeObjectURL(url);
                              }
                            }}>Export</button>
                            <button style={{...styles.themeActionButton, flex: 'none', padding: '6px 12px', fontSize: 12, color: 'var(--text-danger)'}} onClick={async () => {
                              await themeManager.deleteCustomTheme(theme.id);
                              await loadTheme();
                            }}>Delete</button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            ) : themeState.showImportEditor ? (
              <>
                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Paste Theme JSON</label>
                  <textarea
                    style={{...styles.numberInput, minHeight: 200, fontFamily: 'monospace', fontSize: 12, resize: 'vertical'}}
                    value={themeState.themeImportText}
                    onChange={e => setThemeState(prev => ({ ...prev, themeImportText: e.target.value }))}
                    placeholder='{"id":"my-theme","name":"My Theme","colors":{...},"fonts":{...},"isDark":true,"isCustom":false}'
                  />
                </div>
                <div style={{display: 'flex', gap: 8}}>
                  <button style={styles.themeActionButton} onClick={async () => {
                    const result = await themeManager.importTheme(themeState.themeImportText);
                    if (result.success) {
                      await loadTheme();
                      setThemeState(prev => ({ ...prev, showThemeEditor: false, showImportEditor: false, themeImportText: '' }));
                    } else {
                      alert('Import failed: ' + result.error);
                    }
                  }}>Import</button>
                  <button style={styles.themeActionButton} onClick={() => setThemeState(prev => ({ ...prev, showImportEditor: false, themeImportText: '' }))}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Theme Name</label>
                  <input
                    style={styles.numberInput}
                    value={themeState.customThemeEditor.name}
                    onChange={e => setThemeState(prev => ({
                      ...prev,
                      customThemeEditor: { ...prev.customThemeEditor!, name: e.target.value },
                    }))}
                  />
                </div>

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Background</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                    <ColorPickerRow label="Primary" value={themeState.customThemeEditor.colors.bgPrimary} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, bgPrimary: v } },
                    }))} />
                    <ColorPickerRow label="Surface" value={themeState.customThemeEditor.colors.bgSurface} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, bgSurface: v } },
                    }))} />
                    <ColorPickerRow label="Card" value={themeState.customThemeEditor.colors.bgCard} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, bgCard: v } },
                    }))} />
                    <ColorPickerRow label="Input" value={themeState.customThemeEditor.colors.bgInput} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, bgInput: v } },
                    }))} />
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Text</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                    <ColorPickerRow label="Primary" value={themeState.customThemeEditor.colors.textPrimary} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, textPrimary: v } },
                    }))} />
                    <ColorPickerRow label="Secondary" value={themeState.customThemeEditor.colors.textSecondary} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, textSecondary: v } },
                    }))} />
                    <ColorPickerRow label="Muted" value={themeState.customThemeEditor.colors.textMuted} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, textMuted: v } },
                    }))} />
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Accent</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                    <ColorPickerRow label="Primary" value={themeState.customThemeEditor.colors.accentPrimary} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, accentPrimary: v } },
                    }))} />
                    <ColorPickerRow label="Hover" value={themeState.customThemeEditor.colors.accentPrimaryHover} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, accentPrimaryHover: v } },
                    }))} />
                    <ColorPickerRow label="Border" value={themeState.customThemeEditor.colors.borderAccent} showToast={showToast} onChange={v => setThemeState(prev => ({
                      ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, borderAccent: v } },
                    }))} />
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Tone Colors</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                    <ColorPickerRow label="1st Tone" value={themeState.customThemeEditor.colors.toneColors[0]} showToast={showToast} onChange={v => {
                      const newTones = [...themeState.customThemeEditor!.colors.toneColors];
                      newTones[0] = v;
                      setThemeState(prev => ({
                        ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, toneColors: newTones } },
                      }));
                    }} />
                    <ColorPickerRow label="2nd Tone" value={themeState.customThemeEditor.colors.toneColors[1]} showToast={showToast} onChange={v => {
                      const newTones = [...themeState.customThemeEditor!.colors.toneColors];
                      newTones[1] = v;
                      setThemeState(prev => ({
                        ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, toneColors: newTones } },
                      }));
                    }} />
                    <ColorPickerRow label="3rd Tone" value={themeState.customThemeEditor.colors.toneColors[2]} showToast={showToast} onChange={v => {
                      const newTones = [...themeState.customThemeEditor!.colors.toneColors];
                      newTones[2] = v;
                      setThemeState(prev => ({
                        ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, toneColors: newTones } },
                      }));
                    }} />
                    <ColorPickerRow label="4th Tone" value={themeState.customThemeEditor.colors.toneColors[3]} showToast={showToast} onChange={v => {
                      const newTones = [...themeState.customThemeEditor!.colors.toneColors];
                      newTones[3] = v;
                      setThemeState(prev => ({
                        ...prev, customThemeEditor: { ...prev.customThemeEditor!, colors: { ...prev.customThemeEditor!.colors, toneColors: newTones } },
                      }));
                    }} />
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Fonts</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>English</label>
                      <select style={styles.select} value={themeState.customThemeEditor.fonts.english} onChange={e => setThemeState(prev => ({
                        ...prev, customThemeEditor: { ...prev.customThemeEditor!, fonts: { ...prev.customThemeEditor!.fonts, english: e.target.value } },
                      }))}>
                        {SYSTEM_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Pinyin</label>
                      <select style={styles.select} value={themeState.customThemeEditor.fonts.pinyin} onChange={e => setThemeState(prev => ({
                        ...prev, customThemeEditor: { ...prev.customThemeEditor!, fonts: { ...prev.customThemeEditor!.fonts, pinyin: e.target.value } },
                      }))}>
                        {SYSTEM_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Mandarin (Hanzi)</label>
                      <select style={styles.select} value={themeState.customThemeEditor.fonts.mandarin} onChange={e => setThemeState(prev => ({
                        ...prev, customThemeEditor: { ...prev.customThemeEditor!, fonts: { ...prev.customThemeEditor!.fonts, mandarin: e.target.value } },
                      }))}>
                        {SYSTEM_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Card Front</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Hanzi ({themeState.customThemeEditor.sizes.cardFrontHanzi}px)</label>
                      <input type="range" min={8} max={200} step={1} value={themeState.customThemeEditor.sizes.cardFrontHanzi} onChange={e => {
                        setThemeState(prev => ({ ...prev, customThemeEditor: { ...prev.customThemeEditor!, sizes: { ...prev.customThemeEditor!.sizes, cardFrontHanzi: parseInt(e.target.value) } } }));
                      }} style={styles.sizeSlider} />
                    </div>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Pinyin ({themeState.customThemeEditor.sizes.cardFrontPinyin}px)</label>
                      <input type="range" min={8} max={200} step={1} value={themeState.customThemeEditor.sizes.cardFrontPinyin} onChange={e => {
                        setThemeState(prev => ({ ...prev, customThemeEditor: { ...prev.customThemeEditor!, sizes: { ...prev.customThemeEditor!.sizes, cardFrontPinyin: parseInt(e.target.value) } } }));
                      }} style={styles.sizeSlider} />
                    </div>
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{marginBottom: 16}}>
                  <label style={styles.settingLabel}>Card Back</label>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Hanzi ({themeState.customThemeEditor.sizes.cardBackHanzi}px)</label>
                      <input type="range" min={8} max={200} step={1} value={themeState.customThemeEditor.sizes.cardBackHanzi} onChange={e => {
                        setThemeState(prev => ({ ...prev, customThemeEditor: { ...prev.customThemeEditor!, sizes: { ...prev.customThemeEditor!.sizes, cardBackHanzi: parseInt(e.target.value) } } }));
                      }} style={styles.sizeSlider} />
                    </div>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Pinyin ({themeState.customThemeEditor.sizes.cardBackPinyin}px)</label>
                      <input type="range" min={8} max={200} step={1} value={themeState.customThemeEditor.sizes.cardBackPinyin} onChange={e => {
                        setThemeState(prev => ({ ...prev, customThemeEditor: { ...prev.customThemeEditor!, sizes: { ...prev.customThemeEditor!.sizes, cardBackPinyin: parseInt(e.target.value) } } }));
                      }} style={styles.sizeSlider} />
                    </div>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Extra Text ({themeState.customThemeEditor.sizes.cardBackExtra}px)</label>
                      <input type="range" min={8} max={200} step={1} value={themeState.customThemeEditor.sizes.cardBackExtra} onChange={e => {
                        setThemeState(prev => ({ ...prev, customThemeEditor: { ...prev.customThemeEditor!, sizes: { ...prev.customThemeEditor!.sizes, cardBackExtra: parseInt(e.target.value) } } }));
                      }} style={styles.sizeSlider} />
                    </div>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Tone Label ({themeState.customThemeEditor.sizes.toneLabel}px)</label>
                      <input type="range" min={8} max={200} step={1} value={themeState.customThemeEditor.sizes.toneLabel} onChange={e => {
                        setThemeState(prev => ({ ...prev, customThemeEditor: { ...prev.customThemeEditor!, sizes: { ...prev.customThemeEditor!.sizes, toneLabel: parseInt(e.target.value) } } }));
                      }} style={styles.sizeSlider} />
                    </div>
                    <div>
                      <label style={{fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 4}}>Result Score ({themeState.customThemeEditor.sizes.resultScore}px)</label>
                      <input type="range" min={8} max={200} step={1} value={themeState.customThemeEditor.sizes.resultScore} onChange={e => {
                        setThemeState(prev => ({ ...prev, customThemeEditor: { ...prev.customThemeEditor!, sizes: { ...prev.customThemeEditor!.sizes, resultScore: parseInt(e.target.value) } } }));
                      }} style={styles.sizeSlider} />
                    </div>
                  </div>
                </div>

                <div style={styles.settingDivider} />

                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12}}>
                  <div style={{width: 8, height: 8, borderRadius: '50%', background: 'var(--text-warning)'}} />
                  <span style={{fontSize: 12, color: 'var(--text-warning)', fontWeight: 600}}>Unsaved changes</span>
                </div>

                <div style={{display: 'flex', gap: 8}}>
                  <button style={{...styles.themeActionButton, flex: 1}} onClick={async () => {
                    if (!themeState.customThemeEditor) return;
                    await themeManager.saveCustomTheme(themeState.customThemeEditor);
                    await loadTheme();
                    setThemeState(prev => ({ ...prev, activeThemeId: themeState.customThemeEditor!.id, showThemeEditor: false, customThemeEditor: null }));
                  }}>Save & Apply</button>
                  <button style={styles.themeActionButton} onClick={() => setThemeState(prev => ({ ...prev, customThemeEditor: prev.originalTheme, showThemeEditor: false, originalTheme: null }))}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showPasteModal && (
        <div style={styles.settingsOverlay} onClick={() => setShowPasteModal(false)}>
          <div style={{...styles.settingsPanel, width: '100%', maxWidth: '440px', margin: '0 auto'}} onClick={e => e.stopPropagation()}>
            <div style={styles.settingsHeader}>
              <h3 style={styles.settingsTitle}>Import CSV</h3>
              <button style={styles.closeButton} onClick={() => setShowPasteModal(false)}>✕</button>
            </div>
            <div style={{marginBottom: 16}}>
              <label style={styles.settingLabel}>Paste CSV Content</label>
              <textarea
                style={{...styles.numberInput, minHeight: 240, fontFamily: 'monospace', fontSize: 12, resize: 'vertical'}}
                value={pasteCSVText}
                onChange={e => setPasteCSVText(e.target.value)}
                placeholder={`front,back
妈,mā
麻,má
马,mǎ
骂,mà`}
              />
              <p style={{fontSize: 11, color: 'var(--text-muted)', marginTop: 8}}>
                First row must be headers. Required columns: <strong>front</strong> (Hanzi characters) and <strong>back</strong> (pinyin).
              </p>
            </div>
            <div style={{display: 'flex', gap: 8}}>
              <button
                style={styles.themeActionButton}
                onClick={async () => {
                  if (!pasteCSVText.trim()) {
                    setSuccessMessage('CSV content cannot be empty');
                    return;
                  }
                  try {
                    const deck = await window.electronAPI.importCSVFromText(pasteCSVText, 'pasted-csv.csv');
                    await loadDecks();
                    loadStudyQueue();
                    setShowPasteModal(false);
                    setSuccessMessage(`Imported ${deck.name} (${deck.cardCount} cards)`);
                  } catch (e: any) {
                    setSuccessMessage(e.message || 'Import failed');
                  }
                }}
              >
                Import
              </button>
              <button
                style={styles.themeActionButton}
                onClick={() => setShowPasteModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showModelSelector && (
        <div style={styles.settingsOverlay} onClick={() => setShowModelSelector(false)}>
          <div style={styles.settingsPanel} onClick={e => e.stopPropagation()}>
            <div style={styles.settingsHeader}>
              <h3 style={styles.settingsTitle}>Speech Recognition Model</h3>
              <button style={styles.closeButton} onClick={() => setShowModelSelector(false)}>✕</button>
            </div>
            <p style={styles.modelDescription}>
              Models are downloaded from HuggingFace (ggerganov/whisper.cpp).
              Larger models are more accurate but slower.
               Downloaded models are stored in: <code style={styles.code}>cachedData/models</code>
            </p>

            {/* CLI status */}
            {whisperCliInfo && !whisperCliInfo.available && (
              <div style={styles.serverWarning}>
                <div style={styles.serverWarningTitle}>⚠️ whisper-cli.exe not found</div>
                <div style={styles.serverWarningText}>
                  whisper-cli.exe is required for accurate Mandarin speech recognition.
                  <br /><br />
                  <strong>Download prebuilt:</strong>
                  <a href="https://github.com/ggerganov/whisper.cpp/releases" target="_blank" style={styles.link}>
                    whisper.cpp releases →
                  </a>
                </div>
              </div>
            )}

            {availableModels.map(model => {
              const progress = downloadProgress[model.size];
              const error = downloadErrors[model.size];
              const isDownloading = !!progress;
              const isDone = model.downloaded;

              return (
                <div key={model.size} style={styles.modelItem}>
                  <div style={{ flex: 1 }}>
                    <div style={styles.modelName}>
                      {model.name}
                      {isDone && <span style={styles.downloadedBadge}>✓</span>}
                      {activeModel === model.size && <span style={styles.activeBadge}>Active</span>}
                      {isDownloading && <span style={styles.downloadingBadge}>⏳</span>}
                    </div>
                    <div style={styles.modelMeta}>{model.fileSize}</div>

                    {/* Progress bar */}
                    {progress && (
                      <div style={styles.modelProgressContainer}>
                        <div style={styles.modelProgressBar}>
                          <div style={{
                            ...styles.modelProgressFill,
                            width: `${Math.min(progress.percentage, 100)}%`,
                            background: 'linear-gradient(90deg, #4f46e5, #6366f1)',
                          }} />
                        </div>
                        <div style={styles.modelProgressText}>
                          {Math.round(progress.percentage)}% — {formatBytes(progress.downloadedBytes)} / {formatBytes(progress.totalBytes)} — {progress.speedMBs.toFixed(1)} MB/s — ETA: {progress.eta}
                        </div>
                      </div>
                    )}

                    {/* Error */}
                    {error && (
                      <div style={styles.errorText}>❌ {error}</div>
                    )}

                    {/* Download links */}
                    {!isDone && !isDownloading && (
                      <div style={styles.downloadLinks}>
                        <span style={styles.downloadLabel}>Download from:</span>
                        <a
                          href={model.huggingfaceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={styles.link}
                          onClick={e => e.stopPropagation()}
                        >
                          HuggingFace
                        </a>
                        <span style={{ color: '#555' }}>|</span>
                        <a
                          href={model.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={styles.link}
                          onClick={e => e.stopPropagation()}
                        >
                          Direct URL
                        </a>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginLeft: 12 }}>
                    {activeModel !== model.size && !isDone && (
                      <button
                        style={styles.downloadButton}
                        disabled={isDownloading}
                        onClick={async () => {
                          setDownloadErrors(prev => ({ ...prev, [model.size]: '' }));
                          try {
                            const result = await window.electronAPI.downloadModel(model.size);
                            if (result.success) {
                              await loadModels();
                              setSuccessMessage(`✓ ${model.name} model downloaded and activated`);
                              setTimeout(() => setSuccessMessage(''), 5000);
                            } else {
                              setDownloadErrors(prev => ({ ...prev, [model.size]: result.error || 'Download failed' }));
                            }
                          } catch (err) {
                            setDownloadErrors(prev => ({ ...prev, [model.size]: String(err) }));
                          }
                        }}
                      >
                        {isDownloading ? 'Downloading...' : 'Download'}
                      </button>
                    )}
                    {activeModel !== model.size && isDone && (
                      <button
                        style={styles.modelActionButton}
                        onClick={() => handleUseModel(model.size)}
                      >
                        Use
                      </button>
                    )}
                    {activeModel === model.size && isDone && (
                      <button
                        style={styles.modelActionButton}
                        onClick={() => window.electronAPI.deleteModel(model.size).then(() => loadModels())}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={styles.mainContent}>
        {whisperCliAvailable === false && whisperAvailable === false && !showSettings && (
          <div style={{...styles.fallbackBanner, marginBottom: 16}}>
            ⚠️ whisper-cli.exe not found. Speech recognition unavailable. <a onClick={() => setShowSettings(true)} style={{...styles.link, marginLeft: 4}}>Check settings →</a>
          </div>
        )}
        {whisperCliAvailable === true && whisperAvailable === false && !showSettings && (
          <div style={{...styles.fallbackBanner, marginBottom: 16, background: 'var(--bg-success)', color: 'var(--text-success)', border: '1px solid var(--rating-good)'}}>
            ✓ whisper-cli.exe found — speech recognition ready
          </div>
        )}
        {deckProgress && (
          <div style={styles.progressContainer}>
            <div style={styles.progressInfo}><span>{deckProgress.studiedCards}/{deckProgress.totalCards} studied</span><span>{Math.round(deckProgress.mastery)}% mastery</span></div>
            <div style={styles.progressBar}><div style={{...styles.progressFill, width: `${deckProgress.mastery}%`}} /></div>
          </div>
        )}

        <div style={styles.cardContainer}>
          <div style={{position: 'relative', width: '100%', overflow: 'hidden', perspective: 1000}}>
            <div ref={cardRef} style={styles.card}>
            <div style={{
              ...styles.cardFront,
              position: 'absolute',
              opacity: showBack ? 0 : 1,
              pointerEvents: showBack ? 'none' : 'auto',
              transition: 'opacity 0.3s ease',
            }}>
              <div style={styles.cardFrontContent}>
                <div style={styles.hanziDisplay}>{currentCard?.front || 'No card'}</div>
                {settings.presentationMode === 'show-pinyin' && currentCard?.back && <div style={styles.pinyinDisplay}>{currentCard.back}</div>}
                {settings.presentationMode === 'show-both' && currentCard?.back && <div style={styles.pinyinDisplay}>{currentCard.back}</div>}
                <div style={styles.cardHint}>Speak the meaning or read aloud</div>
              </div>
            </div>
            <div style={{
              ...styles.cardBack,
              position: 'absolute',
              opacity: showBack ? 1 : 0,
              pointerEvents: showBack ? 'auto' : 'none',
              transform: 'rotateY(0deg)',
              transition: 'opacity 0.3s ease',
            }}>
              <div style={styles.cardBackContent}>
                <div style={{...styles.hanziDisplay, fontSize: 'var(--size-card-back-hanzi)', fontWeight: 500}}>{currentCard?.front || ''}</div>
                <div style={{...styles.pinyinDisplay, fontSize: 'var(--size-card-back-pinyin)', fontWeight: 700}}>{currentCard?.back || ''}</div>
                {currentCard && PINYIN_DATA[currentCard.front] && (
                  <div style={styles.toneVisualization}>
                    {PINYIN_DATA[currentCard.front].tones.map((tone, i) => (
                      <div key={i} style={styles.toneBar}>
                        <div style={{...styles.toneBarFill, backgroundColor: getToneColor(tone)}} />
                        <div style={styles.toneLabel}>{getToneName(tone)}</div>
                      </div>
                    ))}
                  </div>
                )}
                {currentCard?.backExtra && (
                  <>
                    <hr style={styles.backExtraDivider} />
                    <div style={styles.backExtra}>
                      {expandedExtra || currentCard.backExtra.length <= 60 ? currentCard.backExtra : currentCard.backExtra.slice(0, 60) + '…'}
                    </div>
                    {!expandedExtra && currentCard.backExtra.length > 60 && (
                      <button style={styles.showMoreLink} onClick={() => {
                        setExpandedExtra(true);
                        setTimeout(() => {
                          if (extraRef.current) {
                            const targetHeight = extraRef.current.scrollHeight;
                            animate({
                              from: 0, to: targetHeight,
                              duration: 300, ease: easeOut,
                              onUpdate: v => {
                                extraRef.current!.style.height = `${v}px`;
                                extraRef.current!.style.opacity = `${v / targetHeight}`;
                              },
                            });
                          }
                        }, 0);
                      }}>Show more</button>
                    )}
                    {expandedExtra && currentCard.backExtra.length > 60 && (
                      <div ref={extraRef} style={{ overflow: 'hidden' }}>
                        <div style={styles.backExtraExpanded}>{currentCard.backExtra}</div>
                        <button style={styles.showMoreLink} onClick={() => {
                          const currentHeight = extraRef.current?.scrollHeight || 0;
                          if (extraRef.current) {
                            animate({
                              from: currentHeight, to: 0,
                              duration: 250, ease: easeIn,
                              onUpdate: v => {
                                extraRef.current!.style.height = `${v}px`;
                                extraRef.current!.style.opacity = `${v / currentHeight}`;
                              },
                              onComplete: () => setExpandedExtra(false),
                            });
                          }
                        }}>Show less</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            </div>
          </div>

          {(scoringResult || showBack) && (
            <div style={styles.resultContainer}>
              {scoringResult && (
                <>
                  <div style={{...styles.resultBadge, backgroundColor: scoringResult.passed ? 'var(--rating-good)' : 'var(--rating-again)'}}>
                    {scoringResult.passed ? '✓ Correct!' : '✕ Incorrect'}
                  </div>
                  <div style={styles.resultScore}>{Math.round(scoringResult.score)}%</div>
                  {scoringResult.toneErrors.length > 0 && (
                    <div style={styles.toneBreakdown}>
                      <div style={styles.toneBreakdownTitle}>Tone Errors</div>
                      {scoringResult.toneErrors.map((error, i) => (
                        <div key={i} style={styles.toneErrorRow}>
                          <span style={styles.tonePosition}>Position {error.position + 1}:</span>
                          <span style={{color: getToneColor(error.expected)}}>Expected: {getToneName(error.expected)}</span>
                          <span style={{color: getToneColor(error.spoken)}}>Spoken: {getToneName(error.spoken)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              <div style={styles.ratingContainer}>
                <button style={{...styles.ratingButton, backgroundColor: 'var(--rating-again)'}} onClick={() => handleRating('again')}><span style={styles.ratingLabel}>Again</span><span style={styles.ratingTime}>1 min</span></button>
                <button style={{...styles.ratingButton, backgroundColor: 'var(--rating-hard)'}} onClick={() => handleRating('hard')}><span style={styles.ratingLabel}>Hard</span><span style={styles.ratingTime}>3 min</span></button>
                <button style={{...styles.ratingButton, backgroundColor: 'var(--rating-good)'}} onClick={() => handleRating('good')}><span style={styles.ratingLabel}>Good</span><span style={styles.ratingTime}>10 min</span></button>
                <button style={{...styles.ratingButton, backgroundColor: 'var(--rating-easy)'}} onClick={() => handleRating('easy')}><span style={styles.ratingLabel}>Easy</span><span style={styles.ratingTime}>1 day</span></button>
              </div>
            </div>
          )}
        </div>

        {!showBack && !scoringResult && (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button style={styles.flipButton} onClick={handleFlipCard}>Show Answer</button>
            <button style={styles.skipButton} onClick={handleSkip}>Skip</button>
          </div>
        )}

        {scoringResult && (
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button style={styles.skipButtonSmall} onClick={handleSkip}>Skip →</button>
          </div>
        )}

        <div style={styles.micContainer}>
          <button ref={micRef} style={{...styles.micButton, backgroundColor: isTranscribing ? 'var(--mic-bg-active)' : (isListening ? 'var(--mic-bg-active)' : 'var(--mic-bg)'), opacity: isTranscribing || isListening ? 1 : 0.9, cursor: isTranscribing ? 'wait' : 'pointer'}} onMouseDown={!isTranscribing ? handleMicDown : undefined} onMouseUp={!isTranscribing ? handleMicUp : undefined} onMouseLeave={() => { if (!isTranscribing && isListening) handleMicUp(); }} onTouchStart={!isTranscribing ? handleMicDown : undefined} onTouchEnd={!isTranscribing ? handleMicUp : undefined}>
            <span style={styles.micIcon}>{isTranscribing ? '⏳' : (isListening ? '⏺' : '🎤')}</span>
            <span style={styles.micLabel}>{isTranscribing ? 'Transcribing...' : (isListening ? 'Listening...' : 'Hold to Record')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function ThemeCardPreview({ theme, card, showBack, onHover }: { 
  theme: Theme; 
  card: Card | null; 
  showBack: boolean;
  onHover?: (hovered: boolean) => void;
}) {
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);

  const wrapperStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    background: theme.colors.bgPrimary,
    borderRadius: 14,
    overflow: 'hidden' as const,
    position: 'relative' as const,
    cursor: 'pointer',
    transition: 'box-shadow 0.2s ease',
    boxShadow: hovered ? `0 0 0 2px ${theme.colors.borderAccent}` : 'none',
    '--bg-primary': theme.colors.bgPrimary,
    '--bg-surface': theme.colors.bgSurface,
    '--bg-card': theme.colors.bgCard,
    '--bg-card-shadow': theme.colors.bgCardShadow,
    '--bg-surface-hover': theme.colors.bgSurfaceHover,
    '--border-subtle': theme.colors.borderSubtle,
    '--border-accent': theme.colors.borderAccent,
    '--text-primary': theme.colors.textPrimary,
    '--text-secondary': theme.colors.textSecondary,
    '--text-muted': theme.colors.textMuted,
    '--text-accent': theme.colors.textAccent,
    '--text-success': theme.colors.textSuccess,
    '--text-danger': theme.colors.textDanger,
    '--accent-primary': theme.colors.accentPrimary,
    '--accent-primary-hover': theme.colors.accentPrimaryHover,
    '--tone-1': theme.colors.toneColors[0],
    '--tone-2': theme.colors.toneColors[1],
    '--tone-3': theme.colors.toneColors[2],
    '--tone-4': theme.colors.toneColors[3],
    '--box-shadow-card': theme.colors.boxShadowCard,
    '--font-english': theme.fonts.english,
    '--font-mandarin': theme.fonts.mandarin,
    '--font-pinyin': theme.fonts.pinyin,
    '--size-card-front-hanzi': `${theme.sizes.cardFrontHanzi}px`,
    '--size-card-front-pinyin': `${theme.sizes.cardFrontPinyin}px`,
    '--size-card-back-hanzi': `${theme.sizes.cardBackHanzi}px`,
    '--size-card-back-pinyin': `${theme.sizes.cardBackPinyin}px`,
    '--size-card-back-extra': `${theme.sizes.cardBackExtra}px`,
    '--size-tone-label': `${theme.sizes.toneLabel}px`,
    '--size-result-score': `${theme.sizes.resultScore}px`,
    '--box-shadow': theme.colors.boxShadow,
    '--box-shadow-menu': theme.colors.boxShadowMenu,
    '--rating-good': theme.colors.ratingGood,
    '--rating-again': theme.colors.ratingAgain,
    '--rating-hard': theme.colors.ratingHard,
    '--rating-easy': theme.colors.ratingEasy,
  } as React.CSSProperties;

  const currentCard = card || DEMO_DECK_CARDS[0];
  const isShowBack = isFlipped || showBack;

  return (
    <div
      style={wrapperStyle}
      onMouseEnter={() => { setHovered(true); onHover?.(true); }}
      onMouseLeave={() => { setHovered(false); onHover?.(false); }}
      onClick={() => setIsFlipped(!isFlipped)}
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsFlipped(!isFlipped); } }}
    >
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '85%',
        height: '80%',
        background: 'var(--bg-card)',
        borderRadius: 14,
        boxShadow: 'var(--box-shadow-card)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        border: '1px solid var(--border-subtle)',
      }}>
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isShowBack ? 0 : 1,
          pointerEvents: isShowBack ? 'none' : 'auto',
          transition: 'opacity 0.25s ease',
          padding: '12% 10%',
        }}>
          <div style={{
            fontSize: 'var(--size-card-front-hanzi)',
            fontWeight: 700,
            color: 'var(--text-primary)',
            lineHeight: 1.2,
            fontFamily: 'var(--font-mandarin)',
            marginBottom: 'clamp(6px, 1.5%, 12px)',
          }}>
            {currentCard?.front || '妈'}
          </div>
          <div style={{
            fontSize: 'var(--size-card-front-pinyin)',
            color: 'var(--text-accent)',
            fontWeight: 500,
            fontFamily: 'var(--font-pinyin)',
          }}>
            {currentCard?.back || 'mā'}
          </div>
          <div style={{
            fontSize: 10,
            color: 'var(--text-muted)',
            marginTop: 'clamp(4px, 1.5%, 10px)',
          }}>
            tap to flip
          </div>
        </div>
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isShowBack ? 1 : 0,
          pointerEvents: isShowBack ? 'auto' : 'none',
          transition: 'opacity 0.25s ease',
          padding: '12% 10%',
        }}>
          <div style={{
            fontSize: 'var(--size-card-back-hanzi)',
            fontWeight: 500,
            color: 'var(--text-primary)',
            lineHeight: 1.2,
            fontFamily: 'var(--font-mandarin)',
            marginBottom: 6,
          }}>
            {currentCard?.front || '妈'}
          </div>
          <div style={{
            fontSize: 'var(--size-card-back-pinyin)',
            color: 'var(--text-accent)',
            fontWeight: 700,
            fontFamily: 'var(--font-pinyin)',
          }}>
            {currentCard?.back || 'mā'}
          </div>
          <div style={{
            display: 'flex',
            gap: 4,
            justifyContent: 'center',
            marginTop: 8,
          }}>
            {(PINYIN_DATA[currentCard?.front || '妈']?.tones || [1]).map((tone, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <div style={{
                  width: 4,
                  height: 18,
                  borderRadius: 3,
                  backgroundColor: `var(--tone-${tone})`,
                }} />
                <div style={{
                  fontSize: 'var(--size-tone-label)',
                  color: `var(--tone-${tone})`,
                  fontWeight: 600,
                }}>
                  {tone}
                </div>
              </div>
            ))}
          </div>
          {currentCard?.backExtra && (
            <div style={{
              fontSize: 'var(--size-card-back-extra)',
              color: 'var(--text-secondary)',
              fontStyle: 'italic',
              marginTop: 8,
              textAlign: 'center',
              maxWidth: '90%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {currentCard.backExtra}
            </div>
          )}
          <div style={{
            fontSize: 10,
            color: 'var(--text-muted)',
            marginTop: 'clamp(4px, 1.5%, 10px)',
          }}>
            tap to flip
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  onboardingContainer: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'linear-gradient(135deg, var(--bg-gradient-start) 0%, var(--bg-gradient-end) 100%)' },
  onboardingCard: { textAlign: 'center' as const, maxWidth: 480, padding: 48, background: 'var(--bg-card)', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.5)' },
  onboardingIcon: { fontSize: 64, marginBottom: 16 },
  onboardingTitle: { fontSize: 32, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 },
  onboardingSubtitle: { fontSize: 16, color: 'var(--text-secondary)', marginBottom: 32 },
  onboardingSteps: { textAlign: 'left' as const, marginBottom: 32 },
  onboardingStep: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', fontSize: 15, color: 'var(--text-secondary)' },
  stepNumber: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-primary)', color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, flexShrink: 0 },
  onboardingButton: { display: 'block', width: '100%', padding: '14px 24px', fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', background: 'var(--accent-primary)', border: 'none', borderRadius: 10, cursor: 'pointer', marginBottom: 12 },
  onboardingButtonSecondary: { display: 'block', width: '100%', padding: '14px 24px', fontSize: 16, fontWeight: 600, color: 'var(--accent-primary)', background: 'transparent', border: '2px solid var(--accent-primary)', borderRadius: 10, cursor: 'pointer', marginBottom: 12 },
  onboardingHint: { fontSize: 13, color: 'var(--text-muted)' },
  appContainer: { display: 'flex', flexDirection: 'column' as const, height: '100vh', background: 'var(--bg-primary)', position: 'relative' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 },
  successBanner: { padding: '8px 20px', background: 'var(--rating-good)', color: '#fff', textAlign: 'center' as const, fontSize: 13, fontWeight: 600 },
  toastBanner: { padding: '8px 20px', background: 'var(--rating-again)', color: '#fff', textAlign: 'center' as const, fontSize: 13, fontWeight: 600 },
  appName: { fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' },
  iconButton: { width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 20, color: 'var(--text-secondary)' },
  sidebarOverlay: { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, background: 'var(--bg-overlay)', zIndex: 100, justifyContent: 'flex-start' },
  sidebar: { width: 280, background: 'var(--bg-surface)', height: '100%', display: 'flex', flexDirection: 'column' as const },
  sidebarHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', marginBottom: 16, borderBottom: '1px solid #3a3a5a' },
  sidebarTitle: { fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' },
  closeButton: { background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 16, padding: '4px 8px' },
  deckItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, cursor: 'pointer', marginBottom: 4, background: 'transparent', border: '1px solid transparent' },
  deckItemActive: { background: 'var(--bg-surface-hover)', border: '1px solid var(--accent-primary)' },
  deckName: { fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' },
  deckMeta: { fontSize: 12, color: 'var(--text-secondary)' },
  ellipsisButton: { position: 'absolute' as const, right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18, padding: '4px 8px', borderRadius: 4, lineHeight: 1 },
  deckMenu: { position: 'absolute' as const, right: 8, top: 'calc(100% + 4px)', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.4)', zIndex: 10, overflow: 'hidden' },
  deleteButton: { width: '100%', padding: '10px 20px', fontSize: 14, color: 'var(--text-danger)', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' as const, fontWeight: 500 },
  importButton: { margin: 12, padding: '12px 16px', fontSize: 14, fontWeight: 600, color: 'var(--accent-primary)', background: 'var(--bg-surface)', border: '2px dashed var(--accent-primary)', borderRadius: 10, cursor: 'pointer' },
  settingsOverlay: { position: 'fixed' as const, top: 0, right: 0, width: 360, height: '100%', background: 'var(--bg-overlay)', zIndex: 100, display: 'flex' as const, alignItems: 'flex-end' as const, justifyContent: 'flex-end' },
  settingsPanel: { width: '100%', height: '100%', background: 'var(--bg-surface)', overflow: 'auto', padding: 24, display: 'flex', flexDirection: 'column' as const },
  settingsTitle: { fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' },
  settingsHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', marginBottom: 16, borderBottom: '1px solid #3a3a5a' },
  settingLabel: { display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase' as const, letterSpacing: 0.5 },
  select: { width: '100%', padding: '10px 12px', fontSize: 14, color: 'var(--text-primary)', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8, cursor: 'pointer' },
  numberInput: { width: '100%', padding: '10px 12px', fontSize: 14, color: 'var(--text-primary)', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8 },
  modelButton: { width: '100%', padding: '10px 12px', fontSize: 14, color: 'var(--accent-primary)', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8, cursor: 'pointer', textAlign: 'left' as const },
  modelDescription: { fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 },
  modelItem: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: 'var(--bg-input)', borderRadius: 10, marginBottom: 8 },
  modelName: { fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 },
  modelMeta: { fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 },
  downloadedBadge: { color: 'var(--text-success)', fontSize: 12 },
  activeBadge: { color: 'var(--text-accent)', fontSize: 12, background: 'var(--bg-surface-hover)', padding: '2px 6px', borderRadius: 4 },
  modelActionButton: { padding: '6px 14px', fontSize: 13, color: 'var(--text-primary)', background: 'var(--bg-surface-hover)', border: 'none', borderRadius: 6, cursor: 'pointer' },
  downloadButton: { padding: '8px 18px', fontSize: 13, color: '#fff', background: 'var(--accent-primary)', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 },
  progressInfo: { display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 },
  progressBar: { width: '100%', height: 4, background: 'var(--bg-surface-hover)', borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-primary-hover))', borderRadius: 2, transition: 'width 0.5s ease' },
  card: { width: '100%', minHeight: 320, background: 'var(--bg-card)', borderRadius: 16, boxShadow: '0 10px 40px rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer', border: '1px solid var(--border-subtle)' },
  hanziDisplay: { fontSize: 'var(--size-card-front-hanzi)', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 16 },
  pinyinDisplay: { fontSize: 'var(--size-card-front-pinyin)', color: 'var(--text-accent)', marginBottom: 12, fontWeight: 500 },
  cardHint: { fontSize: 14, color: 'var(--text-muted)', marginTop: 20 },
  toneLabel: { fontSize: 'var(--size-tone-label)', color: 'var(--text-secondary)' },
  resultBadge: { padding: '6px 20px', borderRadius: 20, fontSize: 14, fontWeight: 600, color: '#fff' },
  resultScore: { fontSize: 'var(--size-result-score)', fontWeight: 700, color: 'var(--text-primary)' },
  toneBreakdown: { marginTop: 8, padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 10, minWidth: 250 },
  toneBreakdownTitle: { fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase' as const },
  toneErrorRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', color: 'var(--text-secondary)' },
  micButton: { display: 'flex', alignItems: 'center', gap: 10, padding: '16px 32px', fontSize: 18, fontWeight: 600, color: '#fff', border: 'none', borderRadius: 50, cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: '0 4px 20px rgba(79, 70, 229, 0.4)' },
  editThemeButton: { padding: '4px 10px', fontSize: 11, fontWeight: 600, color: 'var(--text-accent)', background: 'transparent', border: '1px solid var(--border-accent)', borderRadius: 6, cursor: 'pointer', flexShrink: 0 },
  ratingButton: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', padding: '12px 20px', border: 'none', borderRadius: 10, cursor: 'pointer', color: '#fff', minWidth: 80, transition: 'transform 0.15s ease' },
  animationOptionButton: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 4, padding: '14px 12px', borderRadius: 10, cursor: 'pointer', background: 'var(--bg-input)', transition: 'all 0.15s ease' },
  flipButton: { marginTop: 16, padding: '10px 24px', fontSize: 14, fontWeight: 600, color: 'var(--accent-primary)', background: 'transparent', border: '2px solid var(--accent-primary)', borderRadius: 10, cursor: 'pointer' },
  skipButton: { marginTop: 16, padding: '10px 24px', fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', background: 'transparent', border: '2px solid var(--border-subtle)', borderRadius: 10, cursor: 'pointer' },
  skipButtonSmall: { padding: '6px 16px', fontSize: 13, color: 'var(--text-secondary)', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8, cursor: 'pointer' },
  downloadingBadge: { color: 'var(--text-warning)', fontSize: 12 },
  modelProgressContainer: { marginTop: 6 },
  modelProgressBar: { width: '100%', height: 6, background: 'var(--bg-surface-hover)', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  modelProgressText: { fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'monospace' },
  errorText: { fontSize: 11, color: 'var(--text-danger)', marginTop: 4 },
  downloadLinks: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12 },
  downloadLabel: { color: 'var(--text-muted)' },
  serverWarning: { padding: 16, background: 'var(--bg-surface)', borderRadius: 10, marginBottom: 12 },
  serverWarningTitle: { fontSize: 14, fontWeight: 600, color: 'var(--text-warning)', marginBottom: 8 },
  serverWarningText: { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 },
  chooseButton: { display: 'inline-block', padding: '10px 20px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600, marginTop: 6 },
  codeBlock: { display: 'block', padding: 10, background: 'var(--bg-input)', borderRadius: 6, fontSize: 12, fontFamily: 'monospace', margin: '8px 0', whiteSpace: 'pre' },
  code: { fontSize: 11, color: 'var(--accent-primary)', background: 'var(--bg-input)', padding: '2px 6px', borderRadius: 4 },
  link: { color: 'var(--text-accent)', cursor: 'pointer', textDecoration: 'underline' },
  fallbackBanner: { padding: '10px 16px', background: 'var(--bg-surface)', borderRadius: 8, fontSize: 13, color: 'var(--text-warning)', textAlign: 'center' as const, maxWidth: 500, width: '100%' },
  settingDivider: { height: 1, background: 'var(--bg-surface-hover)', margin: '20px 0' },
  refreshButton: { fontSize: 11, color: 'var(--text-accent)', background: 'transparent', border: '1px solid var(--accent-primary)', borderRadius: 4, cursor: 'pointer', padding: '4px 10px', fontWeight: 600 },
  audioLabel: { display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 },
  testButton: { padding: '10px 14px', fontSize: 14, color: 'var(--text-primary)', background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', borderRadius: 8, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 },
  grantButton: { width: '100%', padding: '10px 16px', fontSize: 13, fontWeight: 600, color: '#fff', background: 'var(--accent-primary)', border: 'none', borderRadius: 8, cursor: 'pointer', marginBottom: 8 },
  loadingBanner: { width: '100%', maxWidth: 500, marginBottom: 20, padding: 24, background: 'var(--bg-card)', borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.3)', border: '1px solid var(--border-subtle)' },
  loadingText: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 12, fontSize: 15, color: 'var(--text-primary)' },
  loadingProgressBar: { width: '100%', height: 8, background: 'var(--bg-input)', borderRadius: 4, overflow: 'hidden', marginBottom: 12 },
  loadingProgressFill: { height: '100%', background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-primary-hover))', borderRadius: 4, transition: 'width 0.3s ease' },
  retryButton: { display: 'block', margin: '0 auto', padding: '8px 24px', fontSize: 13, fontWeight: 600, color: '#fff', background: 'var(--accent-primary)', border: 'none', borderRadius: 8, cursor: 'pointer' },
  themeModeButton: { flex: 1, padding: '10px 16px', fontSize: 13, fontWeight: 600, border: 'none', borderRadius: 8, cursor: 'pointer' },
  themeActionButton: { flex: 1, padding: '10px 16px', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', background: 'var(--bg-surface-hover)', border: '1px solid var(--border-subtle)', borderRadius: 8, cursor: 'pointer', textAlign: 'center' as const },
  themePreview: { width: 32, height: 32, borderRadius: 8, border: '1px solid var(--border-subtle)' },
  mainContent: { flex: 1, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', padding: '20px 20px 120px 20px', overflow: 'auto' },
  progressContainer: { width: '100%', maxWidth: 500, marginBottom: 16 },
  cardContainer: { width: '100%', maxWidth: 500, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 12 },
  cardFront: { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  cardFrontContent: { textAlign: 'center' as const, padding: 40 },
  cardBack: { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  cardBackContent: { textAlign: 'center' as const, padding: 40 },
  toneVisualization: { display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 },
  toneBar: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 4 },
  toneBarFill: { width: 6, height: 30, borderRadius: 4 },
  backExtra: { fontSize: 'var(--size-card-back-extra)', color: 'var(--text-secondary)', fontStyle: 'italic', textAlign: 'center' as const, marginTop: 16, maxWidth: 300, margin: '16px auto 0' },
  backExtraDivider: { width: 40, height: 1, background: 'var(--border-subtle)', margin: '16px auto 0', border: 'none' },
  backExtraExpanded: { fontSize: 'var(--size-card-back-extra)', color: 'var(--text-secondary)', fontStyle: 'italic', textAlign: 'center' as const, maxWidth: 300, margin: '16px auto 0' },
  showMoreLink: { fontSize: 12, color: 'var(--text-accent)', cursor: 'pointer', background: 'none', border: 'none', padding: '4px 8px', marginTop: 8, fontStyle: 'italic' },
  sizeSlider: { width: '100%', height: 6, borderRadius: 3, appearance: 'none', background: 'var(--bg-input)', outline: 'none', cursor: 'pointer' },
  sizeSliderThumb: { width: 16, height: 16, borderRadius: '50%', background: 'var(--accent-primary)', cursor: 'pointer', border: '2px solid var(--bg-surface)' },
  resultContainer: { textAlign: 'center' as const, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 8 },
  ratingContainer: { display: 'flex', gap: 10, marginTop: 8 },
  micContainer: { position: 'fixed' as const, bottom: 32, left: 0, right: 0, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  loadingIcon: { fontSize: 20 },
  loadingMessage: { fontWeight: 600 },
  loadingPercent: { color: 'var(--text-accent)', fontWeight: 700, minWidth: 40 },
  testingButton: { color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' },
  testResultBanner: { padding: '8px 12px', borderRadius: 6, fontSize: 12, color: '#fff', marginTop: 8, textAlign: 'center' as const },
  permissionHint: { fontSize: 12, color: 'var(--text-warning)', marginBottom: 8, textAlign: 'center' as const },
  deckList: { flex: 1, overflow: 'auto', padding: 12 },
  deckIcon: { fontSize: 24 },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  headerRight: { display: 'flex', gap: 8 },
  appIcon: { fontSize: 24 },
  audioSection: { marginBottom: 16 },
  deviceSelector: { display: 'flex', gap: 8, alignItems: 'center' },
  tonePosition: { fontWeight: 600, minWidth: 80 },
  micIcon: { fontSize: 24 },
  micLabel: { fontSize: 16 },
  ratingLabel: { fontSize: 14, fontWeight: 600 },
  ratingTime: { fontSize: 11, opacity: 0.8, marginTop: 2 },
  modelProgressFill: { height: '100%', borderRadius: 3, transition: 'width 0.3s ease' },
};

export default App;
