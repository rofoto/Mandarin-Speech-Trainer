import { Filesystem, Directory } from '@capacitor/filesystem';

export const FileStorage = {
  readFile: async (path: string): Promise<ArrayBuffer> => {
    const result = await Filesystem.readFile({ path, directory: Directory.Data });
    return result.data;
  },

  writeFile: async (path: string, data: ArrayBuffer): Promise<void> => {
    await Filesystem.writeFile({ path, data, directory: Directory.Data });
  },

  deleteFile: async (path: string): Promise<void> => {
    await Filesystem.deleteFile({ path, directory: Directory.Data });
  },

  mkdir: async (path: string): Promise<void> => {
    await Filesystem.mkdir({ path, directory: Directory.Data });
  },

  exists: async (path: string): Promise<boolean> => {
    try {
      await Filesystem.stat({ path, directory: Directory.Data });
      return true;
    } catch {
      return false;
    }
  },

  listFiles: async (dir: string): Promise<string[]> => {
    const result = await Filesystem.readdir({ path: dir, directory: Directory.Data });
    return result.files?.map(f => f.name) || [];
  },

  getExternalPath: async (): Promise<string> => {
    const { nativeUrl } = await Filesystem.getInfo({ directory: Directory.Data, path: '' });
    return nativeUrl || '';
  },
};
