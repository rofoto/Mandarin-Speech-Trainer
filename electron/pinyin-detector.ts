import { pinyin } from 'pinyin-pro';

const TONE_MARK_MAP: Record<string, number> = {
  'ā': 1, 'á': 2, 'ǎ': 3, 'à': 4,
  'ē': 1, 'é': 2, 'ě': 3, 'è': 4,
  'ī': 1, 'í': 2, 'ǐ': 3, 'ì': 4,
  'ō': 1, 'ó': 2, 'ǒ': 3, 'ò': 4,
  'ū': 1, 'ú': 2, 'ǔ': 3, 'ù': 4,
  'ǖ': 1, 'ǘ': 2, 'ǚ': 3, 'ǜ': 4,
};

export function extractTones(text: string): number[] {
  const cleaned = text.replace(/[^\p{L}\p{N}\p{Mn}\p{Mc}\p{Me}]/gu, '').trim();
  const pinyins = pinyin(cleaned, { toneType: 'symbol', v: true, toneSandhi: false });
  const tones: number[] = [];
  for (const p of pinyins) {
    for (const char of p) {
      const tone = TONE_MARK_MAP[char];
      if (tone) tones.push(tone);
    }
  }
  return tones;
}

export function textToPinyin(text: string): string {
  const cleaned = text.replace(/[^\p{L}\p{N}\p{Mn}\p{Mc}\p{Me}]/gu, '').trim();
  return pinyin(cleaned, { toneType: 'symbol', v: true, toneSandhi: false });
}
