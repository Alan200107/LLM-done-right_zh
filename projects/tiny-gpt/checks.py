"""用手算值、输入扰动和独立梯度检查一个待测实现。仅需 CPU。"""
import math
import unittest

import torch

from model import CONTEXT, VOCAB, TinyGPT, split_data


class Checks(unittest.TestCase):
    def setUp(self):
        torch.manual_seed(17)

    def test_1_split(self):
        train, dev = split_data()
        for batch, held_out in ((train, False), (dev, True)):
            pairs = {(a, b) for a in range(4) for b in range(4) if (a == b) == held_out}
            self.assertEqual(tuple(batch.shape), (len(pairs), 7))
            self.assertEqual(batch.dtype, torch.long)
            self.assertEqual(batch.device.type, "cpu")
            self.assertEqual({tuple(row) for row in batch.tolist()},
                             {(4, a, b, a, b, a, 5) for a, b in pairs})

    def test_2_shift(self):
        tokens = torch.tensor([[4, 0, 2, 5], [4, 3, 1, 5]])
        source = tokens.clone()
        x, y = self.solution.shift(source)
        torch.testing.assert_close(source, tokens, msg="切分输入和目标时，不能改写原序列")
        torch.testing.assert_close(x, torch.tensor([[4, 0, 2], [4, 3, 1]]))
        torch.testing.assert_close(y, torch.tensor([[0, 2, 5], [3, 1, 5]]))
        x, y = self.solution.shift(tokens[:1, :2])
        torch.testing.assert_close(x, torch.tensor([[4]]))
        torch.testing.assert_close(y, torch.tensor([[0]]))

    def test_3_attention_by_hand(self):
        # D=4。第二行可见的是 0 和 ln 2，权重为 1/3、2/3。
        # 末列若提前进入分母，前两行会被很大的未来分数压低。
        q = torch.tensor([[[2., 0, 0, 0], [2., 0, 0, 0], [0., 0, 0, 0]]])
        k = torch.tensor([[[0., 0, 0, 0], [math.log(2), 0, 0, 0], [100., 0, 0, 0]]])
        v = torch.tensor([[[1., 2, 3, 4], [4., 5, 6, 7], [7., 8, 9, 10]]])
        expected = torch.tensor([[[1., 2, 3, 4], [3., 4, 5, 6], [4., 5, 6, 7]]])
        torch.testing.assert_close(self.solution.attention(q, k, v), expected)

    def test_4_no_future_leakage(self):
        model = TinyGPT(self.solution).eval()
        x = torch.tensor([[4, 1, 2, 1, 2, 1], [4, 2, 0, 2, 0, 2]])
        with torch.no_grad():
            full = model(x)
            self.assertEqual(tuple(full.shape), (2, 6, VOCAB))
            self.assertTrue(torch.isfinite(full).all())
            # 只测前缀截断抓不住批内样本混淆，例如把第一条的注意力广播给整批。
            separate = torch.cat([model(row[None, :]) for row in x])
            torch.testing.assert_close(full, separate, msg="同一行单独预测和整批预测应一致，请检查批维")
            for cut in (1, 3, 5):
                changed = x.clone()
                changed[:, cut:] = (x[:, cut:] + 1) % 4
                torch.testing.assert_close(model(changed)[:, :cut], full[:, :cut])
                torch.testing.assert_close(model(x[:, :cut]), full[:, :cut])

    def test_5_ce_gradients_and_update(self):
        model = TinyGPT(self.solution).eval()
        opt = torch.optim.SGD(model.parameters(), lr=0.1)
        train, _ = split_data()
        # 两个不同的微批。第二次检查能发现错误保留上一步梯度的实现。
        for batch in (train[:5], train[5:]):
            params = list(model.parameters())
            before = [p.detach().clone() for p in params]
            z = model(batch[:, :-1])
            true_scores = z.gather(-1, batch[:, 1:, None]).squeeze(-1)
            mean_nll = (z.logsumexp(-1) - true_scores).mean()
            gradients = torch.autograd.grad(mean_nll, params)
            loss = self.solution.train_step(model, opt, batch)
            self.assertIsInstance(loss, float)
            self.assertAlmostEqual(loss, mean_nll.item(), places=5)
            self.assertTrue(model.training)
            for p, old, grad in zip(params, before, gradients):
                self.assertIsNotNone(p.grad)
                torch.testing.assert_close(p.grad, grad)
                torch.testing.assert_close(p, old - 0.1 * grad)
            for proj in (model.q, model.k, model.v):
                self.assertGreater(proj.weight.grad.abs().sum().item(), 0)
            self.assertTrue(any(not torch.equal(p, old) for p, old in zip(params, before)))

    def test_6_greedy(self):
        class Successor(torch.nn.Module):
            def forward(self, tokens):
                calls.append((tokens.clone(), self.training, torch.is_grad_enabled()))
                # 每个位置的下一个 token 都是当前位置编号的后继，5 的后继为 0。
                return torch.nn.functional.one_hot((tokens + 1) % VOCAB, VOCAB).float()

        model, calls = Successor(), []
        prefix = torch.tensor([[4, 3], [4, 0]])
        expected = torch.tensor([[4, 3, 4, 5, 0], [4, 0, 1, 2, 3]])
        result = self.solution.greedy(model, prefix.clone(), 3)
        torch.testing.assert_close(result, expected)
        self.assertEqual(len(calls), 3)
        for length, (tokens, training, grad) in enumerate(calls, 2):
            torch.testing.assert_close(tokens, expected[:, :length])
            self.assertFalse(training or grad)
        torch.testing.assert_close(self.solution.greedy(model, prefix, 0), prefix)
        calls.clear()
        for tokens, count in ((prefix[:, :0], 1), (prefix, -1), (prefix, CONTEXT - 1)):
            with self.assertRaises(ValueError):
                self.solution.greedy(model, tokens, count)
        self.assertEqual(calls, [], "非法请求应在调用模型前被拒绝")


def run_tests(solution):
    Checks.solution = solution
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(Checks)
    with torch.random.fork_rng(devices=[]):
        return unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful()
