import { SQLite, SQLiteConnection } from '@capacitor-community/sqlite';

let db: SQLiteConnection | null = null;

export const DataStore = {
  init: async (): Promise<void> => {
    if (!db) {
      db = await SQLite.getConnection({ name: 'progress.db' });
      // Create tables if they don't exist
      await db.run(`
        CREATE TABLE IF NOT EXISTS card_progress (
          card_id TEXT NOT NULL,
          deck_id TEXT NOT NULL,
          ease_factor REAL DEFAULT 2.5,
          interval INTEGER DEFAULT 0,
          repetitions INTEGER DEFAULT 0,
          last_rating TEXT,
          next_review INTEGER DEFAULT 0,
          due_date INTEGER,
          PRIMARY KEY (card_id, deck_id)
        )
      `);
    }
  },

  query: async (sql: string, params: any[] = []): Promise<any> => {
    if (!db) await DataStore.init();
    const result = await db!.query(sql, params);
    return result;
  },

  run: async (sql: string, params: any[] = []): Promise<void> => {
    if (!db) await DataStore.init();
    await db!.run(sql, params);
  },

  getDb: (): SQLiteConnection => {
    if (!db) throw new Error('DataStore not initialized. Call init() first.');
    return db;
  },
};
