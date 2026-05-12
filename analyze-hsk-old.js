const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

const zip = new AdmZip('G:/00_MANDARIN/Anki_Decks/HSK_3.apkg');
const entry = zip.getEntry('collection.anki2');
const data = entry.getData();

console.log('HSK collection.anki2 size:', data.length);
console.log('First 4 bytes hex:', data.toString('hex', 0, 4));
console.log('First 4 bytes ascii:', data.toString('utf8', 0, 4));

// Check if it's raw SQLite or Anki2 package format
if (data.toString('utf8', 0, 15) === 'SQLite format 3') {
  console.log('This is raw SQLite!');
} else {
  console.log('This is Anki2 package format. Parsing header...');
  
  let offset = 4;
  const version = data.readUInt8(offset);
  console.log('Version:', version);
  offset++;
  
  console.log('\nParsing strings:');
  while (offset < data.length - 4) {
    const len = data.readUInt8(offset);
    offset++;
    if (len === 0) {
      console.log('  [empty]');
      continue;
    }
    const str = data.toString('utf8', offset, offset + len);
    console.log(`  [len=${len}] "${str}"`);
    offset += len;
    if (offset < data.length && data.readUInt8(offset) === 0x1c) offset++;
    else break;
  }
  
  console.log('\nSQLite starts at offset:', offset);
  console.log('SQLite magic:', data.toString('utf8', offset, offset + 15));
  
  const sqliteData = data.slice(offset);
  const outPath = path.join(__dirname, 'cachedData', 'hsk_old_sqlite.db');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, sqliteData);
  
  const Database = require('better-sqlite3');
  const db = new Database(outPath);
  console.log('DB opened!');
  
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
  console.log('Tables:', tables.map(t => t.name).join(', '));
  
  const noteCount = db.prepare('SELECT COUNT(*) as cnt FROM notes').get();
  const cardCount = db.prepare('SELECT COUNT(*) as cnt FROM cards').get();
  console.log('Notes:', noteCount.cnt, 'Cards:', cardCount.cnt);
  
  db.close();
}
