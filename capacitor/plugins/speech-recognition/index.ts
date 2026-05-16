import { Capacitor } from '@capacitor/core';

interface RecognizeOptions {
  audio: ArrayBuffer;
}

interface RecognizeResult {
  text: string;
  confidence: number;
}

export const SpeechRecognition = {
  recognize: async (options: RecognizeOptions): Promise<RecognizeResult> => {
    // Native speech recognition via Capacitor plugin
    // This would call the native Vosk plugin on Android
    const plugin = Capacitor.getPlatform() === 'android' ? (window as any).plugins?.speechRecognition : null;
    const result = plugin ? await plugin.recognize(options.audio) : null;
    return {
      text: result?.text || '',
      confidence: result?.confidence || 0,
    };
  },
};
