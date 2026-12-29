'use strict';
// Keep token boundaries and weights in sync with math-search/search.py.
// Only the body text participates in ranking. Links and titles are for display.
const liveSearch = (() => {
  function* tokens(text) {
    const words = text.normalize('NFKC').toLowerCase().match(/[\u3400-\u9fff]+|[a-z]+[a-z0-9]*|[α-ω]+/g);
    for (const word of words || []) {
      if (word[0] < '\u3400') {
        yield word;
        continue;
      }
      yield* word;
      for (let i = 1; i < word.length; i++) yield word.slice(i - 1, i + 1);
    }
  }

  const idf = new Map();
  let total = 0;
  const index = searchDocs.map(doc => {
    const freq = new Map();
    let size = 0;
    for (const t of tokens(doc.text)) {
      freq.set(t, (freq.get(t) || 0) + 1);
      size++;
    }
    for (const t of freq.keys()) idf.set(t, (idf.get(t) || 0) + 1);
    total += size;
    return {doc, freq, size};
  });
  const average = total / index.length;
  for (const [t, df] of idf) idf.set(t, Math.log1p((index.length - df + .5) / (df + .5)));

  return function search(query, count = 5) {
    const terms = new Set();
    for (const t of tokens(query)) if (idf.has(t)) terms.add(t);
    if (!terms.size || !Number.isInteger(count) || count <= 0) return [];
    const hits = [];
    for (const {doc, freq, size} of index) {
      const norm = 1.2 * (.25 + .75 * size / average);
      let score = 0;
      for (const t of terms) {
        const f = freq.get(t);
        if (f) score += idf.get(t) * 2.2 * f / (f + norm);
      }
      if (score > 0) hits.push({...doc, score});
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, count);
  };
})();
