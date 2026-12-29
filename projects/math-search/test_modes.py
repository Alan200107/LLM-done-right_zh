"""Exercise the external submission contract on development questions only."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


class SubmissionModes(unittest.TestCase):
    def test_pool_identity_is_stricter_than_recall(self):
        cli = [sys.executable, '-B', str(Path(__file__).with_name('search.py')), '--split', 'dev']
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            base = root / 'baseline'
            subprocess.run(cli + ['--out', str(base)], check=True, stdout=subprocess.PIPE)

            def rows(name):
                return [json.loads(s) for s in (base / name).read_text(encoding='utf-8').splitlines()]

            rankings = rows('bm25.jsonl')
            submission = root / 'external.jsonl'
            cmd = cli + ['--submission', str(submission)]

            def save():
                submission.write_text(''.join(json.dumps(r) + '\n' for r in rankings), encoding='utf-8')

            def check_mode(mode, changed, strict):
                flags = [] if mode == 'undeclared' else ['--mode', mode]
                report = json.loads(subprocess.check_output(cmd + flags))
                meta = report['submission']
                self.assertEqual(meta['mode'], mode)
                self.assertEqual(meta['changed_pools'], changed)
                self.assertIs(meta['strict_rerank'], strict)
                self.assertEqual(meta['bm25_pool_sha256'] == meta['candidate_pool_sha256'], not changed)
                self.assertEqual(report['paired_dev']['submission']['mode'], mode)
                self.assertEqual(report['paired_dev']['submission']['changed_pools'], changed)
                if not strict:
                    self.assertIn('warning', meta)
                metrics = report['weak_label_metrics']
                self.assertEqual(metrics['bm25']['Recall@20'], metrics['submission']['Recall@20'])

            # File order can change. Compare pools by qid, regardless of rank order.
            rankings.reverse()
            row = rankings[len(rankings) // 2]
            ranking = row['ranking']
            ranking.reverse()
            save()
            check_mode('rerank', 0, True)
            check_mode('undeclared', 0, False)

            # Swap one non-reference document for another, preserving even per-query recall.
            positive = {r['qid']: r['positive'] for r in rows('dev-labels.jsonl')}[row['qid']]
            replacement = next(r['doc_id'] for r in rows('corpus.jsonl')
                               if r['doc_id'] != positive and r['doc_id'] not in ranking)
            slot = -2 if ranking[-1] == positive else -1
            ranking[slot] = replacement
            save()
            out = root / 'rejected'
            error = subprocess.run(cmd + ['--mode', 'rerank', '--out', str(out)],
                                   capture_output=True, text=True)
            self.assertNotEqual(error.returncode, 0)
            self.assertIn(row['qid'], error.stderr)
            self.assertFalse(any(out.glob('*')))
            check_mode('retrieval', 1, False)
            check_mode('undeclared', 1, False)

            # Let a new retriever recover one previously missing source section.
            rankings[:] = rows('bm25.jsonl')
            labels = {r['qid']: r['positive'] for r in rows('dev-labels.jsonl')}
            missed = next(r for r in rankings if labels[r['qid']] not in r['ranking'])
            missed['ranking'][0] = labels[missed['qid']]
            save()
            report = json.loads(subprocess.check_output(cmd + ['--mode', 'retrieval']))
            scope = report['paired_dev']['submission']
            self.assertEqual(scope['changed_pools'], 1)
            self.assertEqual(scope['coverage_at_20']['bm25_hits'], 21)
            self.assertEqual(scope['coverage_at_20']['candidate_hits'], 22)
            self.assertEqual(scope['top1']['wrong_to_correct'], 1)
            self.assertAlmostEqual(scope['mrr10_delta'], 1 / 24, places=9)


if __name__ == '__main__':
    unittest.main()
