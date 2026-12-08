// Text normalization for search. It must give the same result as normalize()
// in scripts/ideas_lib.py, because the search text in index.json is built there.

const MARKS = /[֑-ׇ׳״]/g;
const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const PREFIXES = 'הובלמשכ';

export function normalize(text) {
  return String(text).replace(MARKS, '').toLowerCase().replace(/[ךםןףץ]/g, (ch) => FINALS[ch]);
}

export function tokens(text) {
  return normalize(text).match(/[0-9a-zא-ת]+/g) || [];
}

/** "בספרייה" also finds "ספרייה": each query word is tried with and without its prefix letters. */
export function variants(word) {
  const out = [word];
  let w = word;
  while (w.length > 3 && /[א-ת]/.test(w[0]) && PREFIXES.includes(w[0])) {
    w = w.slice(1);
    out.push(w);
  }
  return out;
}

/** Two spellings of one tag get the same key. It must match tag_key() in scripts/ideas_lib.py. */
export function tagKey(text) {
  // The split comes first: normalize() removes the maqaf together with the niqqud.
  return normalize(String(text).replace(/[\s\-\u05be\u2010-\u2015_]+/g, ' ')).replace(/["']/g, '').replace(/ +/g, ' ').trim();
}
