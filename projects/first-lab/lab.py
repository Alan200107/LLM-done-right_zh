"""在本目录依次运行 python3 -B lab.py check、check-torch、run。"""
import argparse
import importlib
import json
import re
import unittest

import frozen


class PythonChecks(unittest.TestCase):
    def validate(self, question, steps, result):
        index, witness = result
        gold = frozen.judge(question, steps)
        self.assertIs(type(index), int)
        self.assertEqual(index, gold["first_error"], (question, steps))
        if index == 0:
            self.assertIsNone(witness)
            return
        self.assertIsInstance(witness, dict)
        self.assertEqual(set(witness), set(re.findall("[A-Z]", question)))
        self.assertTrue(all(bit in (0, 1) for bit in witness.values()))
        chain = [question, *steps]
        self.assertNotEqual(frozen.parse(chain[index - 1])(witness),
                            frozen.parse(chain[index])(witness), "所报赋值不能推翻这一步")

    def test_1_verify(self):
        # P=0 时最早在第 2 步不等，P=1 时第 1 步已错。
        question, steps = "P", ["P & ~P", "~P", "P"]
        self.validate(question, steps, solution.verify(question, steps))
        for row in frozen.rows("train"):
            q, s = row["question"], row["steps"]
            self.validate(q, s, solution.verify(q, s))
        for q, s in [("P", ["P"]), ("P", ["P", "P", "Q"]),
                     ("P", ["~P", "P", "P)"]), ("A&B&C&D&E&F&G", ["A"] * 3),
                     ("Q", "QQQ"), ("P", ["P", "P", 1])]:
            with self.assertRaises(ValueError, msg=(q, s)):
                solution.verify(q, s)

    def test_2_audit(self):
        good = json.dumps({"id": "a", "question": "X", "steps": ["~~X", "X", "X"]})
        bad = json.dumps({"question": "X", "steps": ["~~X", "~X", "X"]})
        lines = [good, "", "not JSON", "[]", "null", "{}", bad.replace("~X", "Y"), bad]
        self.assertEqual(solution.audit(iter(lines)), [0, None, None, None, None, None, None, 2])
        self.assertEqual(solution.audit([]), [])
        # 样例里的 0 和 2 不能覆盖全部类别，核对真正送入训练的标签及其顺序。
        train = frozen.rows("train")
        expected = [frozen.judge(r["question"], r["steps"])["first_error"] for r in train]
        labels = solution.audit(json.dumps(r) for r in train)
        self.assertEqual(labels, expected, "批量标签必须与逐条核对的结果一致，且顺序不能变")
        self.assertTrue(all(type(i) is int for i in labels), "首错编号应为整数，不能用布尔值代替")

    def test_3_own_case(self):
        q, s, i, witness = solution.counterexample()
        self.assertIsInstance(s, list)
        self.assertEqual(len(s), 3)
        self.assertIn(i, (1, 2))
        self.assertTrue(frozen.judge(q, s)["final_ok"], "末式必须与原式等价")
        self.validate(q, s, (i, witness))
        self.validate(q, s, solution.verify(q, s))
        self.assertEqual(solution.audit([json.dumps({"question": q, "steps": s})]), [i])

    def test_4_split(self):
        train, dev = frozen.rows("train"), frozen.rows("dev")
        self.assertEqual((len(train), len(dev)), (48, 24))
        for field in ("question", "id"):
            self.assertTrue({r[field] for r in train}.isdisjoint(r[field] for r in dev))
        for data in (train, dev):
            for i in range(0, len(data), 4):
                self.assertEqual(len({r["question"] for r in data[i:i+4]}), 1)


class TorchChecks(unittest.TestCase):
    def setUp(self):
        torch.manual_seed(7)
        self.model = torch.nn.Linear(37, 4)
        self.x = torch.randn(5, 37)
        self.y = torch.tensor([0, 1, 2, 3, 0], dtype=torch.long)

    def test_5_train_step(self):
        m, x, y = self.model, self.x, self.y
        opt = torch.optim.SGD(m.parameters(), lr=0.1)
        m.eval()
        for _ in range(2):
            params = list(m.parameters())
            start = [p.detach().clone() for p in params]
            expected = torch.nn.functional.cross_entropy(m(x), y)
            grads = torch.autograd.grad(expected, params)
            loss = solution.train_step(m, opt, x, y)
            self.assertIsInstance(loss, float)
            self.assertAlmostEqual(loss, expected.item(), places=5)
            self.assertTrue(m.training)
            for param, initial, grad in zip(params, start, grads):
                self.assertIsNotNone(param.grad)
                torch.testing.assert_close(param.grad, grad)
                torch.testing.assert_close(param, initial - 0.1 * grad)

    def test_6_predict(self):
        m = self.model
        for x in (self.x, self.x[:1]):
            m.train()
            start = [p.detach().clone() for p in m.parameters()]
            modes = []
            with m.register_forward_pre_hook(
                    lambda module, args: modes.append((module.training, torch.is_grad_enabled()))):
                probs = solution.predict(m, x)
            self.assertEqual(modes, [(False, False)], "请在评估态、关闭梯度后执行一次批推断")
            self.assertEqual(tuple(probs.shape), (len(x), 4))
            self.assertFalse(probs.requires_grad)
            torch.testing.assert_close(probs, m(x).detach().softmax(dim=1))
            for p, initial in zip(m.parameters(), start):
                torch.testing.assert_close(p, initial)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("check", "check-torch", "run"))
    parser.add_argument("--reference", action="store_true", help="单独运行参考解答")
    args = parser.parse_args()
    solution = importlib.import_module("reference" if args.reference else "student")
    print("参考版 · 不计个人完成" if args.reference else "学生版 · student.py", flush=True)
    runner = unittest.TextTestRunner(verbosity=2)
    if not runner.run(unittest.defaultTestLoader.loadTestsFromTestCase(PythonChecks)).wasSuccessful():
        raise SystemExit(1)
    if args.action != "check":
        try:
            import torch
        except ImportError as err:
            raise SystemExit(f"未能导入 PyTorch，训练与验证未验收。{err}") from err
        torch.set_num_threads(1)
        if not runner.run(unittest.defaultTestLoader.loadTestsFromTestCase(TorchChecks)).wasSuccessful():
            raise SystemExit(1)
        if args.action == "run":
            frozen.run(solution, torch)
