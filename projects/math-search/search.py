"""Find the section cited by a training exercise. Requires Python 3.10+, no downloads."""

import argparse
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[2]
DEV, TEST = {3, 10, 17, 24}, {6, 13, 20, 27}
POOL = 20
FEATURES = ('bm25', 'unigram', 'bigram', 'word', 'cosine')


def clean(text):
    text = re.sub(r'```.*?```', ' ', text, flags=re.S)
    text = re.sub(r'(?:原书)?第\s*\d+(?:[.–—、-]\d+)*\s*[章节目页题]', ' ', text)
    text = re.sub(r'(?<!\d)0\.\d+\s*节', ' ', text)
    text = re.sub(r'[(（]\s*[）)]', '', text)
    return ' '.join(text.split())


def opaque(prefix, text):
    return prefix + sha256(text.encode('utf-8')).hexdigest()[:16]


def load_data():
    book = json.loads((ROOT / 'compact-book.json').read_text(encoding='utf-8'))
    docs, queries = {}, {}
    for chapter in book:
        n = chapter['n']
        sections = []
        for section in chapter['sections']:
            text = clean(section)
            doc = opaque('d', text)
            if not text or doc in docs:
                raise ValueError(f'Empty or duplicate document in chapter {n}')
            docs[doc] = (n, text)
            sections.append(doc)
        path = ROOT / 'practice' / f'{n:02d}.json'
        tasks = json.loads(path.read_text(encoding='utf-8'))['tasks']
        for _, source, stem, *_ in tasks:
            text = clean(stem)
            qid = opaque('q', text)
            if not text or qid in queries or not 1 <= source <= len(sections):
                raise ValueError(f'Invalid source, empty or duplicate query in chapter {n}')
            queries[qid] = (n, text, sections[source - 1])
    return docs, queries


def tokens(text):
    for s in re.findall(r'[\u3400-\u9fff]+|[a-z]+[a-z0-9]*|[α-ω]+',
                        unicodedata.normalize('NFKC', text).lower()):
        if s[0] >= '\u3400':
            yield from s
            for i in range(len(s) - 1):
                yield s[i:i + 2]
        else:
            yield s


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


class Index:
    def __init__(self, docs):
        self.freq = {doc: Counter(tokens(text)) for doc, (_, text) in docs.items()}
        df = Counter(t for freq in self.freq.values() for t in freq)
        self.idf = {t: math.log1p((len(docs) - count + .5) / (count + .5))
                    for t, count in df.items()}
        avg = sum(freq.total() for freq in self.freq.values()) / len(docs)
        self.norm = {doc: 1.2 * (.25 + .75 * freq.total() / avg)
                     for doc, freq in self.freq.items()}
        self.length = {doc: math.sqrt(dot(freq.values(), freq.values()))
                       for doc, freq in self.freq.items()}

    def candidates(self, text, pool):
        q = Counter(t for t in tokens(text) if t in self.idf)
        scores = {}
        for doc in pool:
            f = self.freq[doc]
            scores[doc] = sum(self.idf[t] * 2.2 * f[t] / (f[t] + self.norm[doc])
                              for t in q if t in f)
        ranked = sorted(pool, key=lambda d: (-scores[d], d))[:POOL]
        # IDF-weighted query coverage by term type, plus raw TF cosine.
        groups = [[t for t in q if t[0] >= '\u3400' and len(t) == size] for size in (1, 2)]
        groups.append([t for t in q if t[0] < '\u3400'])
        totals = [sum(self.idf[t] for t in g) for g in groups]
        length = math.sqrt(dot(q.values(), q.values()))
        result = {}
        for doc in ranked:
            f = self.freq[doc]
            coverage = [sum(self.idf[t] for t in g if t in f) / (z or 1)
                        for g, z in zip(groups, totals)]
            cosine = sum(q[t] * f[t] for t in q) / (length * self.length[doc] or 1)
            result[doc] = [scores[doc] / 100, *coverage, cosine]
        return result


def training_pairs(index, docs, queries):
    pool = [doc for doc, (n, _) in docs.items() if n not in DEV | TEST]
    rows, differences = [], []
    for qid, (n, text, pos) in sorted(queries.items()):
        if n in DEV | TEST:
            continue
        candidates = index.candidates(text, pool)
        neg = [d for d in candidates if d != pos][:5]
        # Compute features for the citation even if retrieval missed it.
        positive = index.candidates(text, [pos])[pos]
        for d in neg:
            differences.append([a - b for a, b in zip(positive, candidates[d])])
        rows.append(dict(qid=qid, text=text, positive=pos, negatives=neg))
    return rows, differences


def learn(differences):
    # Batch gradient descent, pairwise logistic loss with L2 regularization.
    weights = [0.] * len(FEATURES)
    for _ in range(150):
        gradient = [0.] * len(weights)
        for delta in differences:
            p = 1 / (1 + math.exp(dot(weights, delta)))
            for k, v in enumerate(delta):
                gradient[k] -= p * v
        weights = [w - .5 * (g / len(differences) + .01 * w)
                   for w, g in zip(weights, gradient)]
    return weights


def external(path, queries, docs):
    rankings = {}
    for line in path.read_text(encoding='utf-8').splitlines():
        row = json.loads(line)
        qid, ranking = row['qid'], row['ranking']
        if (qid not in queries or qid in rankings or not isinstance(ranking, list)
                or len(ranking) != POOL or len(set(ranking)) != POOL
                or not all(doc in docs for doc in ranking)):
            raise ValueError(f'Invalid or duplicate submission row: {qid}')
        rankings[qid] = ranking
    if rankings.keys() != queries.keys():
        raise ValueError('Missing queries in submission')
    return rankings


def evaluate(rankings, queries):
    ranks = []
    for qid, (_, _, pos) in queries.items():
        ranking = rankings[qid]
        ranks.append(1 + ranking.index(pos) if pos in ranking else math.inf)
    n = len(ranks)
    scores = {f'Recall@{k}': sum(rank <= k for rank in ranks) / n for k in (1, 5, 20)}
    scores['MRR@10'] = sum(1 / rank for rank in ranks if rank <= 10) / n
    return {name: round(value, 6) for name, value in scores.items()}


def audit_dev(queries, runs):
    for qid, (n, text, pos) in queries.items():
        ranks = {name: run[qid].index(pos) + 1 if pos in run[qid] else None
                 for name, run in runs.items()}
        yield dict(qid=qid, chapter=n, text=text, positive=pos, ranks=ranks,
                   first={name: run[qid][0] for name, run in runs.items()})


def write_rows(path, rows):
    with path.open('x', encoding='utf-8') as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--split', choices=['dev', 'test'], default='dev')
    parser.add_argument('--out', type=Path, help='new or empty directory for exports')
    parser.add_argument('--submission', type=Path, help='external top-20 rankings JSONL')
    args = parser.parse_args()
    docs, all_queries = load_data()
    held = DEV if args.split == 'dev' else TEST
    queries = {k: row for k, row in sorted(all_queries.items()) if row[0] in held}
    index = Index(docs)
    train, pairs = training_pairs(index, docs, all_queries)
    weights = learn(pairs)
    runs = {'bm25': {}, 'rerank': {}}
    for qid, (_, text, _) in queries.items():
        feats = index.candidates(text, docs)
        runs['bm25'][qid] = list(feats)
        # Stable sort keeps the BM25 order when model scores tie.
        runs['rerank'][qid] = sorted(feats, key=lambda doc: -dot(weights, feats[doc]))
    if args.submission:
        runs['submission'] = external(args.submission, queries, docs)
    report = dict(split=args.split, chapters=sorted(held), docs=len(docs),
                  train_queries=len(train), pairs=len(pairs), eval_queries=len(queries),
                  weights=dict(zip(FEATURES, weights)),
                  weak_label_metrics={name: evaluate(run, queries) for name, run in runs.items()})
    summary = json.dumps(report, ensure_ascii=False, indent=2)
    if args.out:
        out = args.out
        out.mkdir(parents=True, exist_ok=True)
        if any(out.iterdir()):
            parser.error('--out must be a new or empty directory')
        write_rows(out / 'corpus.jsonl', (dict(doc_id=k, text=docs[k][1]) for k in sorted(docs)))
        write_rows(out / 'queries.jsonl', (dict(qid=k, text=t) for k, (_, t, _) in queries.items()))
        write_rows(out / 'train.jsonl', train)
        if args.split == 'dev':
            write_rows(out / 'dev-labels.jsonl', (dict(qid=k, positive=p) for k, (_, _, p) in queries.items()))
            write_rows(out / 'dev-review.jsonl', audit_dev(queries, runs))
        for name, run in runs.items():
            write_rows(out / (name + '.jsonl'), (dict(qid=k, ranking=v) for k, v in run.items()))
        (out / 'report.json').write_text(summary + '\n', encoding='utf-8')
    print(summary)


if __name__ == '__main__':
    main()
