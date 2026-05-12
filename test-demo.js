const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

const apkgPath = 'G:/00_MANDARIN/tonePracticeApp/DEV/demo-deck/basic-tones.apkg';
const zip = new AdmZip(apkgPath);

const entry = zip.getEntry('collection.anki2');
const data = entry.getData();
console.log('collection.anki2 size:', data.length);
console.log('Magic:', data.toString('utf8', 0, 15));

const tempPath = path.join(__dirname, 'cachedData', 'temp_demo.anki2');
fs.mkdirSync(path.dirname(tempPath), { recursive: true });
fs.writeFileSync(tempPath, data);

const Database = require('better-sqlite3');
const db = new Database(tempPath);
console.log('DB opened successfully!');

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
