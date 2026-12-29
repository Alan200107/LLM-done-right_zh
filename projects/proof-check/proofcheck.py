"""Audit propositional rewrites by exhaustive truth tables. Python 3.10+."""
import argparse
import ast
import itertools
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

# Each row is a source followed by three valid rewrites. Split before substitution.
TEMPLATES = {
    "train": [
        ("~(A & B)", "~A | ~B", "~B | ~A", "~~(~B | ~A)"),
        ("A | (A & B)", "(A | A) & (A | B)", "A & (A | B)", "A"),
        ("(A | A) & B", "(A & B) | (A & B)", "B & A", "A & B"),
        ("A & (B | C)", "(A & B) | (A & C)", "(C & A) | (A & B)", "(C | B) & A"),
        ("A | (B & ~B)", "(A | B) & (A | ~B)", "(B | A) & (~B | A)", "A"),
        ("~~(A | ~B)", "~(~A & B)", "~(B & ~A)", "A | ~B"),
    ],
    "dev": [
        ("(A & B) | (~A & B)", "B & (A | ~A)", "(~A | A) & B", "B"),
        ("~(A | B) | C", "(~A & ~B) | C", "(~A | C) & (~B | C)", "C | (~B & ~A)"),
        ("(A | B) | (C | A)", "A | (B | C) | A", "(A | A) | (B | C)", "A | (B | C)"),
    ],
    "test": [
        ("(A & ~B) | (~A & B)", "(A | B) & (~A | ~B)", "(A | B) & ~(A & B)", "~(A & B) & (B | A)"),
        ("(A & B) | (~A & C) | (B & C)", "(A & B) | (~A & C)", "(A | C) & (~A | B)", "(C | A) & (B | ~A)"),
        ("~(~A | (B & ~C))", "A & ~(B & ~C)", "A & (~B | C)", "(A & ~B) | (A & C)"),
    ],
}


def parse(expr):
    # Tiny allowlist. Never run model-produced code.
    if not isinstance(expr, str) or not 1 <= len(expr) <= 160 or not re.fullmatch(r"[A-Z~&|() ]+", expr):
        raise ValueError("只支持大写单字母、~、&、|、空格和圆括号，最多 160 字符")
    try:
        root = ast.parse(expr.strip(), mode="eval").body
    except SyntaxError as error:
        raise ValueError(f"不合法的公式 {expr!r}") from error

    def compile_node(node):
        if isinstance(node, ast.Name) and len(node.id) == 1:
            return lambda env: env[node.id]
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Invert):
            child = compile_node(node.operand)
            return lambda env: not child(env)
        if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.BitAnd, ast.BitOr)):
            left, right = compile_node(node.left), compile_node(node.right)
            if isinstance(node.op, ast.BitAnd):
                return lambda env: left(env) and right(env)
            return lambda env: left(env) or right(env)
        raise ValueError(f"不支持的公式 {expr!r}")

    return compile_node(root)


def judge(question, steps):
    if not isinstance(steps, list) or not 1 <= len(steps) <= 16:
        raise ValueError("每条候选须含 1–16 个步骤")
    exprs = [question, *steps]
    ops = [parse(expr) for expr in exprs]
    names = sorted(set(re.findall("[A-Z]", question)))
    if len(names) > 6 or any(set(re.findall("[A-Z]", s)) - set(names) for s in steps):
        raise ValueError("原题最多 6 个变量，不得引入新变量")
    assignments = [dict(zip(names, bits)) for bits in itertools.product((0, 1), repeat=len(names))]
    values = [[bool(op(env)) for env in assignments] for op in ops]
    for i in range(1, len(values)):
        if values[i - 1] != values[i]:
            k = next(j for j, (a, b) in enumerate(zip(values[i - 1], values[i])) if a != b)
            return {"first_error": i, "witness": assignments[k], "final_ok": values[0] == values[-1]}
    return {"first_error": 0, "witness": None, "final_ok": True}


def corrupt(expr, rng):
    rewrites = [expr[:i] + {"|": "&", "&": "|"}.get(t, "~" + t) + expr[i+1:]
                for i, t in enumerate(expr) if t.isupper() or t in "&|"]
    rng.shuffle(rewrites)
    return next(other for other in rewrites if judge(expr, [other])["first_error"])


def generate(split, seed=42):
    rng = random.Random(f"{split}-{seed}")
    rows = []
    for template in TEMPLATES[split]:
        variants = ["D", "~D", "(D & E)", "(D | E)", "(~D | E)", "(D & ~E)"]
        rng.shuffle(variants)
        for case, term in enumerate(variants):
            symbols = rng.sample("PQRSTUVW", 4)
            table = dict(zip("BCDE", symbols))
            table["A"] = term.translate(str.maketrans(table))
            question, *good = [expr.translate(str.maketrans(table)) for expr in template]
            if judge(question, good)["first_error"]:
                raise ValueError(f"原始模板有错 {question}")
            alt = [good[1], good[0], good[2]]
            choices = [[], [good, alt], [good], [good], [good], [good, alt]][case]
            mutations = [(0, 1, 2, 1), (2, 0), (1, 2), (1, 1, 2), (0, 2, 2), (0, 1)]
            for j in mutations[case]:
                wrong = rng.choice([good, alt]).copy()
                wrong[j] = corrupt(wrong[j], rng)
                choices.append(wrong)
            if case == 2:
                choices.append(choices[-1].copy())
            rng.shuffle(choices)
            for steps in choices:
                rows.append({"id": f"{rng.getrandbits(64):016x}", "question": question, "steps": steps})
    return rows


def save(path, rows):
    with path.open("x", encoding="utf-8") as stream:
        for row in rows:
            print(json.dumps(row, ensure_ascii=False), file=stream)


def export(out):
    out.mkdir(parents=True, exist_ok=False)
    for split in TEMPLATES:
        rows = generate(split)
        save(out / (split + ".jsonl"), rows)
        if split == "train":
            save(out / "train.labels.jsonl",
                 (dict(id=r["id"], **judge(r["question"], r["steps"])) for r in rows))
        print(split, len(rows))


def keyed(rows):
    records = {}
    for row in rows:
        if not isinstance(row, dict) or not isinstance(row.get("id"), str) or not row["id"].strip():
            raise ValueError("每行记录都需要非空字符串 id")
        if row["id"] in records:
            raise ValueError("id 重复")
        records[row["id"]] = row
    if not records:
        raise ValueError("文件为空")
    return records


def ratio(num, den):
    return round(num / den, 6) if den else None


def evaluate(rows, scores=None, threshold=0.5):
    candidates = keyed(rows)
    groups, gold = defaultdict(list), {}
    for uid, row in candidates.items():
        if set(row) != {"id", "question", "steps"}:
            raise ValueError("输入仅允许 id, question, steps 三个字段")
        gold[uid] = judge(row["question"], row["steps"])
        if all(ast.dump(ast.parse(s.strip(), mode="eval")) ==
               ast.dump(ast.parse(row["question"].strip(), mode="eval")) for s in row["steps"]):
            raise ValueError("整链仅复制原式，不符合候选协议")
        groups[row["question"]].append(uid)
    valid = {uid for uid in gold if gold[uid]["first_error"] == 0}
    n = len(groups)
    report = {
        "questions": n, "candidates": len(gold), "valid_chains": len(valid),
        "right_end_wrong_chain": sum(x["final_ok"] for x in gold.values()) - len(valid),
        "solvable": sum(bool(valid.intersection(ids)) for ids in groups.values())
    }
    report["coverage"] = ratio(report["solvable"], n)

    def summarize(pick):
        chosen = [pick(ids) for ids in groups.values()]
        served = sum(x is not None for x in chosen)
        correct = sum(x in valid for x in chosen)
        return {"correct": correct, "wrong": served - correct, "rejected": n - served,
                "delivery_rate": ratio(correct, n), "accepted_precision": ratio(correct, served)}

    def vote(ids):
        final = {uid: candidates[uid]["steps"][-1].strip() for uid in ids}
        counts = Counter(final.values())
        return max(ids, key=lambda uid: counts[final[uid]])

    report["first"] = summarize(lambda ids: ids[0])
    report["vote"] = summarize(vote)
    report["oracle"] = summarize(lambda ids: next((x for x in ids if x in valid), None))
    if scores is not None:
        preds = keyed(scores)
        if preds.keys() != gold.keys():
            raise ValueError("预测与候选 ID 集合必须完全一致")
        if not 0 <= threshold <= 1:
            raise ValueError("阈值应在 [0,1] 内")
        for uid, p in preds.items():
            s, i = p.get("score"), p.get("first_error")
            if type(s) not in (int, float) or not 0 <= s <= 1:
                raise ValueError("score 必须是 [0,1] 内的数")
            if type(i) is not int or not 0 <= i <= len(candidates[uid]["steps"]):
                raise ValueError("first_error 须为 0 或有效步骤编号")

        def best(ids):
            return max(ids, key=lambda uid: preds[uid]["score"])

        def selective(ids):
            uid = best(ids)
            return uid if preds[uid]["score"] >= threshold else None

        hits = {u for u in gold if gold[u]["first_error"] == preds[u]["first_error"]}
        report["model"] = summarize(best)
        report["threshold"] = threshold
        report["selective"] = summarize(selective)
        report["first_error_accuracy"] = ratio(len(hits), len(gold))
        report["first_error_on_bad"] = ratio(len(hits - valid), len(gold) - len(valid))
        report["brier"] = ratio(sum((preds[u]["score"] - int(u in valid))**2 for u in gold), len(gold))
    return report


def read_jsonl(path):
    with path.open(encoding="utf-8") as stream:
        return [json.loads(line) for line in stream]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    demo = commands.add_parser("demo")
    demo.add_argument("--split", choices=TEMPLATES, default="dev")
    write = commands.add_parser("export")
    write.add_argument("--out", type=Path, required=True)
    check = commands.add_parser("evaluate")
    check.add_argument("--input", type=Path, required=True)
    check.add_argument("--scores", type=Path)
    check.add_argument("--threshold", type=float, default=0.5)
    args = parser.parse_args()
    try:
        if args.command == "export":
            export(args.out)
            return
        if args.command == "demo":
            result = evaluate(generate(args.split))
        else:
            result = evaluate(read_jsonl(args.input),
                              read_jsonl(args.scores) if args.scores else None, args.threshold)
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except (ValueError, OSError) as err:
        parser.error(str(err))


if __name__ == "__main__":
    main()
