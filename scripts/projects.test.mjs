import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = f => readFileSync(new URL('../projects/' + f, import.meta.url), 'utf8');
const run = (...args) => execFileSync('python3', ['-B', ...args],
  {cwd: new URL('..', import.meta.url), encoding: 'utf8', stdio: 'pipe'});
const {logic, search} = runInNewContext(read('pilot.js') + '\npilot');
const lookup = runInNewContext(read('docs.js') + '\n' + read('live.js') + '\nliveSearch');

for (const task of ['proof-check', 'math-search']) {
  test('Project unit tests: ' + task, () => run('-m','unittest','discover','-s','projects/' + task));
}

test('Rebuild both baselines, compare every prediction and check the offline search index', () => {
  assert.match(run('projects/replay.py'), /OK: 72 chains \/ 24 queries/);
  assert.match(run('projects/export_docs.py', '--check'), /168 sections/);
});

test('First-error counts, grouped decisions and tie sensitivity', () => {
  const cases = logic.cases;
  assert.equal(cases.length, 72);
  assert.equal(cases.filter(x => x.final_ok && x.first_error).length, 30);
  for (const j of [0,1]) {
    const brier = cases.reduce((s,c)=>s+(c.scores[j]-Number(c.first_error===0))**2,0)/cases.length;
    assert.ok(Math.abs(logic.runs[j].brier-brier) < 1e-6);
    assert.equal(logic.runs[j].coverage,Number((15/18).toFixed(6)));
    const atHalf = logic.runs[j].selective;
    assert.equal(atHalf.accepted_precision, j ? Number((8/18).toFixed(6)) : null);
    assert.equal(atHalf.rejected, j ? 0 : 18);
    assert.equal(cases.filter(x => x.first_error === x.predicted[j]).length, [33,46][j]);
    let tied = 0, mixed = 0, expected = 0, delivered = 0;
    for (let i=0; i<cases.length; i+=4) {
      const g = cases.slice(i, i+4);
      assert.equal(new Set(g.map(x => x.question)).size, 1);
      const max = Math.max(...g.map(x => x.scores[j]));
      const top = g.filter(x => x.scores[j] === max);
      const p = top.filter(x => !x.first_error).length / top.length;
      tied += Number(top.length > 1);
      mixed += Number(p > 0 && p < 1);
      expected += p;
      delivered += Number(!top[0].first_error);
    }
    assert.deepEqual([tied, mixed, delivered], j ? [15,10,8] : [4,0,9]);
    assert.ok(Math.abs(expected - (j ? 28/3 : 9)) < 1e-9);
  }
});

test('Browser ranking agrees with the recorded BM25, including source links', () => {
  assert.equal(search.cases.length, 24);
  assert.equal(lookup('12345').length, 0);
  assert.equal(search.cases.filter(x => x.first.submission !== x.first.reverse).length, 7);
  for (const [name, hits] of Object.entries({bm25:10,rerank:10,submission:13,reverse:12})) {
    assert.equal(search.cases.filter(x => x.ranks[name] === 1).length, hits);
  }
  for (const q of search.cases) {
    const ranking = lookup(q.text, 20);
    const top = ranking[0];
    assert.deepEqual([top.n,top.i,top.title], [...search.lookup[q.first.bm25]]);
    const [n, i] = search.lookup[q.positive];
    const idx = ranking.findIndex(row => row.n === n && row.i === i);
    assert.equal(idx === -1 ? null : idx+1, q.ranks.bm25);
  }
});

test('Paired retrieval report uses per-query rank contributions, including misses', () => {
  const rr = rank => rank && rank <= 10 ? 1 / rank : 0;
  for (const method of ['rerank', 'submission', 'reverse']) {
    const report = search.paired[method];
    assert.equal(report.changed_pools, 0);
    assert.equal(report.mode, 'rerank');
    assert.equal(report.coverage_at_20.bm25_hits, 21);
    for (const [chapter, row] of [['all',report], ...Object.entries(report.by_chapter)]) {
      const qs = search.cases.filter(q=>chapter === 'all' || q.chapter === +chapter);
      const d = qs.reduce((s,q)=>s+rr(q.ranks[method])-rr(q.ranks.bm25),0) / qs.length;
      assert.ok(Math.abs(row.mrr10_delta - d) <= 5e-10);
      const counts = row.top1;
      assert.equal(counts.wrong_to_correct,qs.filter(q=>q.ranks.bm25!==1 && q.ranks[method]===1).length);
      assert.equal(counts.correct_to_wrong,qs.filter(q=>q.ranks.bm25===1 && q.ranks[method]!==1).length);
      assert.equal(counts.unchanged,counts.both_hit+counts.both_miss);
      assert.equal(counts.unchanged+counts.wrong_to_correct+counts.correct_to_wrong,qs.length);
    }
  }
  for (const [i,left,right] of [[2,4,1],[11,1,10],[22,16,5],[4,null,null]]) {
    const ranks = search.cases[i-1].ranks;
    assert.deepEqual([ranks.bm25,ranks.rerank],[left,right]);
  }
});
