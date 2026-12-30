"""共用的解析器、固定样本和符号特征。独立作答时不必改这个文件。"""
from hashlib import sha256
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "proof-check"))
from proofcheck import evaluate, generate, judge, parse
from surface import features


# 生成器逐模板输出，每组 6 道原题，每题 4 条候选。摘要也锁定题内顺序。
SPLITS = {
    "train": (2, "e510f59f9451c3aac0e8cc2b4e7c5a2dd494dd5468e1001f33af9f26d409d302"),
    "dev": (1, "4ec91f7a3b49d0bc0cbf95b5a4132b777ac4c5604c6dd7aab7b9c6c0041b2120"),
}


def rows(split):
    groups, digest = SPLITS[split]
    data = generate(split, seed=42)[:groups * 6 * 4]
    encoded = json.dumps(data, separators=(",", ":"), sort_keys=True).encode()
    if sha256(encoded).hexdigest() != digest:
        raise ValueError("样本与冻结版本不一致，请核对生成器、种子和题内顺序")
    return data


def run(solution, torch):
    """训练仅使用 train。推断完成后才调用公共评测器给 dev 计分。"""
    torch.set_num_threads(1)
    torch.manual_seed(42)
    train = rows("train")
    labels = solution.audit(json.dumps(row) for row in train)
    if len(labels) != len(train) or None in labels:
        raise ValueError("冻结训练集有未解析的输入，禁止删行后训练")
    x = torch.tensor([features(row) for row in train], dtype=torch.float32)
    y = torch.tensor(labels, dtype=torch.long)
    model = torch.nn.Linear(37, 4)
    optimizer = torch.optim.SGD(model.parameters(), lr=0.1)
    print(f"训练 X {list(x.shape)}，y {list(y.shape)}，模型输出 [{len(x)}, {model.out_features}]")
    for step in range(1, 41):
        loss = solution.train_step(model, optimizer, x, y)
        if step in (1, 40):
            print(f"第 {step} 次更新前的训练交叉熵 {loss:.5f}")

    dev = rows("dev")
    x_dev = torch.tensor([features(row) for row in dev], dtype=torch.float32)
    prob = solution.predict(model, x_dev)
    if tuple(prob.shape) != (len(dev), 4):
        raise ValueError("开发集概率矩阵应有 24 行 4 列")
    if (prob.requires_grad or not torch.isfinite(prob).all() or (prob < 0).any()
            or not torch.allclose(prob.sum(1), torch.ones(len(dev)))):
        raise ValueError("请在停用梯度的情况下按行归一化，检查开发集概率")
    predictions = [
        {"id": row["id"], "score": p[0].item(), "first_error": p.argmax().item()}
        for row, p in zip(dev, prob, strict=True)
    ]
    report = evaluate(dev, predictions)
    print("开发集审计（按同题四条的原顺序。标签 0 表示全对，1–3 表示首错步骤，选项编号为 1–4）")
    for start in range(0, len(dev), 4):
        group = predictions[start:start+4]
        target = [judge(row["question"], row["steps"])["first_error"]
                  for row in dev[start:start+4]]
        best = max(range(4), key=lambda j: group[j]["score"])
        scores = "[" + ", ".join(format(p["score"], ".9g") for p in group) + "]"
        print(f"题 {1 + start // 4}　标签 {target}　有效分 {scores}　选 {best + 1}")
    print(f"开发集首错或全对判准率 {report['first_error_accuracy']:.1%}（24 条）")
    print("同一开发集 6 题，每题 4 条。并列取靠前一条。")
    for key, name in [("first", "首条"), ("vote", "末式投票"), ("model", "分类器"),
                      ("oracle", "精确上界")]:
        result = report[key]
        print(f"{name}　交对 {result['correct']}　交错 {result['wrong']}　拒答 {result['rejected']}")
    print("开发集仅一个模板组。不给分数设及格线，不据此推断泛化表现。")
