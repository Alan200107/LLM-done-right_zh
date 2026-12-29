"""只编辑本文件。先手算预期，再测试。原始分数和损失都要保留计算图。"""
import torch
from model import CONTEXT


def shift(tokens):
    """把 [B,L] 变成两个 [B,L-1] 张量，输入的每个位置只预测下一项。

    例子：一行 [4,1,2,5] 的最后一个预测目标是 5，最后一个输入是 2。
    限定 L>=2，不裁掉真实结束标记，不跨行拼接，不要原地修改。
    """
    raise NotImplementedError("TODO 1 · 输入与标签错位一格")


def attention(q, k, v):
    """单头因果注意力。三个输入和输出都是 [B,T,D]，无填充。

    批内分别计算点积并除以根号 D。位置 i 只允许访问 j<=i，
    在 softmax 之前屏蔽未来，按键所在轴归一化。返回值向量的加权和。
    不调用现成注意力层。需要支持 T=1 和反向传播。
    """
    raise NotImplementedError("TODO 2 · 先屏蔽，再归一化")


def train_step(model, optimizer, tokens):
    """仅接收训练批。切回训练模式，清梯度，调用 shift 并执行一次前向。

    展平批、时间两个维度。原始分数 [B*T,V]，整数标签 [B*T]。
    对所有位置取平均交叉熵，反向传播并更新一次。保留本轮梯度，
    返回更新前损失的 Python float。注意切片后内存未必连续。
    """
    raise NotImplementedError("TODO 3 · 交叉熵、反向传播与更新")


def greedy(model, prefix, count):
    """接收非空的 [B,T] 前缀，返回含原前缀的 [B,T+count] 整数张量。

    若 T=0、count<0 或 T+count>CONTEXT，生成前抛 ValueError。
    评估模式、无梯度，每轮只取最后一个位置，按词表维度做 argmax，
    追加一个 token 作为下一轮输入。恰好生成 count 个，即使遇到 5 也不提前停。
    """
    raise NotImplementedError("TODO 4 · 自回归贪心生成")
