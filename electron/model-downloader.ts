import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';
import { ipcMain } from 'electron';

export interface WhisperModel {
  size: string;
  name: string;
  fileSize: string;
  url: string;
  huggingfaceUrl: string;
  downloaded: boolean;
  downloadPath?: string;
}

export interface ModelDownloadProgress {
  modelSize: string;
  percentage: number;
  downloadedBytes: number;
  totalBytes: number;
  speedMBs: number;
  eta: string;
}

export interface WhisperServerInfo {
  available: boolean;
  path?: string;
  needsBuild: boolean;
  downloadUrl?: string;
}

const MODEL_URLS: Record<string, { download: string; hf: string }> = {
  tiny: {
    download: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin',
    hf: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-tiny.bin',
  },
  base: {
    download: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
    hf: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-base.bin',
  },
  small: {
    download: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
    hf: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-small.bin',
  },
  medium: {
    download: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-medium.bin',
    hf: 'https://huggingface.co/ggerganov/whisper.cpp/blob/main/ggml-medium.bin',
  },
};

export class ModelDownloader {
  private cacheDir: string;
  private modelsDir: string;
  private models: WhisperModel[];
  private downloadProgress: Map<string, ModelDownloadProgress> = new Map();
  private downloadInProgress: Map<string, boolean> = new Map();
  private mainWindow: any = null;

  constructor(cacheDir: string) {
    this.cacheDir = cacheDir;
    this.modelsDir = path.join(cacheDir, 'models');
    if (!fs.existsSync(this.modelsDir)) {
      fs.mkdirSync(this.modelsDir, { recursive: true });
    }

    this.models = [
      { size: 'tiny', name: 'Tiny', fileSize: '~75 MB', url: MODEL_URLS.tiny.download, huggingfaceUrl: MODEL_URLS.tiny.hf, downloaded: false },
      { size: 'base', name: 'Base', fileSize: '~142 MB', url: MODEL_URLS.base.download, huggingfaceUrl: MODEL_URLS.base.hf, downloaded: false },
      { size: 'small', name: 'Small', fileSize: '~466 MB', url: MODEL_URLS.small.download, huggingfaceUrl: MODEL_URLS.small.hf, downloaded: false },
      { size: 'medium', name: 'Medium', fileSize: '~1.5 GB', url: MODEL_URLS.medium.download, huggingfaceUrl: MODEL_URLS.medium.hf, downloaded: false },
    ];

    this.checkDownloaded();
  }

  setMainWindow(win: any) {
    this.mainWindow = win;
  }

  getAvailableModels(): WhisperModel[] {
    return this.models;
  }

  getDownloadedModels(): WhisperModel[] {
    return this.models.filter(m => m.downloaded);
  }

  getDownloadProgress(modelSize: string): ModelDownloadProgress | undefined {
    return this.downloadProgress.get(modelSize);
  }

  getWhisperServerInfo(): WhisperServerInfo {
    // Check for whisper-cli.exe first
    const projectRoot = path.join(__dirname, '..', '..');
    const cliPath = path.join(projectRoot, 'whisper-bin-x64', 'Release', 'whisper-cli.exe');
    if (fs.existsSync(cliPath)) {
      return { available: true, path: cliPath, needsBuild: false };
    }

    // First check settings for custom path
    const settingsPath = path.join(this.cacheDir, 'settings.json');
    if (fs.existsSync(settingsPath)) {
      try {
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
        if (settings.whisperServerPath && fs.existsSync(settings.whisperServerPath)) {
          return { available: true, path: settings.whisperServerPath, needsBuild: false };
        }
      } catch (e) { /* ignore */ }
    }

    // dist/electron -> project root is two levels up
    const candidates = [
      path.join(projectRoot, 'whisper-server', 'whisper-server.exe'),
      path.join(projectRoot, 'whisper-server', 'build', 'Release', 'whisper-server.exe'),
      path.join(projectRoot, 'whisper-bin-x64', 'Release', 'whisper-server.exe'),
      path.join(process.resourcesPath || '', 'whisper-server', 'whisper-server.exe'),
    ];
    for (const candidate of candidates) {
      if (candidate && fs.existsSync(candidate)) {
        return { available: true, path: candidate, needsBuild: false };
      }
    }
    return { available: false, needsBuild: true, downloadUrl: 'https://github.com/ggerganov/whisper.cpp/releases' };
  }

  async downloadModel(modelSize: string): Promise<{ success: boolean; error?: string }> {
    const model = this.models.find(m => m.size === modelSize);
    if (!model) return { success: false, error: 'Model not found' };

    if (this.downloadInProgress.get(modelSize)) {
      return { success: false, error: 'Download already in progress' };
    }

    const outputPath = this.getDownloadPath(modelSize);
    if (fs.existsSync(outputPath)) {
      model.downloaded = true;
      model.downloadPath = outputPath;
      return { success: true };
    }

    this.downloadInProgress.set(modelSize, true);
    const startTime = Date.now();

    return new Promise((resolve) => {
      const outputPath = this.getDownloadPath(modelSize);
      const tmpPath = outputPath + '.tmp';
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);

      const file = fs.createWriteStream(tmpPath);
      let downloaded = 0;
      let total = 0;

      const sendProgress = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        const speedMBs = elapsed > 0 ? (downloaded / 1024 / 1024) / elapsed : 0;
        const remaining = total - downloaded;
        const eta = speedMBs > 0 && total > 0 ? Math.ceil(remaining / 1024 / 1024 / speedMBs) : -1;

        const progress: ModelDownloadProgress = {
          modelSize,
          percentage: total > 0 ? (downloaded / total) * 100 : 0,
          downloadedBytes: downloaded,
          totalBytes: total,
          speedMBs: Math.round(speedMBs * 100) / 100,
          eta: eta > 0 ? `${eta}s` : 'calculating...',
        };

        this.downloadProgress.set(modelSize, progress);

        if (this.mainWindow) {
          this.mainWindow.webContents.send('model-download-progress', { modelSize, progress });
        }
      };

      const cleanup = () => {
        this.downloadInProgress.delete(modelSize);
        this.downloadProgress.delete(modelSize);
      };

      const download = (url: string, redirectsLeft: number = 10) => {
        const isHttps = url.startsWith('https');
        const transport = isHttps ? https : http;

        const req = transport.get(url, {
          headers: { 'User-Agent': 'Mandarin-Flash/1.0' },
        }, (response) => {
          if ([301, 302, 303, 307, 308].includes(response.statusCode!) && redirectsLeft > 0) {
            const redirectUrl = response.headers.location;
            if (redirectUrl) {
              response.resume();
              req.destroy();
              download(redirectUrl, redirectsLeft - 1);
              return;
            }
          }

          total = parseInt(response.headers['content-length'] || '0', 10);

          response.on('data', (chunk: Buffer) => {
            downloaded += chunk.length;
            file.write(chunk);
            sendProgress();
          });

          response.on('end', () => {
            response.resume();
            file.end();
          });

          response.on('error', (err) => {
            response.resume();
            cleanup();
            resolve({ success: false, error: `Response error: ${err.message}` });
          });
        });

        req.on('error', (err) => {
          cleanup();
          resolve({ success: false, error: `Request error: ${err.message}` });
        });

        req.on('timeout', () => {
          req.destroy();
          cleanup();
          resolve({ success: false, error: 'Download timed out' });
        });

        req.setTimeout(3600000);
      };

      file.on('finish', () => {
        try {
          fs.renameSync(tmpPath, outputPath);
        } catch (e) {
          cleanup();
          resolve({ success: false, error: `Failed to move file: ${(e as Error).message}` });
          return;
        }

        model.downloaded = true;
        model.downloadPath = outputPath;

        cleanup();

        if (this.mainWindow) {
          this.mainWindow.webContents.send('model-download-complete', { modelSize });
        }

        resolve({ success: true });
      });

      file.on('error', (err) => {
        cleanup();
        resolve({ success: false, error: `File error: ${(err as Error).message}` });
      });

      download(model.url);
    });
  }

  async deleteModel(modelSize: string): Promise<boolean> {
    const model = this.models.find(m => m.size === modelSize);
    if (!model || !model.downloaded) return false;

    const outputPath = this.getDownloadPath(modelSize);
    if (fs.existsSync(outputPath)) {
      fs.unlinkSync(outputPath);
      model.downloaded = false;
      model.downloadPath = undefined;

      if (this.mainWindow) {
        this.mainWindow.webContents.send('model-deleted', { modelSize });
      }

      return true;
    }
    return false;
  }

  getDownloadPath(modelSize: string): string {
    return path.join(this.modelsDir, `ggml-model-whisper-${modelSize}.bin`);
  }

  private checkDownloaded() {
    for (const model of this.models) {
      const modelPath = this.getDownloadPath(model.size);
      model.downloaded = fs.existsSync(modelPath);
      if (model.downloaded) {
        model.downloadPath = modelPath;
      }
    }
  }
}
