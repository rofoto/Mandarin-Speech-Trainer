import { ChildProcess, spawn } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

export interface TranscriptionResult {
  text: string;
  pinyin: string;
  confidence: number;
  tones?: string;
}

export class WhisperIPC {
  private process: ChildProcess | null = null;
  private cacheDir: string;
  private activeModel: string = 'base';
  private isReady: boolean = false;
  private buffer: string = '';
  private resolveTranscribe: ((value: TranscriptionResult) => void) | null = null;
  private rejectTranscribe: ((err: Error) => void) | null = null;

  constructor(cacheDir: string) {
    this.cacheDir = cacheDir;
  }

  start() {
    const serverPath = this.getServerPath();
    const modelPath = this.getModelPath();

    if (!fs.existsSync(serverPath)) {
      console.warn('whisper-server.exe not found, speech recognition disabled');
      return;
    }

    if (!fs.existsSync(modelPath)) {
      console.warn(`Whisper model not found: ${modelPath}`);
      return;
    }

    this.process = spawn(serverPath, ['-m', modelPath, '-l', 'zh', '--output-json'], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    this.process.stdout?.on('data', (data: Buffer) => {
      const chunk = data.toString();
      this.buffer += chunk;

      const lines = this.buffer.split('\n');
      this.buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const result = JSON.parse(line);
          if (result.text) {
            if (this.isReady) {
              const parsed = this.parseResult(result);
              this.resolveTranscribe?.(parsed);
              this.isReady = false;
              this.resolveTranscribe = null;
              this.rejectTranscribe = null;
            }
          }
        } catch (e) {
          // Ignore parse errors for non-JSON output
        }
      }
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      const msg = data.toString().trim();
      if (msg.includes('model loaded') || msg.includes('success')) {
        this.isReady = true;
      }
    });

    this.process.on('error', (err) => {
      console.error('Whisper IPC error:', err);
    });

    this.process.on('exit', (code) => {
      console.log(`Whisper server exited with code ${code}`);
    });
  }

  stop() {
    if (this.process) {
      this.process.kill('SIGTERM');
      this.process = null;
    }
  }

  async transcribe(audioPath: string): Promise<TranscriptionResult> {
    if (!this.process || !this.isReady) {
      throw new Error('Whisper server not ready');
    }

    return new Promise((resolve, reject) => {
      this.resolveTranscribe = resolve;
      this.rejectTranscribe = reject;
      this.isReady = false;

      const stdin = this.process.stdin;
      if (stdin) {
        stdin.write(audioPath + '\n');
      }
    });
  }

  getActiveModel(): string | null {
    return this.activeModel;
  }

  async setActiveModel(modelSize: string): Promise<boolean> {
    const modelPath = path.join(this.cacheDir, 'models', `ggml-model-whisper-${modelSize}.bin`);
    if (!fs.existsSync(modelPath)) {
      console.error(`Cannot activate model: file not found at ${modelPath}`);
      return false;
    }
    this.activeModel = modelSize;
    this.stop();
    this.start();
    return true;
  }

  private getServerPath(): string {
    // Check settings for custom path first
    const settingsPath = path.join(this.cacheDir, 'settings.json');
    if (fs.existsSync(settingsPath)) {
      try {
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
        if (settings.whisperServerPath && fs.existsSync(settings.whisperServerPath)) {
          return settings.whisperServerPath;
        }
      } catch (e) { /* ignore */ }
    }

    // dist/electron -> project root is two levels up
    const projectRoot = path.join(__dirname, '..', '..');
    const candidates = [
      path.join(projectRoot, 'whisper-server', 'whisper-server.exe'),
      path.join(projectRoot, 'whisper-server', 'build', 'Release', 'whisper-server.exe'),
      path.join(projectRoot, 'whisper-bin-x64', 'Release', 'whisper-server.exe'),
      path.join(process.resourcesPath || '', 'whisper-server', 'whisper-server.exe'),
    ];
    for (const candidate of candidates) {
      if (candidate && fs.existsSync(candidate)) return candidate;
    }
    return candidates[0];
  }

  private getModelPath(): string {
    const modelDir = path.join(this.cacheDir, 'models');
    return path.join(modelDir, `ggml-model-whisper-${this.activeModel}.bin`);
  }

  private parseResult(result: any): TranscriptionResult {
    return {
      text: result.text || '',
      pinyin: result.pinyin || '',
      confidence: result.confidence || 0,
      tones: result.tones || '',
    };
  }
}
