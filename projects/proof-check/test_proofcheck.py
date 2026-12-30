import unittest
from collections import Counter

from surface import fit, predict, features
from proofcheck import TEMPLATES, evaluate, generate, judge


def row(uid, steps, question="P & Q"):
    return {"id": uid, "question": question, "steps": steps}


class VerifierTests(unittest.TestCase):
    def test_equivalence_and_precedence(self):
        self.assertEqual(judge("~P | Q & R", ["(Q & R) | ~P", "~(P & ~(Q & R))"]),
                         {"first_error": 0, "witness": None, "final_ok": True})

    def test_wrong_step_then_recovery(self):
        answer = judge("P & Q", ["Q & P", "P | Q", "~~P & Q"])
        self.assertEqual(answer["first_error"], 2)
        self.assertTrue(answer["final_ok"])
        witness = answer["witness"]
        self.assertNotEqual(witness["P"], witness["Q"])

    def test_invalid_data(self):
        for steps in ([], ["R"], ["P(Q)"], ["P & Q)"], ["Q" * 200], ["PQ"]):
            with self.assertRaises(ValueError):
                judge("P & Q", steps)
        with self.assertRaises(ValueError):
            evaluate([row("a", ["(P & Q)", "P & Q"])])

    def test_splits(self):
        seen_questions = set()
        seen_ids = set()
        for split, templates in TEMPLATES.items():
            rows = generate(split)
            self.assertEqual(rows, generate(split))
            self.assertEqual(len(rows), len(templates) * 6 * 4)
            counts = Counter(r["question"] for r in rows)
            self.assertEqual(set(counts.values()), {4})
            self.assertFalse(seen_questions.intersection(counts))
            seen_questions.update(counts)
            for r in rows:
                self.assertEqual(set(r), {"id", "question", "steps"})
                self.assertNotIn(r["id"], seen_ids)
                seen_ids.add(r["id"])
            result = evaluate(rows)
            self.assertEqual(result["solvable"], len(templates) * 5)
            self.assertEqual(result["right_end_wrong_chain"], len(templates) * 10)
            self.assertEqual(result["oracle"]["delivery_rate"], result["coverage"])

    def test_duplicate_vote_and_rejection(self):
        rows = [row("a", ["Q & P"]), row("b", ["P | Q"]), row("c", ["P | Q"]),
                row("d", ["P & Q"], "P | Q")]
        preds = [{"id": r["id"], "score": 0.6 if r["id"] == "a" else 0.2,
                  "first_error": int(r["id"] != "a")} for r in reversed(rows)]
        result = evaluate(rows, preds, 0.6)
        self.assertEqual(result["first"]["correct"], 1)
        self.assertEqual(result["vote"]["correct"], 0)
        self.assertEqual(result["selective"]["correct"], 1)
        self.assertEqual(result["selective"]["rejected"], 1)
        self.assertEqual(result["first_error_on_bad"], 1)
        self.assertAlmostEqual(result["brier"], 0.07)
        self.assertIsNone(evaluate(rows, preds, 0.7)["selective"]["accepted_precision"])

    def test_supervised_control(self):
        train = generate("train")
        labels = [dict(id=r["id"], **judge(r["question"], r["steps"])) for r in train]
        weights = fit(train, labels, epochs=2)
        rows = generate("dev")
        sample = rows[0]
        self.assertEqual(features(sample), features(dict(sample, id="changed")))
        result = evaluate(rows, list(predict(weights, rows)))
        self.assertTrue(0 < result["brier"] < 1)

    def test_classifier_rejects_invalid_training_labels(self):
        sample = [row("a", ["Q & P", "P | Q", "P & Q"])]
        for label in (-1, 4, "2", 2.5, True, None):
            with self.subTest(label=label), self.assertRaisesRegex(ValueError, "first_error"):
                fit(sample, [{"id": "a", "first_error": label}], epochs=1)
        with self.assertRaisesRegex(ValueError, "first_error"):
            fit(sample, [{"id": "a"}], epochs=1)

    def test_bad_scores_must_not_shrink_denominator(self):
        rows = [row("a", ["Q & P"])]
        p = {"id": "a", "score": 0.6, "first_error": 0}
        for scores in ([], [p, p], [dict(p, id="b")], [dict(p, score=float("nan"))],
                       [dict(p, first_error=2)], [dict(p, first_error=True)]):
            with self.assertRaises(ValueError):
                evaluate(rows, scores)


if __name__ == "__main__":
    unittest.main()
