const fs = require('fs');
const path = require('path');

// Read the demo deck's collection.anki2
const AdmZip = require('adm-zip');
const zip = new AdmZip('G:/00_MANDARIN/tonePracticeApp/DEV/demo-deck/basic-tones.apkg');
const entry = zip.getEntry('collection.anki2');
const data = entry.getData();

console.log('Total size:', data.length);
console.log('First 4 bytes hex:', data.toString('hex', 0, 4));
console.log('First 4 bytes ascii:', data.toString('utf8', 0, 4));

// Parse the Anki2 header format
// Format: magic (4 bytes) + version (1 byte) + length-prefixed strings separated by 0x1c
let offset = 4;
const version = data.readUInt8(offset);
offset += 1;
console.log('\nVersion byte:', version);

console.log('\nParsing length-prefixed strings:');
while (offset < data.length - 4) {
  const len = data.readUInt8(offset);
  offset += 1;
  if (len === 0) {
    console.log('  Empty string (len=0)');
    continue;
  }
  if (offset + len > data.length) {
    console.log('  Remaining bytes (not a string):', data.slice(offset, offset + Math.min(20, data.length - offset)).toString('hex'));
    break;
  }
  const str = data.toString('utf8', offset, offset + len);
  console.log(`  [len=${len}] "${str}"`);
  offset += len;
  
  // Check if next byte is 0x1c (separator) or 0x00 (end)
  if (offset < data.length) {
    const nextByte = data.readUInt8(offset);
    console.log(`    Next byte: 0x${nextByte.toString(16)} (${nextByte === 0x1c ? 'separator' : nextByte === 0x00 ? 'null' : 'other'})`);
    if (nextByte === 0x1c) offset += 1; // skip separator
    else if (nextByte === 0x00) {
      offset += 1;
      break; // end of strings
    }
  }
}

console.log('\nSQLite data starts at offset:', offset);
console.log('SQLite magic at that offset:', data.toString('utf8', offset, offset + 15));
console.log('Remaining bytes:', data.length - offset);

// Write the SQLite portion to a file
const sqliteData = data.slice(offset);
const outPath = path.join(__dirname, 'cachedData', 'demo_sqlite.db');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, sqliteData);
console.log('SQLite data written to:', outPath);

// Now try to open it with better-sqlite3
const Database = require('better-sqlite3');
try {
  const db = new Database(outPath);
  console.log('\nDB opened successfully!');
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
  console.log('Tables:', tables.map(t => t.name).join(', '));
  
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
  
  const notes = db.prepare('SELECT id, flds, tags FROM notes LIMIT 3').all();
  console.log('\nSample notes:');
  notes.forEach(n => {
    const fields = n.flds.split('\x1f');
    console.log('  Note', n.id, ':', fields.map(f => f.replace(/<[^>]*>/g, '')).join(' | '), '| tags:', n.tags);
  });
  
  const cards = db.prepare('SELECT id, nid, ord, did FROM cards LIMIT 5').all();
  console.log('\nSample cards:');
  cards.forEach(c => console.log('  Card', c.id, 'nid=' + c.nid, 'ord=' + c.ord, 'did=' + c.did));
  
  db.close();
} catch (err) {
  console.log('\nDB open failed:', err.message);
}
