import { Theme, getAllThemes, getThemeById, BUILTIN_THEMES } from './themes';

const CUSTOM_THEMES_KEY = 'customThemes';
const ACTIVE_THEME_KEY = 'activeTheme';

export interface ThemeBridge {
  getUserConfig: () => Promise<Record<string, string>>;
  saveUserConfig: (key: string, value: string) => Promise<boolean>;
  getThemeById: (id: string) => Promise<any>;
}

function getDefaultBridge(): ThemeBridge {
  const api = (window as any).electronAPI;
  if (api) {
    return {
      getUserConfig: () => api.getUserConfig(),
      saveUserConfig: (key, value) => api.saveUserConfig(key, value),
      getThemeById: (id) => api.getThemeById(id),
    };
  }
  throw new Error('ThemeBridge requires window.electronAPI or a custom bridge');
}

export class ThemeManager {
  private customThemes: Theme[] = [];
  private bridge: ThemeBridge;

  constructor(bridge?: ThemeBridge) {
    this.bridge = bridge || getDefaultBridge();
  }

  async loadCustomThemes(): Promise<Theme[]> {
    try {
      const raw = await this.bridge.getUserConfig();
      if (raw?.[CUSTOM_THEMES_KEY]) {
        this.customThemes = JSON.parse(raw[CUSTOM_THEMES_KEY]);
      }
    } catch (e) {
      console.error('Failed to load custom themes:', e);
    }
    return this.customThemes;
  }

  async saveCustomThemes(themes: Theme[]): Promise<boolean> {
    this.customThemes = themes;
    try {
      const json = JSON.stringify(themes);
      await this.bridge.saveUserConfig(CUSTOM_THEMES_KEY, json);
      return true;
    } catch (e) {
      console.error('Failed to save custom themes:', e);
      return false;
    }
  }

  async getActiveThemeId(): Promise<string> {
    try {
      const raw = await this.bridge.getUserConfig();
      if (raw?.[ACTIVE_THEME_KEY]) {
        return raw[ACTIVE_THEME_KEY];
      }
    } catch (e) {
      // ignore
    }
    return 'dark';
  }

  async setActiveThemeId(id: string): Promise<boolean> {
    try {
      await this.bridge.saveUserConfig(ACTIVE_THEME_KEY, id);
      return true;
    } catch (e) {
      console.error('Failed to save active theme:', e);
      return false;
    }
  }

  async getActiveTheme(): Promise<Theme | null> {
    const id = await this.getActiveThemeId();
    const themes = await this.loadCustomThemes();
    return getThemeById(id, themes);
  }

  async getAllThemes(): Promise<Theme[]> {
    const custom = await this.loadCustomThemes();
    return getAllThemes(custom);
  }

  async getThemeById(id: string): Promise<Theme | null> {
    const raw = await this.bridge.getThemeById(id);
    if (!raw) return null;
    if (raw.colors && raw.fonts && raw.sizes) return raw as Theme;
    const builtin = BUILTIN_THEMES.find(t => t.id === id);
    if (builtin) return { ...builtin, colors: { ...builtin.colors }, fonts: { ...builtin.fonts }, sizes: { ...builtin.sizes } };
    return null;
  }

  async getCSSVariables(theme: Theme): Promise<Record<string, string>> {
    const vars: Record<string, string> = {};
    const c = theme.colors;

    // Background tokens
    vars['--bg-primary'] = c.bgPrimary;
    vars['--bg-surface'] = c.bgSurface;
    vars['--bg-surface-hover'] = c.bgSurfaceHover;
    vars['--bg-input'] = c.bgInput;
    vars['--bg-overlay'] = c.bgOverlay;
    vars['--bg-card'] = c.bgCard;
    vars['--bg-card-shadow'] = c.bgCardShadow;
    vars['--bg-progress'] = c.bgProgress;
    vars['--bg-success'] = c.bgSuccess;
    vars['--bg-warning'] = c.bgWarning;
    vars['--bg-danger'] = c.bgDanger;
    vars['--bg-gradient-start'] = c.bgGradientStart;
    vars['--bg-gradient-end'] = c.bgGradientEnd;

    // Border tokens
    vars['--border-subtle'] = c.borderSubtle;
    vars['--border-accent'] = c.borderAccent;

    // Text tokens
    vars['--text-primary'] = c.textPrimary;
    vars['--text-secondary'] = c.textSecondary;
    vars['--text-muted'] = c.textMuted;
    vars['--text-accent'] = c.textAccent;
    vars['--text-success'] = c.textSuccess;
    vars['--text-warning'] = c.textWarning;
    vars['--text-danger'] = c.textDanger;

    // Accent tokens
    vars['--accent-primary'] = c.accentPrimary;
    vars['--accent-primary-hover'] = c.accentPrimaryHover;
    vars['--accent-primary-active'] = c.accentPrimaryActive;
    vars['--accent-secondary'] = c.accentSecondary;

    // Tone colors
    vars['--tone-1'] = c.toneColors[0];
    vars['--tone-2'] = c.toneColors[1];
    vars['--tone-3'] = c.toneColors[2];
    vars['--tone-4'] = c.toneColors[3];

    // Shadow tokens
    vars['--box-shadow'] = c.boxShadow;
    vars['--box-shadow-card'] = c.boxShadowCard;
    vars['--box-shadow-menu'] = c.boxShadowMenu;
    vars['--mic-shadow'] = c.micShadow;

    // Mic tokens
    vars['--mic-bg'] = c.micBg;
    vars['--mic-bg-active'] = c.micBgActive;

    // Rating tokens
    vars['--rating-again'] = c.ratingAgain;
    vars['--rating-hard'] = c.ratingHard;
    vars['--rating-good'] = c.ratingGood;
    vars['--rating-easy'] = c.ratingEasy;

    // Code tokens
    vars['--code-bg'] = c.codeBg;
    vars['--code-text'] = c.codeText;

    // Link
    vars['--link-color'] = c.linkColor;

    // Font families
    vars['--font-english'] = theme.fonts.english;
    vars['--font-pinyin'] = theme.fonts.pinyin;
    vars['--font-mandarin'] = theme.fonts.mandarin;
    vars['--font-mono'] = theme.fonts.mono;

    // Font sizes
    const s = theme.sizes;
    vars['--size-card-front-hanzi'] = `${s.cardFrontHanzi}px`;
    vars['--size-card-front-pinyin'] = `${s.cardFrontPinyin}px`;
    vars['--size-card-back-hanzi'] = `${s.cardBackHanzi}px`;
    vars['--size-card-back-pinyin'] = `${s.cardBackPinyin}px`;
    vars['--size-card-back-extra'] = `${s.cardBackExtra}px`;
    vars['--size-tone-label'] = `${s.toneLabel}px`;
    vars['--size-result-score'] = `${s.resultScore}px`;

    return vars;
  }

  async applyToDocument(theme: Theme): Promise<void> {
    const vars = await this.getCSSVariables(theme);
    const root = document.documentElement;
    if (!root) return;

    let styleEl = document.getElementById('theme-variables');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'theme-variables';
      document.head.appendChild(styleEl);
    }

    let css = ':root {\n';
    for (const [key, value] of Object.entries(vars)) {
      css += `  ${key}: ${value};\n`;
    }
    css += '}\n';

    // Apply font families to body
    css += `
body {
  font-family: var(--font-english);
}
.font-mandarin {
  font-family: var(--font-mandarin);
}
.font-pinyin {
  font-family: var(--font-pinyin);
}
.font-mono {
  font-family: var(--font-mono);
}
`;

    styleEl.textContent = css;
  }

  exportTheme(theme: Theme): string {
    return JSON.stringify(theme, null, 2);
  }

  importTheme(json: string): { success: boolean; error?: string } {
    try {
      const theme: Theme = JSON.parse(json);

      // Validate
      if (!theme.id || !theme.name || !theme.colors || !theme.fonts) {
        return { success: false, error: 'Invalid theme: missing required fields (id, name, colors, fonts)' };
      }

      if (!theme.colors.toneColors || theme.colors.toneColors.length !== 4) {
        return { success: false, error: 'Invalid theme: must have 4 tone colors' };
      }

      // Generate unique ID for imported themes
      const importId = theme.isCustom ? theme.id : `imported-${theme.id}-${Date.now()}`;
      const importedTheme: Theme = {
        ...theme,
        id: importId,
        isCustom: true,
        colors: { ...theme.colors },
        fonts: { ...theme.fonts },
      };

      const themes = this.customThemes.filter(t => t.id !== importId);
      themes.push(importedTheme);
      this.saveCustomThemes(themes);

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Failed to parse theme JSON' };
    }
  }

  async deleteCustomTheme(id: string): Promise<boolean> {
    const themes = this.customThemes.filter(t => t.id !== id);
    this.customThemes = themes;
    return this.saveCustomThemes(themes);
  }

  async saveCustomTheme(theme: Theme): Promise<boolean> {
    const themes = this.customThemes.filter(t => t.id !== theme.id);
    themes.push({ ...theme, isCustom: true });
    this.customThemes = themes;
    return this.saveCustomThemes(themes);
  }
}

export const themeManager = new ThemeManager();
