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


def prefixes():
    # 两种转移的平均自信息，和三种停笔模型连续存活十步的概率。
    h = -fsum(x * log(x, 2) for x in (.25, .75))
    a = b = c = 1.
    for t in range(1, 11):
        a *= .5
        b *= t / (t + 1)
        c *= 1 - 1 / (t + 1)**2
    return h, a, b, c


def information():
    # 四个实验依次为打分、前缀权重、语料平均与局部二次近似。
    def cross(p, q):
        return -p * log(q) - (1 - p) * log(1 - q)
    entropy = cross(.75, .75)
    first = cross(.75, .25) - entropy
    p, q = .2, .21
    change = log(q * (1 - p) / (p * (1 - q)))
    return (entropy, entropy, first + .75 * log(2), first + .25 * log(2),
            1 / 10, .5, cross(p, q) - cross(p, p),
            (q - p)**2 / (2 * p * (1 - p)), .5 * p * (1 - p) * change**2)


def negatives():
    positives, noise = .12, 4 * .02
    return positives, noise, log(positives / noise), positives / (positives + noise)


def tied_scores():
    weights = [exp(s) for s in (2, 2, 0)]
    probs = [w / fsum(weights) for w in weights]
    return probs[0], probs[-1], -fsum(p * log(p) for p in probs)


def normalization():
    # 沿三个方向分别做中心差分，独立验证雅可比的长度倍率。
    x = [-1, 0, 1]
    def along(u):
        def norm(h):
            z = [a + h * b for a, b in zip(x, u)]
            centered = [a - fsum(z) / 3 for a in z]
            scale = sqrt(fsum(a*a for a in centered) / 3 + .1)
            return [a / scale for a in centered]
        h = 1e-5
        diff = [(a-b)/(2*h) for a, b in zip(norm(h), norm(-h))]
        return sqrt(fsum(d*d for d in diff) / fsum(t*t for t in u))
    return along([1, 1, 1]), along(x), along([1, -2, 1])


def descent():
    seq = [1.]
    for _ in range(4):
        seq.append(seq[-1] - .15 * 4 * seq[-1])
    return seq[1], seq[2], seq[4]**2


def kernel():
    a, b = exp(-.2), exp(-2)
    return a, b, (a*a + b*b) / 2


def windows():
    # 每篇先累加 20 个对角项和 20×19 个非对角项。
    var = 10 * (20 + 20 * 19 * .3) / 200**2
    return var, 1 / var, sqrt(200 * var)


def reweight():
    p = .1
    w = .5 / p
    mean = p * w
    return w, mean, p * (w - mean)**2 + (1-p) * mean**2


def bounded_attention():
    n = 100
    return exp(2) / (exp(2) + (n-1) * exp(-2)), 1 / n, log(n-1)


def coin():
    a, b = .75**3 * .25, .25**3 * .75
    return a/(a+b), b/(a+b), (.75*a + .25*b)/(a+b)


def one_step():
    # 单个标准正态输入的二阶矩和四阶矩分别为 1 与 3。
    def risk(eta):
        return 1 - 2 * eta + 3 * eta**2
    return 1/3, risk(1/3), risk(1)


def interaction():
    def read(a, b):
        return .2*a + .3*b + .5*a*b
    remove = read(1, 1) - read(0, 1)
    add = read(1, 0) - read(0, 0)
    return remove, add, remove - add


def rank():
    r = 8
    return 2*64*r, 2*64*r - r*r, 64**2


def baseline():
    # 四个独立对称符号，令奖励等于得分函数，精确枚举 16 组结果。
    from itertools import product
    own = leave = 0.
    for draws in product([-1, 1], repeat=4):
        x = draws[0]
        own += x*(x - sum(draws)/4)/16
        leave += x*(x - sum(draws[1:])/3)/16
    return own, leave, leave - own


def regularized():
    weights = [.2 * exp(1), .8]
    p = weights[0] / sum(weights)
    cost = p * log(p/.2) + (1-p) * log((1-p)/.8)
    return p, cost, p-cost


def voting():
    p = .4
    dist = [comb(3, k) * p**k * (1-p)**(3-k) for k in range(4)]
    return p, sum(dist[2:]), sum(dist[1:])


def retrieve():
    # 先选中东九，再分别沿用原卡或重抽。
    same, wrong = .5*(.8 + .2*.5), .5*.2*.5
    return same, wrong, 2 * wrong


examples = dict(enumerate([
    prefixes, information, tokenization, negatives, tied_scores, rope, normalization,
    experts, descent, kernel, windows, reweight, budget, bounded_attention, coin,
    one_step, interaction, rank, preference, baseline, regularized, rejection,
    voting, retrieve, pass_at_k, data_parallel, stable_attention, compensate
], start=1))
if __name__ == '__main__':
    for n in (map(int, sys.argv[1:]) if sys.argv[1:] else examples):
        if n not in examples:
            sys.exit('可复算的章号为 ' + ', '.join(map(str, examples)))
        print(n, ' '.join(f'{v:.13g}' for v in examples[n]()))
