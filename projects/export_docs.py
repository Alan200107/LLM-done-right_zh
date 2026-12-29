"""Export only textbook sections and link metadata for the offline BM25 demo."""
import argparse
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "math-search"))
from search import ROOT, clean, opaque


def sections():
    book = json.loads((ROOT / "compact-book.json").read_text(encoding="utf-8"))
    by_id = {}
    for chapter in book:
        n = chapter["n"]
        raw = (ROOT / "chapters" / f"{n:02d}.js").read_text(encoding="utf-8").strip()
        labs = json.loads(raw.removeprefix("book.push(").removesuffix(");"))["labs"]
        for i, (section, lab) in enumerate(zip(chapter["sections"], labs, strict=True), 1):
            text = clean(section)
            key = opaque("d", text)
            if not text or key in by_id:
                raise ValueError(f"Empty or duplicate section at {n}.{i}")
            by_id[key] = dict(n=n, i=i, title=lab[1], text=text)
    # Stable score sorting in JS then breaks ties by opaque ID, as in search.py.
    return [by_id[key] for key in sorted(by_id)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="check without writing")
    args = parser.parse_args()
    docs = sections()
    payload = json.dumps(docs, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    content = f"const searchDocs={payload};\n"
    path = HERE / "docs.js"
    if args.check:
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            raise SystemExit("检索语料有变化。请运行 python3 -B projects/export_docs.py 更新。")
    else:
        path.write_text(content, encoding="utf-8")
    print(f"OK: {len(docs)} sections")


if __name__ == "__main__":
    main()
