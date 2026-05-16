import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

export interface Deck {
  id: string;
  name: string;
  cardCount: number;
}

export interface Card {
  id: string;
  hanzi: string;
  back: string;
}

export async function importFromFile(filePath: string) {
  const result = await Filesystem.readFile({ path: filePath, encoding: Encoding.UTF8 });
  const text = typeof result.data === 'string' ? result.data : new TextDecoder().decode(result.data as unknown as ArrayBuffer);
  return parseCSV(text);
}

export function parseCSV(text: string): Deck {
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length < 2) {
    throw new Error('CSV must have a header row and at least one data row');
  }

  const header = lines[0].split(',').map(h => h.trim());
  const hanziIdx = header.findIndex(h => h.toLowerCase().includes('hanzi') || h.toLowerCase().includes('char'));
  const backIdx = header.findIndex(h => h.toLowerCase().includes('pinyin') || h.toLowerCase().includes('answer') || h.toLowerCase().includes('back'));

  if (hanziIdx === -1) throw new Error('CSV must have a column for Hanzi characters');

  const deckId = `deck-${Date.now()}`;
  const cards: Card[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim());
    if (cols.length <= Math.max(hanziIdx, backIdx)) continue;

    cards.push({
      id: `${deckId}-card-${i}`,
      hanzi: cols[hanziIdx] || '',
      back: backIdx !== -1 ? cols[backIdx] : '',
    });
  }

  return {
    id: deckId,
    name: 'Imported Deck',
    cardCount: cards.length,
  };
}

export async function saveDeck(deck: Deck, cards: Card[]) {
  const deckDir = `decks/${deck.id}`;
      await Filesystem.mkdir({
        path: deckDir,
        directory: Directory.Data,
        recursive: true,
      });

  const cardsData = JSON.stringify(cards, null, 2);
  await Filesystem.writeFile({
    path: `${deckDir}/cards.json`,
    data: cardsData,
    directory: Directory.Data,
    encoding: Encoding.UTF8,
  });

  const deckListPath = 'decks/deck-list.json';
  let deckList: Deck[] = [];
  try {
    const existing = await Filesystem.readFile({ path: deckListPath, directory: Directory.Data, encoding: Encoding.UTF8 });
    deckList = JSON.parse(typeof existing.data === 'string' ? existing.data : new TextDecoder().decode(existing.data as unknown as ArrayBuffer));
  } catch {
    // File doesn't exist yet, use empty array
  }

  if (!deckList.find(d => d.id === deck.id)) {
    deckList.push(deck);
    await Filesystem.writeFile({
      path: deckListPath,
      data: JSON.stringify(deckList, null, 2),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
  }
}

export async function listDecks(): Promise<Deck[]> {
  try {
    const result = await Filesystem.readdir({ path: 'decks', directory: Directory.Data });
    if (!result.files || result.files.length === 0) return [];

    const deckListPath = 'decks/deck-list.json';
    const existing = await Filesystem.readFile({ path: deckListPath, directory: Directory.Data, encoding: Encoding.UTF8 });
    return JSON.parse(typeof existing.data === 'string' ? existing.data : new TextDecoder().decode(existing.data as unknown as ArrayBuffer));
  } catch {
    return [];
  }
}

export async function getDeckCards(deckId: string): Promise<Card[]> {
  try {
    const result = await Filesystem.readFile({
      path: `decks/${deckId}/cards.json`,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    return JSON.parse(typeof result.data === 'string' ? result.data : new TextDecoder().decode(result.data as unknown as ArrayBuffer));
  } catch {
    return [];
  }
}

export async function getSeqCards(deckId: string): Promise<Card[]> {
  return getDeckCards(deckId);
}

export async function deleteDeck(deckId: string): Promise<boolean> {
  try {
    await Filesystem.deleteFile({
      path: `decks/${deckId}`,
      directory: Directory.Data,
    });

    const deckListPath = 'decks/deck-list.json';
    const existing = await Filesystem.readFile({ path: deckListPath, directory: Directory.Data, encoding: Encoding.UTF8 });
    let deckList: Deck[] = JSON.parse(typeof existing.data === 'string' ? existing.data : new TextDecoder().decode(existing.data as unknown as ArrayBuffer));
    deckList = deckList.filter(d => d.id !== deckId);
    await Filesystem.writeFile({
      path: deckListPath,
      data: JSON.stringify(deckList, null, 2),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });

    return true;
  } catch {
    return false;
  }
}
