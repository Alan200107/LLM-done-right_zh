"""Minimal CPU lab. No network access, pretrained weights or data files."""
import argparse
import importlib


def experiment(solution, torch):
    from model import TinyGPT, split_data
    torch.manual_seed(42)
    train, dev = split_data()
    model = TinyGPT(solution)
    opt = torch.optim.AdamW(model.parameters(), lr=0.02, weight_decay=0)
    print(f"CPU · torch {torch.__version__} · 参数 {sum(p.numel() for p in model.parameters())}")
    print(f"训练 {len(train)} 行 · 验证 {len(dev)} 行 · 每行 6 个目标")
    for step in range(1, 81):
        loss = solution.train_step(model, opt, train)
        if step in (1, 80):
            print(f"第 {step} 步更新前 · 训练交叉熵 {loss:.5f}")

    model.eval()
    with torch.no_grad():
        x, y = solution.shift(dev)
        logits = model(x)
        ce = torch.nn.functional.cross_entropy(logits.transpose(1, 2), y)
        # At t=2 we have seen [BOS,a,b]. Only score the remaining suffix.
        teacher = logits[:, 2:, :].argmax(-1)
        generated = solution.greedy(model, dev[:, :3], 4)[:, 3:]
        target = dev[:, 3:]
        print(f"验证六个位置的平均交叉熵 {ce.item():.5f}")
        print(f"同一后缀 · 真实前缀下逐位命中 {(teacher == target).sum().item()}/16")
        print(f"同一后缀 · 贪心逐位命中 {(generated == target).sum().item()}/16")
        print(f"贪心整段全对 {(generated == target).all(1).sum().item()}/4")
        for row, out in zip(dev, generated, strict=True):
            print(f"前缀 {row[:3].tolist()} · 目标 {row[3:].tolist()} · 生成 {out.tolist()}")
    print("四条人工构造验证序列仅用于排错，不能据此判断通用语言能力。")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("check", "run"))
    parser.add_argument("--reference", action="store_true", help="显式选择参考版")
    args = parser.parse_args()
    try:
        import torch
    except ImportError as err:
        raise SystemExit(f"当前 Python 无法加载 PyTorch，实操未验收。{err}") from err
    from checks import run_tests
    torch.set_num_threads(1)
    torch.manual_seed(42)
    solution = importlib.import_module("reference" if args.reference else "student")
    print("参考版 · 不计个人完成" if args.reference else "学生版 · student.py", flush=True)
    if not run_tests(solution):
        raise SystemExit(1)
    if args.action == "run":
        experiment(solution, torch)


if __name__ == "__main__":
    main()
