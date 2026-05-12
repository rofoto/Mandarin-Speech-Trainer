const AdmZip = require('adm-zip');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const apkgPath = 'G:/00_MANDARIN/Anki_Decks/HSK_3.apkg';
const zip = new AdmZip(apkgPath);

const entry = zip.getEntry('collection.anki21b');
const compressed = entry.getData();
console.log('Compressed size:', compressed.length);
console.log('First 4 bytes hex:', compressed.toString('hex', 0, 4));

const decompressed = zlib.zstdDecompressSync(compressed);
console.log('Decompressed size:', decompressed.length);
console.log('Magic:', decompressed.toString('utf8', 0, 16));

const tempPath = path.join(__dirname, 'cachedData', 'temp_test.anki2');
fs.mkdirSync(path.dirname(tempPath), { recursive: true });
fs.writeFileSync(tempPath, decompressed);
console.log('Written to:', tempPath);

const Database = require('better-sqlite3');
const db = new Database(tempPath);
console.log('DB opened successfully!');

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
console.log('\nTables:', tables.map(t => t.name).join(', '));

const noteCount = db.prepare('SELECT COUNT(*) as cnt FROM notes').get();
const cardCount = db.prepare('SELECT COUNT(*) as cnt FROM cards').get();
console.log('Notes:', noteCount.cnt, 'Cards:', cardCount.cnt);

const models = db.prepare('SELECT id, name FROM models').all();
console.log('\nModels:');
models.forEach(m => console.log('  -', m.id, m.name));

const decks = db.prepare('SELECT id, name FROM decks').all();
console.log('\nDecks:');
decks.forEach(d => console.log('  -', d.id, d.name));

const noteCols = db.prepare('PRAGMA table_info(notes)').all();
console.log('\nNotes columns:');
noteCols.forEach(c => console.log('  -', c.name, c.type));

const cardCols = db.prepare('PRAGMA table_info(cards)').all();
console.log('\nCards columns:');
cardCols.forEach(c => console.log('  -', c.name, c.type));

const notes = db.prepare('SELECT id, flds, tags FROM notes LIMIT 2').all();
console.log('\nSample notes:');
notes.forEach(n => {
  const fields = n.flds.split('\x1f');
  console.log('  Note', n.id, ':', fields.map(f => f.replace(/<[^>]*>/g, '')).join(' | '), '| tags:', n.tags);
});

const cards = db.prepare('SELECT id, nid, ord, did FROM cards LIMIT 5').all();
console.log('\nSample cards:');
cards.forEach(c => console.log('  Card', c.id, 'nid=' + c.nid, 'ord=' + c.ord, 'did=' + c.did));

db.close();
fs.unlinkSync(tempPath);
console.log('\nTemp cleaned up');
