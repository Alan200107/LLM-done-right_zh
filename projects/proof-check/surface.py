"""A surface-feature control. No truth tables or formula interpretation."""
import argparse
import math
import re
from collections import Counter
from pathlib import Path

from proofcheck import keyed, read_jsonl, save


def features(row):
    steps = [row["question"], *row["steps"]]
    if len(steps) != 4:
        raise ValueError("四分类对照只支持三步候选")
    x = [1.0]
    for left, right in zip(steps, steps[1:]):
        a, b = [re.sub(r"\s+", "", expr) for expr in (left, right)]
        delta = [b.count(t) - a.count(t) for t in "~&|("]
        # Character counts are invariant under renaming the propositional variables.
        distance = sum((Counter(a) - Counter(b)).values()) + sum((Counter(b) - Counter(a)).values())
        x += [len(b)/40, distance/20, float("~~" in b), float(delta[0] % 2)]
        x += [d / 5 for d in delta] + [abs(d) / 5 for d in delta]
    return x


def probabilities(weights, x):
    logits = [sum(a*b for a, b in zip(w, x)) for w in weights]
    vals = [math.exp(z - max(logits)) for z in logits]
    return [v/sum(vals) for v in vals]


def fit(train, labels, epochs=150):
    train, labels = keyed(train), keyed(labels)
    if train.keys() != labels.keys():
        raise ValueError("训练集与标签 ID 不一致")
    pairs = []
    for uid, row in train.items():
        label = labels[uid].get("first_error")
        if type(label) is not int or not 0 <= label <= 3:
            raise ValueError(f"{uid} 的训练标签 first_error 必须是整数 0、1、2 或 3")
        pairs.append((features(row), label))
    width = len(pairs[0][0])
    weights = [[0.0] * width for _ in range(4)]
    for _ in range(epochs):
        gradient = [[0.0] * width for _ in range(4)]
        for x, y in pairs:
            for k, p in enumerate(probabilities(weights, x)):
                for j, value in enumerate(x):
                    gradient[k][j] += (p - int(y == k)) * value
        for w, g in zip(weights, gradient):
            for j, value in enumerate(g):
                w[j] -= 0.25 * (value / len(pairs) + 0.01 * w[j])
    return weights


def predict(weights, rows):
    for row in rows:
        probs = probabilities(weights, features(row))
        yield {"id": row["id"], "score": probs[0], "first_error": probs.index(max(probs))}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--split", choices=["dev", "test"], default="dev")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    weights = fit(read_jsonl(args.data / "train.jsonl"), read_jsonl(args.data / "train.labels.jsonl"))
    save(args.out, predict(weights, read_jsonl(args.data / (args.split + ".jsonl"))))
