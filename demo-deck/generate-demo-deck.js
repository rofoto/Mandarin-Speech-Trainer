// Generate the demo deck - run with Node.js
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

function createDemoDeck() {
  const zip = new AdmZip();

  const demoCards = [
    { front: '\u5988', back: 'm\u0101', backExtra: 'mother (of)' },
    { front: '\u9ebb', back: 'm\u00e1', backExtra: 'hemp' },
    { front: '\u9a6c', back: 'm\u01ce', backExtra: 'horse' },
    { front: '\u9a82', back: 'm\u00e0', backExtra: 'to scold' },
    { front: '\u516b', back: 'b\u0101', backExtra: 'eight' },
    { front: '\u62d4', back: 'b\u00e1', backExtra: 'to pull out' },
    { front: '\u628a', back: 'b\u01ce', backExtra: 'classifier / to hold' },
    { front: '\u7238', back: 'b\u00e0', backExtra: 'father' },
    { front: '\u8863', back: 'y\u012b', backExtra: 'clothing' },
    { front: '\u7259', back: 'y\u00e1', backExtra: 'tooth' },
    { front: '\u773c', back: 'y\u01cen', backExtra: 'eye' },
    { front: '\u71d5', back: 'y\u00e0n', backExtra: 'swallow (bird)' },
    { front: '\u5929', back: 'ti\u0101n', backExtra: 'sky / day' },
    { front: '\u7530', back: 'ti\u00e1n', backExtra: 'field' },
    { front: '\u70b9', back: 'di\u01cen', backExtra: 'point / dot' },
    { front: '\u7535', back: 'di\u00e0n', backExtra: 'electricity' },
    { front: '\u9ad8', back: 'g\u0101o', backExtra: 'tall / high' },
    { front: '\u7cd5', back: 'g\u0101o', backExtra: 'cake / pastry' },
    { front: '\u597d', back: 'h\u01ceo', backExtra: 'good' },
    { front: '\u53f7', back: 'h\u00e0o', backExtra: 'number / mark' },
  ];

  // Create minimal collection.anki2
  let data = 'ANKI2\x00\x01\x00\x00';
  data += '\x1cDemo - All 4 Tones\x1c';

  demoCards.forEach((card, i) => {
    const noteId = 1000 + i;
    const cardId = 2000 + i;
    data += `\x1c${noteId}\x1c1\x1c${card.front}\x1c${card.back}\x1c`;
    data += `\x1c${cardId}\x1c${noteId}\x1c1\x1c0\x1c0\x1c0\x1c0\x1c0\x1c`;
  });

  zip.addFile('collection.anki2', Buffer.from(data));
  zip.addFile('media', Buffer.from(''));

  const outputPath = path.join(__dirname, 'basic-tones.apkg');
  zip.writeZip(outputPath);

  console.log(`Demo deck created: ${outputPath}`);
  console.log(`${demoCards.length} cards covering all 4 tones`);
}

createDemoDeck();
