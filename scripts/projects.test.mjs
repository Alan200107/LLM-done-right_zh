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
