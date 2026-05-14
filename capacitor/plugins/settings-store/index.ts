import { Preferences } from '@capacitor/preferences';

export const SettingsStore = {
  get: async (key: string): Promise<string | null> => {
    const result = await Preferences.get({ key });
    return result.value;
  },

  set: async (key: string, value: string): Promise<void> => {
    await Preferences.set({ key, value });
  },

  getAll: async (): Promise<Record<string, string>> => {
    const result = await Preferences.getAll();
    return result.value as Record<string, string>;
  },

  remove: async (key: string): Promise<void> => {
    await Preferences.remove({ key });
  },

  clear: async (): Promise<void> => {
    await Preferences.clear();
  },
};
