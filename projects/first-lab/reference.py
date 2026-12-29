"""独立参考。写完 student.py 并尝试排错后再对照。"""
import itertools
import json
import re

from frozen import parse


def verify(question, steps):
    if not isinstance(steps, list) or len(steps) != 3:
        raise ValueError("需要三步推导")
    ops = [parse(s) for s in [question, *steps]]
    names = sorted(set(re.findall("[A-Z]", question)))
    if len(names) > 6 or any(set(re.findall("[A-Z]", s)) - set(names) for s in steps):
        raise ValueError("原式最多六个变量，推导不得引入新变量")

    # 若先枚举赋值并在首次不等时返回，就可能漏掉其他赋值暴露的更早错误。
    for i in range(1, len(ops)):
        for bits in itertools.product((0, 1), repeat=len(names)):
            env = dict(zip(names, bits))
            if ops[i - 1](env) != ops[i](env):
                return i, env
    return 0, None


def audit(lines):
    results = []
    for line in lines:
        try:
            row = json.loads(line)
            if not isinstance(row, dict):
                raise ValueError("每一行需要一个 JSON 对象")
            index, _ = verify(row["question"], row["steps"])
        except (ValueError, KeyError):
            index = None
        results.append(index)
    return results


def counterexample():
    # 第一步用德摩根律。第二步把“或”换成了“且”，第三步又修复了。
    return "~(X & Y)", ["~X | ~Y", "~X & ~Y", "~Y | ~X"], 2, {"X": 0, "Y": 1}


def train_step(model, optimizer, x, y):
    import torch
    model.train()
    optimizer.zero_grad()
    logits = model(x)
    loss = torch.nn.functional.cross_entropy(logits, y)
    loss.backward()
    optimizer.step()
    return loss.item()


def predict(model, x):
    import torch
    model.eval()
    with torch.no_grad():
        return model(x).softmax(dim=1)
