import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import search


class RetrievalTests(unittest.TestCase):
    def test_clean_and_terms(self):
        text = "第 12 章 第 8–9 页 0.15 节 中文 BM25\n```\nraise ValueError()\n```"
        self.assertEqual(search.clean(text), '中文 BM25')
        self.assertEqual(list(search.tokens("中文 BM25")), ['中', '文', '中文', 'bm25'])

    def test_equal_length_bm25(self):
        docs = {'b': (1, '甲'), 'a': (2, '乙')}
        index = search.Index(docs)
        feats = index.candidates('甲甲甲', docs)
        self.assertAlmostEqual(feats['b'][0] * 100, math.log(2))
        self.assertEqual(list(feats), ['b', 'a'])
        self.assertEqual(list(index.candidates('未知', docs)), ['a', 'b'])

    def test_split_and_negatives(self):
        docs, queries = search.load_data()
        self.assertFalse(search.DEV & search.TEST)
        self.assertEqual((len(docs), len(queries)), (168, 168))
        train, pairs = search.training_pairs(search.Index(docs), docs, queries)
        self.assertEqual((len(train), len(pairs)), (120, 600))
        for row in train:
            n, _, pos = queries[row['qid']]
            self.assertNotIn(n, search.DEV | search.TEST)
            self.assertEqual(n, docs[pos][0])
            self.assertEqual(row['positive'], pos)
            self.assertNotIn(pos, row['negatives'])
            self.assertEqual(len(set(row['negatives'])), 5)
            self.assertTrue(all(docs[d][0] not in search.DEV | search.TEST for d in row['negatives']))

    def test_pairwise_gradient(self):
        delta = [1, -2, 0, 0, 0]
        self.assertGreater(search.dot(search.learn([delta]), delta), 0)

    def test_cutoffs(self):
        queries = {k: (1, '', k) for k in [1, 5, 10, 11, 20, 21]}
        runs = {k: list(range(1, 21)) for k in queries}
        self.assertEqual(search.evaluate(runs, queries), {
            'Recall@1': round(1 / 6, 6), 'Recall@5': round(2 / 6, 6),
            'Recall@20': round(5 / 6, 6), 'MRR@10': round((1 + 1/5 + 1/10) / 6, 6)})

    def test_bad_submissions(self):
        docs = [str(i) for i in range(20)]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'pred.jsonl'
            good = dict(qid='x', ranking=docs)
            for rows in [[], [good, good], [dict(good, qid='z')],
                         [dict(good, ranking=docs[:-1])], [dict(good, ranking=['0']*20)],
                         [dict(good, ranking=[*docs[:-1], '999'])], [None], [{}],
                         [dict(good, ranking=[*docs[:-1], []])]]:
                path.write_text('\n'.join(map(json.dumps, rows)), encoding='utf-8')
                with self.assertRaises(ValueError):
                    search.external(path, {'x': None}, docs)

    def test_export_and_score(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            cmd = [sys.executable, '-B', search.__file__, '--split', 'dev']
            run = lambda flags: json.loads(subprocess.check_output(cmd + flags))
            report = run(['--out', tmp])
            original = report['weak_label_metrics']
            pairs = report['paired_dev']['rerank']
            self.assertEqual(pairs['top1'], dict(wrong_to_correct=1, correct_to_wrong=1,
                                                unchanged=22, both_hit=9, both_miss=13))
            self.assertEqual(pairs['changed_pools'], 0)
            self.assertEqual(pairs['coverage_at_20']['bm25_hits'], 21)
            self.assertEqual(pairs['coverage_at_20']['candidate_top1_ceiling'], 0.875)
            self.assertAlmostEqual(pairs['mrr10_delta'], 19/2016, places=9)
            for chapter, delta in {'3':0, '10':9/40, '17':-49/360, '24':-43/840}.items():
                group = pairs['by_chapter'][chapter]
                self.assertEqual(group['queries'], 6)
                self.assertAlmostEqual(group['mrr10_delta'], delta, places=9)
            result = run(['--submission', str(out / 'bm25.jsonl')])['weak_label_metrics']
            self.assertEqual(result['submission'], original['bm25'])
            self.assertEqual(original['bm25']['Recall@20'], original['rerank']['Recall@20'])
            def rows(name):
                return [json.loads(line) for line in (out / name).read_text(encoding='utf-8').splitlines()]
            self.assertTrue(all(set(r) == {'qid', 'text'} for r in rows('queries.jsonl')))
            self.assertTrue(all(set(r) == {'doc_id', 'text'} for r in rows('corpus.jsonl')))
            self.assertEqual(len(rows('dev-review.jsonl')), 24)
            changes = rows('dev-pairs.jsonl')
            self.assertEqual(len(changes), 24)
            self.assertAlmostEqual(math.fsum(r['rr10_delta'] for r in changes)/24, 19/2016)
            self.assertEqual({r['qid'] for r in changes}, {r['qid'] for r in rows('queries.jsonl')})
            for before, after in zip(rows('bm25.jsonl'), rows('rerank.jsonl'), strict=True):
                self.assertEqual(before['qid'], after['qid'])
                self.assertEqual(set(before['ranking']), set(after['ranking']))


if __name__ == '__main__':
    unittest.main()
