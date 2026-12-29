"""独立对照。请先在 student.py 完成一轮实现和排错。"""
import math

import torch
from torch.nn.functional import cross_entropy

from model import CONTEXT


def shift(tokens):
    return tokens[:, :-1], tokens[:, 1:]


def attention(q, k, v):
    scores = q @ k.transpose(-2, -1) / math.sqrt(q.size(-1))
    t = q.size(1)
    future = torch.ones(t, t, dtype=torch.bool, device=q.device).triu(1)
    visible = scores.masked_fill(future, -torch.inf)
    return visible.softmax(dim=-1) @ v


def train_step(model, optimizer, tokens):
    model.train()
    optimizer.zero_grad()
    x, y = shift(tokens)
    scores = model(x)
    loss = cross_entropy(scores.reshape(-1, scores.size(-1)), y.reshape(-1))
    loss.backward()
    optimizer.step()
    return loss.item()


def greedy(model, prefix, count):
    if not prefix.shape[1] or count < 0 or prefix.shape[1] + count > CONTEXT:
        raise ValueError("Invalid context or generation length")
    model.eval()
    result = prefix
    with torch.no_grad():
        for _ in range(count):
            step = model(result)[:, -1, :].argmax(dim=-1, keepdim=True)
            result = torch.cat([result, step], dim=1)
    return result
