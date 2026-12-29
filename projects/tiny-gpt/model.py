"""Frozen, deliberately tiny decoder scaffold. Inputs are CPU int64 tokens."""
import torch
from torch import nn

VOCAB, CONTEXT, WIDTH = 6, 8, 8


def split_data():
    """4 = start, 5 = end. Split on the ordered pair before making windows."""
    train, dev = [], []
    for a in range(4):
        for b in range(4):
            (train if a != b else dev).append([4, a, b, a, b, a, 5])
    return torch.tensor(train, dtype=torch.long), torch.tensor(dev, dtype=torch.long)


class TinyGPT(nn.Module):
    """One attention head and a residual path. No dropout, MLP, cache or padding."""
    def __init__(self, solution):
        super().__init__()
        self.attend = solution.attention
        self.token = nn.Embedding(VOCAB, WIDTH)
        self.position = nn.Embedding(CONTEXT, WIDTH)
        self.q = nn.Linear(WIDTH, WIDTH, bias=False)
        self.k = nn.Linear(WIDTH, WIDTH, bias=False)
        self.v = nn.Linear(WIDTH, WIDTH, bias=False)
        self.head = nn.Linear(WIDTH, VOCAB)

    def forward(self, tokens):
        if tokens.ndim != 2 or not 1 <= tokens.shape[1] <= CONTEXT:
            raise ValueError("Expected a nonempty context of at most eight tokens")
        h = self.token(tokens) + self.position(torch.arange(tokens.shape[1]))
        z = self.attend(self.q(h), self.k(h), self.v(h))
        if z.shape != h.shape:
            raise ValueError("One output vector is required per input position")
        return self.head(h + z)
