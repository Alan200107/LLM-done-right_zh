"""从这里开始。先只打开本文件，写完前三题运行 lab.py check。"""
import itertools
import json
import re

from frozen import parse


def verify(question, steps):
    """返回 (首错编号, 反例赋值)，全对返回 (0, None)。

    question 是原式，steps 是恰有三条公式的 list。相邻两式不等价
    就算出错。首错从 1 开始。若有多种反例，任取一种，例如
    {"P": 0, "Q": 1}。需覆盖原式全部变量，0 为假，1 为真。
    原式最多 6 个不同的 A–Z 单字母变量，不可引入新变量。
    公式、变量或步骤数非法一律抛 ValueError。先检查完整输入。

    已有安全接口 parse("P & ~Q")({"P": 1, "Q": 0}) 返回真值。
    parse 对非法公式抛 ValueError。用 itertools.product 枚举赋值。
    先找最早的步骤，再找该步的反例。不能只检查第一个赋值。
    """
    raise NotImplementedError("TODO 1 · 实现首错与反例")


def audit(lines):
    """解析 JSON 字符串序列，每行含 question 和 steps，可有其他字段。

    按输入顺序返回列表。合法行保留 verify 得到的整数首错编号 0、1、2 或 3。
    无法解析、字段缺失、结构或公式非法则该行记 None。空行也算一行。
    只捕获可预期的数据错误，不要掩盖其他异常。不要跳过行。
    """
    raise NotImplementedError("TODO 2 · 写一个保留失败行的批处理")


def counterexample():
    """自创一道先错后对的题，返回 (question, steps, 首错编号, 反例赋值)。

    要求末式与原式等价，首错在第 1 或第 2 步。先在纸上验算，
    本函数直接写出你的预测。不要调用 verify 生成预期答案。
    """
    raise NotImplementedError("TODO 3 · 把自己的反例变成回归测试")


def train_step(model, optimizer, x, y):
    """训练一步，返回更新前的平均交叉熵，类型为 Python float。

    x 为 float32 [B, 37]，y 为 int64 [B]，类别为 0、1、2、3。
    模型返回 [B, 4] 原始分数。先切换至训练态，清空上一步梯度，
    计算交叉熵并反向传播，更新一次参数，保留本次梯度供检查。
    使用 torch.nn.functional.cross_entropy，不提前做 softmax。
    """
    import torch
    raise NotImplementedError("TODO 4 · 完成一次有梯度的参数更新")


def predict(model, x):
    """仅推断。切换到评估态，在 torch.no_grad() 中计算整批概率。

    返回 float32 [B, 4]，每行和为 1。第 0 列代表整条链正确。
    不接收标签，不更新参数，不把结果压成单个类别编号。
    """
    import torch
    raise NotImplementedError("TODO 5 · 区分评估模式与关闭梯度")
