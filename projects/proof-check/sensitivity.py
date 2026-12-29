"""Paired development audit. Fixed training, no test split, no inference service."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
from string import ascii_uppercase

import proofcheck as proof
import surface

SNAP = Path(__file__).resolve().parents[1] / 'snapshots'
CASES = ('original', 'reverse', 'repeat_last', 'deduplicate', 'rename')
STATES = ('correct', 'wrong', 'rejected')
CUTOFF = 0.5
LETTERS = ascii_uppercase[1:] + 'A'


def rename(row, letters=LETTERS):
    """A simultaneous permutation on the alphabet, including the question."""
    if sorted(letters) != list(ascii_uppercase):
        raise ValueError('Expected a bijection on A-Z')
    table = str.maketrans(ascii_uppercase, letters)
    return dict(id=row['id'], question=row['question'].translate(table),
                steps=[s.translate(table) for s in row['steps']])


def gold(row):
    return proof.judge(row['question'], row['steps'])


def perturb(group, name):
    """Work with original candidate IDs. A repeated draw gets one extra vote."""
    if name == 'original':
        return group
    if name == 'reverse':
        return group[::-1]
    if name == 'repeat_last':
        return [*group, group[-1]]
    if name == 'deduplicate':
        kept = {}
        for row in group:
            kept.setdefault(tuple(row['steps']), row)
        return list(kept.values())
    if name == 'rename':
        return [rename(row) for row in group]
    raise ValueError(name)


def decide(group, labels, scores=None, cutoff=None):
    if scores is None:
        votes = Counter(row['steps'][-1].strip() for row in group)
        values = [votes[row['steps'][-1].strip()] for row in group]
    else:
        values = [scores[row['id']]['score'] for row in group]
    best = max(values)
    tied = [r['id'] for r, value in zip(group, values) if value == best]
    pick = None if cutoff is not None and best < cutoff else tied[0]
    status = 'rejected' if pick is None else 'wrong' if labels[pick]['first_error'] else 'correct'
    mixed = len({labels[k]['first_error'] == 0 for k in tied}) > 1
    return dict(pick=pick, status=status, mixed=mixed, tied=len(tied)>1)


def transitions(before, after):
    """Rows are old states, columns are new states. Pair by original question ID."""
    if before.keys() != after.keys():
        raise ValueError('Question IDs changed')
    matrix = {a: {b: 0 for b in STATES} for a in STATES}
    changed = []
    for q, old in before.items():
        new = after[q]
        matrix[old['status']][new['status']] += 1
        if old['pick'] != new['pick']:
            changed.append(dict(question=q, before=old['pick'], after=new['pick'],
                                old=old['status'], new=new['status']))
    return dict(matrix=matrix, changed_picks=changed)


def diagnostics(labels, original, current):
    """Each original draw contributes exactly once to first-error metrics."""
    if labels.keys() != original.keys() or labels.keys() != current.keys():
        raise ValueError('Candidate IDs changed')
    bad = {k for k, v in labels.items() if v['first_error']}
    recovered = {k for k in bad if labels[k]['final_ok']}

    def hits(pred):
        return {k for k, v in labels.items() if pred[k]['first_error'] == v['first_error']}

    old, new = hits(original), hits(current)
    return dict(total=len(labels), hits=len(new), bad=len(bad), bad_hits=len(new & bad),
                right_end_wrong_chain=len(recovered), right_end_hits=len(new & recovered),
                fixed=len(new-old), broken=len(old-new),
                changed_labels=sum(original[k]['first_error'] != current[k]['first_error'] for k in labels),
                max_score_delta=max(abs(original[k]['score']-current[k]['score']) for k in labels))


def cached(rows):
    raw = ''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows)
    meta = json.loads((SNAP / 'proof.meta.json').read_text(encoding='utf-8'))
    if sha256(raw.encode()).hexdigest() != meta['inputs']['dev.jsonl']:
        raise ValueError('The stored predictions do not match this development split')
    return proof.keyed(proof.read_jsonl(SNAP / 'proof.jsonl'))


def summary(decisions, baseline):
    total = Counter(d['status'] for d in decisions.values())
    return dict(**{s: total[s] for s in STATES},
                tied=sum(d['tied'] for d in decisions.values()),
                mixed=sum(d['mixed'] for d in decisions.values()),
                **transitions(baseline, decisions))


def rescore(weights, draws, original_rows):
    """Score each appearance, then map exact duplicate chains back to original IDs."""
    pred, canonical = {}, {}
    for row, p in zip(draws, surface.predict(weights, draws), strict=True):
        uid = row['id']
        if pred.setdefault(uid, p) != p:
            raise ValueError('Repeated draw received inconsistent predictions')
        canonical[(row['question'], *row['steps'])] = p
    for row in original_rows:
        uid = row['id']
        if uid not in pred:
            pred[uid] = dict(canonical[(row['question'], *row['steps'])], id=uid)
    return pred


def audit(weights=None):
    if weights is None:
        train = proof.generate('train', seed=42)
        weights = surface.fit(train, [dict(id=r['id'], **gold(r)) for r in train])
    rows = proof.generate('dev', seed=42)
    labels = {r['id']: gold(r) for r in rows}
    scores = {'surface': proof.keyed(surface.predict(weights, rows)),
              'qwen_cache': cached(rows)}
    original = {}
    for name, pred in scores.items():
        original[name] = proof.evaluate(rows, list(pred.values()), CUTOFF)
    # The original ordering defines display numbers. Never regroup on renamed text.
    groups = {}
    for row in rows:
        groups.setdefault(row['question'], []).append(row)
    if len(groups) != 18 or any(len(group) != 4 for group in groups.values()):
        raise ValueError('Unexpected development grouping')
    by_question = dict(enumerate(groups.values(), 1))
    original_decisions = {}
    report = dict(split='dev', templates=3, questions=18, threshold=CUTOFF,
                  original_ids={n: [row['id'] for row in g] for n, g in by_question.items()},
                  cases={})
    for variant in CASES:
        batch = {n: perturb(group, variant) for n, group in by_question.items()}
        draws = [r for g in batch.values() for r in g]
        current = {'surface': rescore(weights, draws, rows)}
        if variant == 'rename':
            for row in draws:
                new = gold(row)
                if any(new[k] != labels[row['id']][k] for k in ('first_error', 'final_ok')):
                    raise ValueError('Renaming changed semantics')
        else:
            # New expressions would require new model inference. Only replay unchanged text.
            current['qwen_cache'] = scores['qwen_cache']
        result = dict(draws=len(draws), methods={}, diagnostics={}, threshold_effect={})
        report['cases'][variant] = result
        policies = {'vote': (None, None)}
        for name, pred in current.items():
            policies[name] = pred, None
            policies[name + '@0.5'] = pred, CUTOFF
            diag = diagnostics(labels, scores[name], pred)
            diag['draw_hits'] = sum(pred[r['id']]['first_error'] == labels[r['id']]['first_error']
                                    for r in draws)
            diag['max_score'] = round(max(p['score'] for p in pred.values()), 9)
            result['diagnostics'][name] = diag

        chosen = {}
        for name, (pred, cutoff) in policies.items():
            chosen[name] = {n: decide(g, labels, pred, cutoff) for n, g in batch.items()}
            if variant == 'original':
                original_decisions[name] = chosen[name]
            result['methods'][name] = summary(chosen[name], original_decisions[name])
        for name in current:
            result['threshold_effect'][name] = transitions(chosen[name], chosen[name + '@0.5'])['matrix']
    # Guard against silent changes in the existing evaluator's voting or selection rules.
    for name, base in original.items():
        for method, key in [('vote', 'vote'), (name, 'model'), (name+'@0.5', 'selective')]:
            found = report['cases']['original']['methods'][method]
            if any(found[s] != base[key][s] for s in STATES):
                raise ValueError(f'Baseline mismatch for {method}')
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--json', action='store_true', help='print full matrices and changed IDs')
    args = parser.parse_args()
    report = audit()
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return
    print('开发集 18 题 · 3 个模板 · 固定权重 · Qwen3 仅复用原分数，改名不回放')
    print('每行与同一策略的原序比较。交对/交错/拒答　错→对　对→错　转拒　解除拒答　换选项数')
    for name, result in report['cases'].items():
        print(f"\n{name}   {result['draws']} 条出现记录")
        for method, r in result['methods'].items():
            m = r['matrix']
            changes = [m['wrong']['correct'], m['correct']['wrong'],
                       m['correct']['rejected'] + m['wrong']['rejected'],
                       m['rejected']['wrong'] + m['rejected']['correct'], len(r['changed_picks'])]
            print(f"{method:15} {r['correct']:2}/{r['wrong']:2}/{r['rejected']:2}",
                  *(f'{v:5}' for v in changes))
        for method, d in result['diagnostics'].items():
            print(f"  {method} 原链首错或全对 {d['hits']}/72，错链 {d['bad_hits']}/51，"
                  f"中途错末式对 {d['right_end_hits']}/30，预测变动 {d['changed_labels']}，"
                  f"最大分差 {d['max_score_delta']:.6f}，按出现计 {d['draw_hits']}/{result['draws']}")
            m = result['threshold_effect'][method]
            print(f"  强制改为阈值 0.5 · 对→拒 {m['correct']['rejected']}，错→拒 {m['wrong']['rejected']}")
    print('\n只用于开发诊断。原链准确率分母固定，重复项会改变按出现次数计的分数。')


if __name__ == '__main__':
    main()
