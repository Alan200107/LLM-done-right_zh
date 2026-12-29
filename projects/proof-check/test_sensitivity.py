import unittest
from unittest.mock import patch
from string import ascii_uppercase

import proofcheck as proof
import sensitivity as audit
import surface


class SensitivityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch.object(surface, 'fit', wraps=surface.fit) as fit, \
             patch.object(proof, 'generate', wraps=proof.generate) as make:
            cls.report = audit.audit()
            cls.cases = cls.report['cases']
            fit.assert_called_once()
            if [call.args[0] for call in make.call_args_list] != ['train', 'dev']:
                raise AssertionError('Only train and dev may be generated')

    def test_toy(self):
        rows = [dict(id='a', question='P', steps=['~~P', 'P', '~~P']),
                dict(id='b', question='P', steps=['~P', 'P', '~~P'])]
        labels = {r['id']: audit.gold(r) for r in rows}
        scores = {r['id']: dict(score=.4) for r in rows}
        self.assertEqual(audit.decide(rows, labels, scores)['status'], 'correct')
        self.assertEqual(audit.decide(rows[::-1], labels, scores)['status'], 'wrong')
        self.assertEqual(audit.decide(rows, labels, scores, .5)['status'], 'rejected')
        self.assertEqual(audit.decide(rows, labels, scores, .4)['status'], 'correct')
        self.assertTrue(labels['b']['final_ok'])
        self.assertEqual(labels['b']['first_error'], 1)

    def test_rename(self):
        with self.assertRaises(ValueError):
            audit.rename({'id':'unused'}, 'A'*26)
        inverse = ascii_uppercase[-1]+ascii_uppercase[:-1]
        for row in proof.generate('dev'):
            new = audit.rename(row)
            self.assertEqual(audit.rename(new, inverse), row)
            self.assertEqual(surface.features(new), surface.features(row))
            before, after = audit.gold(row), audit.gold(new)
            self.assertEqual(before['first_error'], after['first_error'])
            self.assertEqual(before['final_ok'], after['final_ok'])
            if before['witness']:
                env = {k.translate(str.maketrans(ascii_uppercase, audit.LETTERS)):v
                       for k,v in before['witness'].items()}
                i = before['first_error']
                chain = [new['question'], *new['steps']]
                self.assertNotEqual(proof.parse(chain[i-1])(env), proof.parse(chain[i])(env))
        self.assertNotIn('qwen_cache', self.cases['rename']['diagnostics'])
        self.assertEqual(self.cases['rename']['diagnostics']['surface']['max_score_delta'],0)

    def test_pairing(self):
        for name, case in self.cases.items():
            self.assertEqual(case['draws'], {'repeat_last':90,'deduplicate':68}.get(name,72))
            for method, r in case['methods'].items():
                old = self.cases['original']['methods'][method]
                m = r['matrix']
                for s in audit.STATES:
                    self.assertEqual(sum(m[s].values()), old[s])
                    self.assertEqual(sum(row[s] for row in m.values()), r[s])
                for diff in r['changed_picks']:
                    group = self.report['original_ids'][diff['question']]
                    self.assertIn(diff['before'], group)
                    self.assertIn(diff['after'], group)
            self.assertEqual(case['methods']['surface']['correct'],9)
            self.assertEqual(case['methods']['surface@0.5']['rejected'],18)
            m = case['threshold_effect']['surface']
            self.assertEqual((m['wrong']['rejected'],m['correct']['rejected']), (9,9))
            for method,d in case['diagnostics'].items():
                self.assertEqual((d['hits'], d['bad_hits'], d['right_end_hits']),
                                 (33,26,12) if method == 'surface' else (46,30,14))
                self.assertEqual((d['changed_labels'],d['fixed'],d['broken']),(0,0,0))
        self.assertEqual(self.cases['deduplicate']['diagnostics']['surface']['draw_hits'],31)
        self.assertEqual(self.cases['repeat_last']['diagnostics']['qwen_cache']['draw_hits'],60)

    def test_changes(self):
        for method, variant, wanted in [('vote','reverse',(9,8,4)), ('vote','repeat_last',(4,0,1)),
                                        ('vote','deduplicate',(6,1,0)), ('qwen_cache','reverse',(11,6,3)),
                                        ('surface','reverse',(9,0,0))]:
            r = self.cases[variant]['methods'][method]
            m = r['matrix']
            self.assertEqual((r['correct'],m['wrong']['correct'],m['correct']['wrong']), wanted)
        changed = self.cases['reverse']['methods']['qwen_cache']['changed_picks']
        self.assertEqual(len(changed),15)
        pick = next(r for r in changed if r['question']==2)
        ids = self.report['original_ids'][2]
        self.assertEqual((pick['before'],pick['after']),(ids[0],ids[3]))
        self.assertTrue(all(r['question'] in (3,9,15,16)
                            for r in self.cases['deduplicate']['methods']['vote']['changed_picks']))
