"""复算教材「动手验算」的初始值。运行 python3 check.py 22，或省略章号运行全部。"""
from math import comb, cos, exp, fsum, isclose, log, pi, sin, sqrt
import sys


def tokenization():
    # 生成 ab 之后还要停笔。单词元和双词元是互斥路径。
    p_a = p_b = p_ab = stop = 1 / 4
    paths = p_ab * stop, p_a * p_b * stop
    assert sum(paths) == 5 / 64
    return (*paths, sum(paths))


def rope():
    # 查询取 (1, 0)，键取 (0, 1)，旋转后直接作内积。
    def dot(m, k):
        a, b = m * pi / 6, k * pi / 6
        return cos(a) * (-sin(b)) + sin(a) * cos(b)
    for d in range(-12, 13):
        assert isclose(dot(3, 3 + d), dot(10, 10 + d), abs_tol=1e-12)
    return dot(3, 6), dot(10, 13), -sin(3 * pi / 6)


def experts():
    # 独立时，指定专家接到 j 个词元。完全相关时只会接到 0 或 16 个。
    p = [comb(16, j) * .25**j * .75**(16 - j) for j in range(17)]
    assert isclose(fsum(p), 1) and isclose(sum(j*x for j, x in enumerate(p)), 4)
    return sum(p[7:]), .25


def budget():
    # 用网格搜索检验 ND=400 时的解析结果。
    def loss(n):
        return 1 / sqrt(n) + 1 / sqrt(400 / n)
    n = min((i / 2 for i in range(4, 121)), key=loss)
    assert n == 20
    return 1 / sqrt(n), 1 / sqrt(400 / n), loss(n)


def preference():
    # 用中心差分对照 Bradley–Terry 负对数似然的曲率。
    def loss(s):
        return log(1 + exp(-s))
    s, h = 1, 1e-3
    p = 1 / (1 + exp(-s))
    curvature = (loss(s + h) - 2 * loss(s) + loss(s - h)) / h**2
    assert isclose(curvature, p * (1 - p), abs_tol=1e-7)
    return p, p * (1 - p), loss(-s)


def rejection():
    # 先算直接接受的质量，再把拒绝质量分给草稿低估的词。
    p, q = (.7, .3), (.4, .6)
    accepted = [y * min(1, x/y) for x, y in zip(p, q)]
    reject = 1 - sum(accepted)
    residual = [max(0, x-y) for x, y in zip(p, q)]
    assert isclose(reject, sum(residual))
    for target, direct, rest in zip(p, accepted, residual):
        assert isclose(target, direct + reject * rest / sum(residual))
    return (*accepted, reject)


def pass_at_k():
    # 不放回地选三份，先算全错，再取补。
    n, c, k = 10, 2, 3
    miss = comb(n - c, k) / comb(n, k)
    assert isclose(1 - miss, 8 / 15)
    return 1 - miss, 1 - (1 - c / n)**k, miss


def data_parallel():
    # 保留两卡全部有效词元，独立核对两种归约的符号。
    a, b = [4], [-1] * 9
    token = sum(a+b) / len(a+b)
    device = (sum(a)/len(a) + sum(b)/len(b)) / 2
    assert token < 0 < device
    return token, device, token - device


def stable_attention():
    # 不直接对平移后的大分数取指数。
    for c in (0, 1000):
        scores = [c, c + log(2), c + log(4)]
        weights = [exp(x - max(scores)) for x in scores]
        out = sum(w*v for w, v in zip(weights, (2, 5, 8))) / sum(weights)
        assert isclose(out, 44/7)
    return sum(weights), out, (2 + 2*5 + 4*8) / 7


def compensate():
    # 二阶目标，第二个坐标暂时不做离散化。
    rho, u = .9, -.49
    def loss(v):
        return u*u + 2*rho*u*v + v*v
    v = -rho * u
    assert isclose(loss(v), (1 - rho**2)*u*u)
    return v, loss(0), loss(v)


examples = {3: tokenization, 6: rope, 8: experts, 13: budget, 19: preference,
            22: rejection, 25: pass_at_k, 26: data_parallel, 27: stable_attention, 28: compensate}
if __name__ == '__main__':
    for n in (map(int, sys.argv[1:]) if sys.argv[1:] else examples):
        if n not in examples:
            sys.exit('可复算的章号为 ' + ', '.join(map(str, examples)))
        print(n, ' '.join(f'{v:.10g}' for v in examples[n]()))
