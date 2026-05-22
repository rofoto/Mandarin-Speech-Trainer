import { spawn } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import { extractTones, textToPinyin } from './pinyin-detector';

export interface TranscriptionResult {
  text: string;
  pinyin: string;
  confidence: number;
  tones: number[];
}

export class WhisperIPC {
  private cacheDir: string;
  private cachedModelPath: string = '';
  private portableExecDir: string | null = null;

  constructor(cacheDir: string, portableExecDir?: string | null) {
    this.cacheDir = cacheDir;
    this.portableExecDir = portableExecDir || null;
  }

  getWhisperCliPath(): string {
    if (this.portableExecDir) {
      return path.join(this.portableExecDir, 'whisper-bin-x64', 'Release', 'whisper-cli.exe');
    }
    const projectRoot = path.join(__dirname, '..', '..');
    return path.join(projectRoot, 'whisper-bin-x64', 'Release', 'whisper-cli.exe');
  }

  checkAvailable(): boolean {
    const cliPath = this.getWhisperCliPath();
    return fs.existsSync(cliPath);
  }

  async runWhisperCli(audioPath: string): Promise<TranscriptionResult> {
    const cliPath = this.getWhisperCliPath();
    const modelPath = this.cachedModelPath || this.getDefaultModelPath();

    if (!fs.existsSync(cliPath)) {
      throw new Error('whisper-cli.exe not found');
    }

    if (!fs.existsSync(modelPath)) {
      throw new Error(`Model not found: ${modelPath}`);
    }

    this.cachedModelPath = modelPath;

    const cliDir = path.dirname(cliPath);
    const env = { ...process.env, PATH: `${cliDir};${process.env.PATH}` };

    return new Promise((resolve, reject) => {
      const jsonPath = audioPath + '.json';
      const proc = spawn(cliPath, ['-m', modelPath, '-l', 'zh', '-ojf', '-f', audioPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        cwd: cliDir,
        env: env,
      });

      let stderr = '';
      proc.stderr?.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      proc.on('exit', (code) => {
        if (code !== 0) {
          reject(new Error(`whisper-cli exited with code ${code}: ${stderr}`));
          return;
        }

        if (!fs.existsSync(jsonPath)) {
          reject(new Error('whisper-cli did not produce JSON output'));
          return;
        }

        try {
          const rawJson = fs.readFileSync(jsonPath, 'utf-8');
          console.log('=== WHISPER JSON OUTPUT ===');
          console.log('Raw JSON:', rawJson.substring(0, 2000));
          console.log('==========================');

          const json = JSON.parse(rawJson);
          let text = '';
          let confidence = 0;

          // Try multiple possible JSON structures
          if (json.transcription && json.transcription.length > 0) {
            text = json.transcription[0].text || '';
          } else if (json.segments && json.segments.length > 0) {
            text = json.segments[0].text || '';
          } else if (json.text) {
            text = typeof json.text === 'string' ? json.text : (json.text[0] || '');
          } else if (json.result && json.result.text) {
            text = json.result.text;
          }

          if (json.transcription && json.transcription[0]) {
            confidence = json.transcription[0].confidence || 0;
          } else if (json.confidence) {
            confidence = json.confidence;
          }

          console.log('Extracted text:', text);
          console.log('Extracted confidence:', confidence);

          // Strip punctuation — keep only letters, numbers, and tone marks
          text = text.replace(/[^\p{L}\p{N}\p{Mn}\p{Mc}\p{Me}]/gu, '').trim();
          console.log('Stripped text:', text);

          const tones = extractTones(text);
          const pinyinStr = textToPinyin(text);

          console.log('Extracted tones:', tones);
          console.log('Extracted pinyin:', pinyinStr);

          // Clean up JSON file
          try { fs.unlinkSync(jsonPath); } catch {}

          resolve({ text, pinyin: pinyinStr, confidence, tones });
        } catch (err) {
          console.error('Failed to parse whisper output:', err);
          reject(new Error(`Failed to parse whisper output: ${(err as Error).message}`));
        }
      });
    });
  }

  getDefaultModelPath(): string {
    const modelDir = path.join(this.cacheDir, 'models');
    return path.join(modelDir, 'ggml-model-whisper-base.bin');
  }

  setActiveModel(modelSize: string): { success: boolean; error?: string } {
    const modelPath = path.join(this.cacheDir, 'models', `ggml-model-whisper-${modelSize}.bin`);
    if (!fs.existsSync(modelPath)) {
      return { success: false, error: `Model not found: ${modelPath}` };
    }
    this.cachedModelPath = modelPath;
    return { success: true };
  }

  getCachedModelPath(): string {
    return this.cachedModelPath;
  }
}
