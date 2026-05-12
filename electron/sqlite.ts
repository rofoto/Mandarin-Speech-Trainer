import Database from 'better-sqlite3';
import * as path from 'path';

export interface CardProgress {
  cardId: string;
  deckId: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  lastRating: string | null;
  nextReview: number | null;
  dueDate: string | null;
}

export interface DeckProgress {
  deckId: string;
  totalCards: number;
  studiedCards: number;
  masteredCards: number;
  dueCards: number;
  mastery: number;
}

export class ProgressDB {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initSchema();
  }

  private initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS card_progress (
        card_id TEXT NOT NULL,
        deck_id TEXT NOT NULL,
        ease_factor REAL DEFAULT 2.5,
        interval INTEGER DEFAULT 0,
        repetitions INTEGER DEFAULT 0,
        last_rating TEXT,
        next_review INTEGER,
        due_date TEXT,
        PRIMARY KEY (card_id, deck_id)
      );

      CREATE TABLE IF NOT EXISTS review_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        card_id TEXT NOT NULL,
        deck_id TEXT NOT NULL,
        rating TEXT NOT NULL,
        timestamp INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_review_log ON review_log (card_id, deck_id);
    `);
  }

  recordRating(deckId: string, cardId: string, rating: string) {
    const now = Date.now();
    const dueDate = new Date(now).toISOString();

    let row = this.db.prepare('SELECT * FROM card_progress WHERE card_id = ? AND deck_id = ?').get(cardId, deckId) as CardProgress | undefined;

    if (!row) {
      row = {
        cardId,
        deckId,
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        lastRating: null,
        nextReview: 0,
        dueDate: null,
      };
    }

    const result = this.sm2Rating(row, rating);

    this.db.prepare(`
      INSERT OR REPLACE INTO card_progress (card_id, deck_id, ease_factor, interval, repetitions, last_rating, next_review, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(cardId, deckId, String(result.easeFactor), String(result.interval), String(result.repetitions), rating, String(result.nextReview), result.dueDate);

    this.db.prepare(`
      INSERT INTO review_log (card_id, deck_id, rating, timestamp)
      VALUES (?, ?, ?, ?)
    `).run(cardId, deckId, rating, now);
  }

  getDueCards(deckId: string): string[] {
    const now = new Date().toISOString();
    const rows = this.db.prepare(`
      SELECT card_id FROM card_progress
      WHERE deck_id = ? AND (due_date IS NULL OR due_date <= ?)
      ORDER BY due_date ASC NULLS FIRST
    `).all(deckId, now) as { card_id: string }[];
    return rows.map(r => r.card_id);
  }

  getDeckProgress(deckId: string): DeckProgress {
    const totalCards = this.db.prepare('SELECT COUNT(*) as count FROM card_progress WHERE deck_id = ?').get(deckId) as { count: number };
    const studiedCards = this.db.prepare('SELECT COUNT(*) as count FROM card_progress WHERE deck_id = ? AND last_rating IS NOT NULL').get(deckId) as { count: number };
    const masteredCards = this.db.prepare('SELECT COUNT(*) as count FROM card_progress WHERE deck_id = ? AND interval >= 21').get(deckId) as { count: number };
    const dueCards = this.db.prepare(`
      SELECT COUNT(*) as count FROM card_progress
      WHERE deck_id = ? AND (due_date IS NULL OR due_date <= ?)
    `).get(deckId, new Date().toISOString()) as { count: number };

    const mastery = totalCards.count > 0 ? (masteredCards.count / totalCards.count) * 100 : 0;

    return {
      deckId,
      totalCards: totalCards.count,
      studiedCards: studiedCards.count,
      masteredCards: masteredCards.count,
      dueCards: dueCards.count,
      mastery,
    };
  }

  close() {
    this.db.close();
  }

  getDb(): any {
    return this.db;
  }

  private sm2Rating(progress: CardProgress, rating: string): CardProgress {
    const p = { ...progress };

    switch (rating) {
      case 'again':
        p.interval = 0;
        p.repetitions = 0;
        p.easeFactor = Math.max(1.3, p.easeFactor - 0.2);
        p.nextReview = Date.now() + 60 * 1000;
        p.dueDate = new Date(Date.now() + 60 * 1000).toISOString();
        break;

      case 'hard':
        if (p.repetitions === 0) {
          p.interval = 6;
        } else if (p.repetitions === 1) {
          p.interval = 6;
        } else {
          p.interval = Math.round(p.interval * 1.2);
        }
        p.easeFactor = Math.max(1.3, p.easeFactor - 0.15);
        p.repetitions++;
        p.nextReview = Date.now() + p.interval * 24 * 60 * 60 * 1000;
        p.dueDate = new Date(Date.now() + p.interval * 24 * 60 * 60 * 1000).toISOString();
        break;

      case 'good':
        if (p.repetitions === 0) {
          p.interval = 1;
        } else if (p.repetitions === 1) {
          p.interval = 6;
        } else {
          p.interval = Math.round(p.interval * p.easeFactor);
        }
        p.repetitions++;
        p.nextReview = Date.now() + p.interval * 24 * 60 * 60 * 1000;
        p.dueDate = new Date(Date.now() + p.interval * 24 * 60 * 60 * 1000).toISOString();
        break;

      case 'easy':
        if (p.repetitions === 0) {
          p.interval = 4;
        } else if (p.repetitions === 1) {
          p.interval = 10;
        } else {
          p.interval = Math.round(p.interval * p.easeFactor * 1.3);
        }
        p.easeFactor += 0.15;
        p.repetitions++;
        p.nextReview = Date.now() + p.interval * 24 * 60 * 60 * 1000;
        p.dueDate = new Date(Date.now() + p.interval * 24 * 60 * 60 * 1000).toISOString();
        break;
    }

    return p;
  }
}
