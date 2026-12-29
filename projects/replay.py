"""Rebuild two development reports from committed predictions, without an LLM."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import json
import subprocess
import sys

HERE = Path(__file__).resolve().parent
SNAP = HERE / "snapshots"
sys.path[:0] = [str(HERE / "proof-check"), str(HERE / "math-search")]
import proofcheck as proof
import search
import sensitivity
import surface


def check_inputs(task, directory, reverse=False):
    key = "reverse" if reverse else task
    meta = json.loads((SNAP / f"{key}.meta.json").read_text(encoding="utf-8"))
    if meta["task"] != task or meta["model"] != "qwen3:8b" or meta["reverse"] != reverse:
        raise ValueError("Expected the original development run")
    if reverse:
        original = json.loads((SNAP / "search.meta.json").read_text(encoding="utf-8"))
        if meta != dict(original, reverse=True):
            raise ValueError("Order comparison must use identical model, settings and inputs")
    for name, expected in meta["inputs"].items():
        file = directory / name
        if sha256(file.read_bytes().replace(b"\r\n", b"\n")).hexdigest() != expected:
            raise ValueError(f"{name} 数据与快照不匹配。请在发布快照的原提交上复现。")
    return SNAP / f"{key}.jsonl"


def logic_demo(directory):
    proof.export(directory)
    rows = proof.read_jsonl(directory / "dev.jsonl")
    weights = surface.fit(proof.read_jsonl(directory / "train.jsonl"),
                          proof.read_jsonl(directory / "train.labels.jsonl"))
    methods = [list(surface.predict(weights, rows)),
               proof.read_jsonl(check_inputs("proof", directory))]
    runs = [proof.evaluate(rows, pred) for pred in methods]
    scores = [proof.keyed(p) for p in methods]
    cases = []
    for row in rows:
        gold = proof.judge(row["question"], row["steps"])
        witness = gold["witness"]
        if witness:
            gold["values"] = [int(proof.parse(e)(witness)) for e in [row["question"], *row["steps"]]]
        pred = [s[row["id"]] for s in scores]
        cases.append(dict(**row, **gold, predicted=[p["first_error"] for p in pred],
                          scores=[round(p["score"], 6) for p in pred]))
    return {"runs": runs, "cases": cases, "sensitivity": sensitivity.audit(weights)["cases"]}


def search_demo(directory):
    script = str(HERE / "math-search" / "search.py")
    snap = SNAP / "search.jsonl"
    args = [sys.executable, "-B", script, "--split", "dev", "--out", str(directory),
            "--submission", str(snap), "--mode", "rerank"]
    report = json.loads(subprocess.check_output(args, encoding="utf-8"))
    check_inputs("search", directory)
    docs, queries = search.load_data()
    queries = {key: value for key, value in queries.items() if value[0] in search.DEV}
    inputs = search.external(directory / "bm25.jsonl", queries, docs)
    flipped = search.external(check_inputs("search", directory, reverse=True), queries, docs,
                              mode="rerank", baseline=inputs)
    for predictions in [search.external(snap, queries, docs, mode="rerank", baseline=inputs), flipped]:
        for qid, before in inputs.items():
            after = predictions[qid]
            if after[0] not in before[:5] or after[1:] != [d for d in before if d != after[0]]:
                raise ValueError("Prediction did not preserve the BM25 pool")
    report["weak_label_metrics"]["reverse"] = search.evaluate(flipped, queries)
    modes = {"reverse": "rerank"}
    reversed_pairs = search.paired_rows(queries, {"bm25": inputs, "reverse": flipped}, modes)
    report["paired_dev"].update(search.paired_report(list(reversed_pairs), modes))
    lookup = {}
    book = json.loads((HERE.parent / "compact-book.json").read_text(encoding="utf-8"))
    for unit in book:
        n = unit["n"]
        raw = (HERE.parent / "chapters" / f"{n:02}.js").read_text(encoding="utf-8")
        labs = json.loads(raw.strip()[10:-2])["labs"]
        for i, section in enumerate(unit["sections"], 1):
            d = search.opaque("d", search.clean(section))
            lookup[d] = [n, i, labs[i-1][1]]
    cases = proof.read_jsonl(directory / "dev-review.jsonl")
    for row in cases:
        ranking = flipped[row["qid"]]
        row["first"]["reverse"] = ranking[0]
        pos = row["positive"]
        row["ranks"]["reverse"] = ranking.index(pos) + 1 if pos in ranking else None
    used = {doc for row in cases for doc in [row["positive"], *row["first"].values()]}
    return {"runs": report["weak_label_metrics"], "cases": cases, "paired": report["paired_dev"],
            "lookup": {doc: lookup[doc] for doc in sorted(used)}}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--build", action="store_true", help="regenerate the demo data in pilot.js")
    args = p.parse_args()
    with TemporaryDirectory() as tmp:
        data = {"logic": logic_demo(Path(tmp) / "proof"),
                "search": search_demo(Path(tmp) / "search")}
    print(json.dumps({k: v["runs"] for k, v in data.items()}, indent=2))
    dest = HERE / "pilot.js"
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    content = "const pilot=" + payload + ";\n"
    if args.build:
        dest.write_text(content, encoding="utf-8")
    elif dest.read_text(encoding="utf-8") != content:
        raise SystemExit("复算与网页数据不同，请检查版本及输入后重新构建。")
    print("OK: 72 chains / 24 queries")


if __name__ == "__main__":
    main()
