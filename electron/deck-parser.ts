import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import AdmZip from 'adm-zip';

export interface Card {
  id: string;
  deckId: string;
  front: string;
  back: string;
  frontExtra?: string;
  backExtra?: string;
  tags: string[];
  mediaFiles: string[];
}

export interface Deck {
  id: string;
  name: string;
  cardCount: number;
  importDate: string;
  mediaPath: string;
}

export class DeckParser {
  private cacheDir: string;
  private decksDir: string;
  private decks: Map<string, Deck> = new Map();

  constructor(cacheDir: string) {
    this.cacheDir = cacheDir;
    this.decksDir = path.join(cacheDir, 'decks');
    if (!fs.existsSync(this.decksDir)) {
      fs.mkdirSync(this.decksDir, { recursive: true });
    }
  }

  async importDeck(filePath: string): Promise<Deck> {
    const zip = new AdmZip(filePath);
    const deckId = this.generateDeckId(filePath);
    const deckDir = path.join(this.decksDir, deckId);
    const mediaDir = path.join(this.cacheDir, 'media', deckId);

    if (!fs.existsSync(deckDir)) fs.mkdirSync(deckDir, { recursive: true });
    if (!fs.existsSync(mediaDir)) fs.mkdirSync(mediaDir, { recursive: true });

    const mediaExtensions = ['jpg', 'jpeg', 'png', 'gif', 'wav', 'mp3', 'ogg', 'webm'];
    const mediaFiles: string[] = [];

    zip.getEntries().forEach((entry: any) => {
      if (!entry.isDirectory) {
        const ext = path.extname(entry.entryName).toLowerCase().replace('.', '');
        if (mediaExtensions.includes(ext)) {
          const safeName = this.sanitizeFilename(entry.entryName);
          const destPath = path.join(mediaDir, safeName);
          if (!fs.existsSync(destPath)) {
            zip.extractEntryTo(entry, mediaDir, false, true);
            mediaFiles.push(safeName);
          }
        }
      }
    });

    const collectionEntry = zip.getEntry('collection.anki2');
    if (!collectionEntry) {
      throw new Error('Invalid Anki deck file: collection.anki2 not found');
    }

    const tempPath = path.join(this.cacheDir, `temp_${deckId}.anki2`);
    zip.extractEntryTo(collectionEntry, this.cacheDir, false, true);

    // Parse Anki DB using better-sqlite3
    const cards: Card[] = [];
    try {
      const Database = require('better-sqlite3');
      const db = new Database(tempPath);

      // Get note type definitions to map fields
      const models = db.prepare('SELECT id, name, flds FROM models').all() as any[];
      const modelMap: Record<number, any> = {};
      for (const model of models) {
        try {
          modelMap[model.id] = JSON.parse(model.flds);
        } catch {
          modelMap[model.id] = [];
        }
      }

      // Get decks
      const decks = db.prepare('SELECT id, name FROM decks').all() as { id: number; name: string }[];
      const deckMap: Record<number, string> = {};
      for (const deck of decks) {
        deckMap[deck.id] = deck.name;
      }

      // Get cards and their notes
      const cardRows = db.prepare(`
        SELECT c.id, c.nid, c.deck_id, n.flds, n.tags
        FROM cards c
        JOIN notes n ON c.nid = n.id
      `).all() as any[];

      for (const row of cardRows) {
        const note = models.find((m: any) => m.id === (row.nid as any));
        let front = '', back = '', frontExtra = '', backExtra = '';
        let tags: string[] = [];

        try {
          const fields = row.flds.split('|');
          const noteModel = modelMap[row.nid] || modelMap[Object.keys(modelMap).find(k => {
            const m = models.find((mm: any) => mm.id === parseInt(k));
            return m && m.name === (note ? note.name : '');
          })] || [];

          if (noteModel.length > 0) {
            // Find the field names from the model
            const fieldNames = noteModel.map((f: any) => f.name.toLowerCase());
            const frontIdx = fieldNames.findIndex(f => ['front', 'question', 'chanzhi', 'hanzi', 'char', 'word'].some(k => f.includes(k)));
            const backIdx = fieldNames.findIndex(f => ['back', 'answer', 'pinyin', 'extra', 'meaning', 'definition'].some(k => f.includes(k)));

            if (frontIdx !== -1 && fields[frontIdx]) front = fields[frontIdx].trim();
            if (backIdx !== -1 && fields[backIdx]) back = fields[backIdx].trim();
            if (fields.length > 2) {
              if (frontIdx !== -1 && fields[frontIdx + 1]) frontExtra = fields[frontIdx + 1].trim();
              else if (backIdx !== -1 && fields[backIdx + 1]) backExtra = fields[backIdx + 1].trim();
              else if (fields[1]) backExtra = fields[1].trim();
            }
          } else {
            // Fallback: use first field as front, rest as back
            if (fields.length > 0) front = fields[0].trim();
            if (fields.length > 1) back = fields.slice(1).join(' | ').trim();
          }
        } catch {
          if (row.flds) {
            const fields = row.flds.split('|');
            front = fields[0]?.trim() || '';
            back = fields.slice(1).join(' | ').trim();
          }
        }

        if (!front) continue;

        try {
          tags = row.tags ? row.tags.split(' ') : [];
        } catch {
          tags = [];
        }

        cards.push({
          id: `anki-${row.id}`,
          deckId,
          front,
          back,
          frontExtra: frontExtra || undefined,
          backExtra: backExtra || undefined,
          tags,
          mediaFiles: [],
        });
      }

      db.close();
    } catch (e: any) {
      console.error('Failed to parse Anki collection:', e.message);
    }

    fs.unlinkSync(tempPath);

    const deck: Deck = {
      id: deckId,
      name: path.basename(filePath, '.apkg'),
      cardCount: cards.length,
      importDate: new Date().toISOString(),
      mediaPath: mediaDir,
    };

    this.decks.set(deckId, deck);
    this.saveDeckList();

    const cardsPath = path.join(deckDir, 'cards.json');
    fs.writeFileSync(cardsPath, JSON.stringify(cards, null, 2));

    return deck;
  }

  getDecks(): Deck[] {
    this.loadDeckList();
    return Array.from(this.decks.values());
  }

  getDeckCards(deckId: string): Card[] {
    const deck = this.decks.get(deckId);
    if (!deck) return [];

    const cardsPath = path.join(this.decksDir, deckId, 'cards.json');
    if (!fs.existsSync(cardsPath)) return [];

    return JSON.parse(fs.readFileSync(cardsPath, 'utf-8'));
  }

  getDeck(deckId: string): Deck | undefined {
    return this.decks.get(deckId);
  }

  private generateDeckId(filePath: string): string {
    const hash = crypto.createHash('md5').update(filePath).digest('hex').substring(0, 12);
    return `deck_${hash}`;
  }

  private sanitizeFilename(name: string): string {
    return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\.\./g, '.');
  }

  private saveDeckList() {
    const listPath = path.join(this.decksDir, 'deck-list.json');
    const decks = Array.from(this.decks.values());
    fs.writeFileSync(listPath, JSON.stringify(decks, null, 2));
  }

  private loadDeckList() {
    const listPath = path.join(this.decksDir, 'deck-list.json');
    if (fs.existsSync(listPath)) {
      const decks = JSON.parse(fs.readFileSync(listPath, 'utf-8')) as Deck[];
      for (const deck of decks) {
        this.decks.set(deck.id, deck);
      }
    }
  }

  deleteDeck(deckId: string): boolean {
    const deckDir = path.join(this.decksDir, deckId);
    const mediaDir = path.join(this.cacheDir, 'media', deckId);

    if (fs.existsSync(deckDir)) {
      fs.rmSync(deckDir, { recursive: true, force: true });
    }
    if (fs.existsSync(mediaDir)) {
      fs.rmSync(mediaDir, { recursive: true, force: true });
    }

    this.decks.delete(deckId);
    this.saveDeckList();
    return true;
  }

  importCSV(filePath: string): Deck {
    const deckId = this.generateDeckId(filePath);
    const deckDir = path.join(this.decksDir, deckId);
    const mediaDir = path.join(this.cacheDir, 'media', deckId);

    if (!fs.existsSync(deckDir)) fs.mkdirSync(deckDir, { recursive: true });
    if (!fs.existsSync(mediaDir)) fs.mkdirSync(mediaDir, { recursive: true });

    const csvText = fs.readFileSync(filePath, 'utf-8');
    const cards = this.parseCSV(csvText);

    const deck: Deck = {
      id: deckId,
      name: path.basename(filePath, '.csv'),
      cardCount: cards.length,
      importDate: new Date().toISOString(),
      mediaPath: mediaDir,
    };

    this.decks.set(deckId, deck);
    this.saveDeckList();

    const cardsPath = path.join(deckDir, 'cards.json');
    fs.writeFileSync(cardsPath, JSON.stringify(cards, null, 2));

    return deck;
  }

  private parseCSV(text: string): Card[] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentField = '';
    let inQuotes = false;
    let i = 0;

    while (i < text.length) {
      const char = text[i];

      if (inQuotes) {
        if (char === '"') {
          if (i + 1 < text.length && text[i + 1] === '"') {
            currentField += '"';
            i += 2;
          } else {
            inQuotes = false;
            i++;
          }
        } else {
          currentField += char;
          i++;
        }
      } else {
        if (char === '"') {
          inQuotes = true;
          i++;
        } else if (char === ',') {
          currentRow.push(currentField);
          currentField = '';
          i++;
        } else if (char === '\r' || char === '\n') {
          if (char === '\r' && i + 1 < text.length && text[i + 1] === '\n') {
            i++;
          }
          currentRow.push(currentField);
          currentField = '';
          if (currentRow.length > 0) {
            rows.push(currentRow);
          }
          currentRow = [];
          i++;
        } else {
          currentField += char;
          i++;
        }
      }
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      if (currentRow.length > 0) {
        rows.push(currentRow);
      }
    }

    if (rows.length < 2) return [];

    const header = rows[0].map(h => h.trim().toLowerCase());
    const frontIdx = header.findIndex(h => ['front', 'hanzi', 'char', 'word', 'c汉字', '汉字'].some(k => h.includes(k)));
    const backIdx = header.findIndex(h => ['back', 'pinyin', 'answer', 'meaning', 'definition', '读'].some(k => h.includes(k)));
    const extraIdx = header.findIndex(h => ['extra', 'notes', '备注', '补充'].some(k => h.includes(k)));

    if (frontIdx === -1 || backIdx === -1) return [];

    const cards: Card[] = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (row.length < 2) continue;

      const front = (row[frontIdx] || '').trim();
      const back = (row[backIdx] || '').trim();
      const extra = extraIdx !== -1 ? (row[extraIdx] || '').trim() : '';

      if (!front && !back) continue;

      const tags: string[] = [];
      if (extra) {
        const commaParts = extra.split(';').map(s => s.trim()).filter(s => s.length > 0);
        tags.push(...commaParts);
      }

      cards.push({
        id: `csv-${r}-${crypto.randomBytes(4).toString('hex')}`,
        deckId: '',
        front,
        back,
        backExtra: extra || undefined,
        tags,
        mediaFiles: [],
      });
    }

    return cards;
  }
}
