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

    // Parse Anki DB - in production use better-sqlite3
    const cards: Card[] = [];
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
}
