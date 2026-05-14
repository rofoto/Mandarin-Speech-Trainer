import { SpeechRecognition as SpeechRecognitionPlugin } from '@capacitor/core';

interface RecognizeOptions {
  audio: ArrayBuffer;
}

interface RecognizeResult {
  text: string;
  confidence: number;
}

export const SpeechRecognition = {
  recognize: async (options: RecognizeOptions): Promise<RecognizeResult> => {
    const result = await SpeechRecognitionPlugin.addListener('recognize', {
      audio: options.audio,
    });
    return {
      text: result?.text || '',
      confidence: result?.confidence || 0,
    };
  },
};
