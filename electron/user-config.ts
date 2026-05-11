import * as fs from 'fs';
import * as path from 'path';

export class UserConfig {
  private configPath: string;
  private cache: Map<string, string> = new Map();
  private dirty: boolean = false;

  constructor(cacheDir: string) {
    this.configPath = path.join(cacheDir, 'userConfig.ini');
    this.load();
  }

  private load() {
    if (!fs.existsSync(this.configPath)) {
      return;
    }
    const content = fs.readFileSync(this.configPath, 'utf-8');
    const lines = content.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex > 0) {
        const key = trimmed.substring(0, eqIndex).trim();
        const value = trimmed.substring(eqIndex + 1).trim();
        this.cache.set(key, value);
      }
    }
  }

  private save() {
    if (!this.dirty) return;
    const lines: string[] = [];
    for (const [key, value] of this.cache) {
      lines.push(`${key}=${value}`);
    }
    fs.writeFileSync(this.configPath, lines.join('\n'), 'utf-8');
    this.dirty = false;
  }

  get(key: string): string | undefined {
    return this.cache.get(key);
  }

  set(key: string, value: string) {
    this.cache.set(key, value);
    this.dirty = true;
  }

  getNumber(key: string, defaultValue: number): number {
    const val = this.cache.get(key);
    if (val === undefined) return defaultValue;
    const num = parseInt(val, 10);
    return isNaN(num) ? defaultValue : num;
  }

  setNumber(key: string, value: number) {
    this.cache.set(key, String(value));
    this.dirty = true;
  }

  getBoolean(key: string, defaultValue: boolean): boolean {
    const val = this.cache.get(key);
    if (val === undefined) return defaultValue;
    return val.toLowerCase() === 'true';
  }

  setBoolean(key: string, value: boolean) {
    this.cache.set(key, String(value));
    this.dirty = true;
  }

  getAll(): Map<string, string> {
    return new Map(this.cache);
  }

  remove(key: string) {
    this.cache.delete(key);
    this.dirty = true;
  }
}
