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


def external(path, queries, docs, *, mode='undeclared', baseline=None):
    """Validate IDs for all submissions. Strict reranking may only permute each pool."""
    if mode not in ('undeclared', 'retrieval', 'rerank'):
        raise ValueError(f'Unknown submission mode: {mode}')
    if mode == 'rerank' and (baseline is None or baseline.keys() != queries.keys()):
        raise ValueError('Strict rerank requires the BM25 baseline for every query')
    rankings = {}
    for i, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        row = json.loads(line)
        if not isinstance(row, dict) or not isinstance(row.get('qid'), str) or 'ranking' not in row:
            raise ValueError(f'Invalid submission row {i}: expected qid and ranking')
        qid, ranking = row['qid'], row['ranking']
        if (qid not in queries or qid in rankings or not isinstance(ranking, list)
                or len(ranking) != POOL or not all(isinstance(doc, str) and doc in docs for doc in ranking)
                or len(set(ranking)) != POOL):
            raise ValueError(f'Invalid or duplicate submission row: {qid}')
        if mode == 'rerank' and set(ranking) != set(baseline[qid]):
            raise ValueError(f'{qid}: rerank 必须使用本题 BM25 前 {POOL} 篇原文档，只能调整顺序')
        rankings[qid] = ranking
    if rankings.keys() != queries.keys():
        raise ValueError('Missing queries in submission')
    return rankings


def pool_metadata(before, after, mode):
    """Use sorted IDs to identify the pools independently of row and candidate order."""
    def digest(run):
        rows = [(qid, sorted(run[qid])) for qid in sorted(run)]
        return sha256(json.dumps(rows, separators=(',', ':')).encode()).hexdigest()

    changed = sum(set(before[qid]) != set(after[qid]) for qid in before)
    if mode == 'rerank' and changed:
        raise ValueError('Cannot label a changed candidate pool as reranking')
    return dict(mode=mode, changed_pools=changed, strict_rerank=mode == 'rerank',
                bm25_pool_sha256=digest(before), candidate_pool_sha256=digest(after))


def rr10(rank):
    return 1 / rank if rank is not None and 1 <= rank <= 10 else 0.0


def evaluate(rankings, queries):
    ranks = []
    for qid, (_, _, pos) in queries.items():
        ranking = rankings[qid]
        ranks.append(1 + ranking.index(pos) if pos in ranking else math.inf)
    n = len(ranks)
    scores = {f'Recall@{k}': sum(rank <= k for rank in ranks) / n for k in (1, 5, 20)}
    scores['MRR@10'] = math.fsum(map(rr10, ranks)) / n
    return {name: round(value, 6) for name, value in scores.items()}


def audit_dev(queries, runs):
    for qid, (n, text, pos) in queries.items():
        ranks = {name: run[qid].index(pos) + 1 if pos in run[qid] else None
                 for name, run in runs.items()}
        yield dict(qid=qid, chapter=n, text=text, positive=pos, ranks=ranks,
                   first={name: run[qid][0] for name, run in runs.items()})


def paired_rows(queries, runs, modes):
    for row in audit_dev(queries, runs):
        qid = row['qid']
        left = row['ranks']['bm25']
        for name, mode in modes.items():
            right = row['ranks'][name]
            change = ('wrong_to_correct' if left != 1 and right == 1 else
                      'correct_to_wrong' if left == 1 and right != 1 else 'unchanged')
            yield dict(qid=qid, chapter=row['chapter'], method=name, mode=mode,
                       pool_changed=set(runs['bm25'][qid]) != set(runs[name][qid]),
                       bm25_rank=left, candidate_rank=right, top1=change,
                       rr10_delta=rr10(right) - rr10(left))


def summarize_pairs(rows):
    counts = Counter(row['top1'] for row in rows)
    both = sum(row['bm25_rank'] == row['candidate_rank'] == 1 for row in rows)
    n = len(rows)
    before = sum(row['bm25_rank'] is not None for row in rows)
    after = sum(row['candidate_rank'] is not None for row in rows)
    return dict(queries=n, changed_pools=sum(row['pool_changed'] for row in rows),
                top1=dict(wrong_to_correct=counts['wrong_to_correct'],
                          correct_to_wrong=counts['correct_to_wrong'],
                          unchanged=counts['unchanged'], both_hit=both,
                          both_miss=counts['unchanged'] - both),
                coverage_at_20=dict(bm25_hits=before, candidate_hits=after,
                                    bm25_top1_ceiling=round(before / n, 6),
                                    candidate_top1_ceiling=round(after / n, 6)),
                mrr10_delta=round(math.fsum(row['rr10_delta'] for row in rows) / n, 9))


def paired_report(rows, modes):
    results = {}
    for name, mode in modes.items():
        method = [r for r in rows if r['method'] == name]
        groups = sorted({r['chapter'] for r in method})
        results[name] = dict(mode=mode, **summarize_pairs(method),
                             by_chapter={str(c): summarize_pairs([r for r in method if r['chapter'] == c])
                                         for c in groups})
    return results


def write_rows(path, rows):
    with path.open('x', encoding='utf-8') as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--split', choices=['dev', 'test'], default='dev')
    parser.add_argument('--out', type=Path, help='new or empty directory for exports')
    parser.add_argument('--submission', type=Path, help='external top-20 rankings JSONL')
    parser.add_argument('--mode', '--submission-mode', choices=['rerank', 'retrieval'],
                        help='rerank freezes each BM25 pool; retrieval permits new documents')
    args = parser.parse_args()
    if args.mode and not args.submission:
        parser.error('--mode requires --submission')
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
    modes = {'rerank': 'rerank'}
    if args.submission:
        modes['submission'] = args.mode or 'undeclared'
        try:
            runs['submission'] = external(args.submission, queries, docs, mode=modes['submission'],
                                          baseline=runs['bm25'])
        except (ValueError, OSError) as error:
            parser.error(str(error))
    report = dict(split=args.split, chapters=sorted(held), docs=len(docs),
                  train_queries=len(train), pairs=len(pairs), eval_queries=len(queries),
                  weights=dict(zip(FEATURES, weights)),
                  weak_label_metrics={name: evaluate(run, queries) for name, run in runs.items()})
    if args.submission:
        info = pool_metadata(runs['bm25'], runs['submission'], modes['submission'])
        if not info['strict_rerank']:
            kind = '未声明提交类型。' if not args.mode else '检索系统比较。'
            info['warning'] = kind + '不可将指标差归因于纯重排。'
        report['submission'] = info
    if args.split == 'dev':
        paired = list(paired_rows(queries, runs, modes))
        report['paired_dev'] = paired_report(paired, modes)
        report['paired_dev_note'] = (
            '同题配对，变化方向为新方案减 BM25。错与对只表示首位是否命中参考小节，'
            '弱标签不代表唯一充分证据。各自池内的首位命中率上界为对应的 Recall@20。'
            f'同章题目可能相关，仅 {len(held)} 个章节簇，按章观察，不能把各题当作独立样本推断显著性。')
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
            write_rows(out / 'dev-pairs.jsonl', paired)
        for name, run in runs.items():
            write_rows(out / (name + '.jsonl'), (dict(qid=k, ranking=v) for k, v in run.items()))
        (out / 'report.json').write_text(summary + '\n', encoding='utf-8')
    print(summary)


if __name__ == '__main__':
    main()
