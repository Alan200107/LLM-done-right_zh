import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const root = new URL('..',import.meta.url);
const text = path => readFileSync(new URL(path, root), 'utf8');
const units = runInNewContext(text('projects/fast-data.js') + '\nfastUnits');
const all = Object.values(units).flat();
const total = a => a.reduce((sum, row) => sum+row[1], 0);

test('Optional route totals include practice and two debugging sessions', () => {
  assert.equal(all.length,40);
  assert.equal(new Set(all.map(row => row[0])).size,all.length);
  assert.equal(total(units.warmup)+total(units.lessons), 480);
  assert.equal(total(units.coding), 240);
  assert.equal(total(units.decoder), 210);
  assert.equal(total(units.decoder.filter(([id]) => id==='g-debug')), 30);
  assert.equal(total(all.filter(([id]) => ['debug','repair'].includes(id))),60);
  for (const [id,minutes,title,task,change,key,...links] of all) {
    assert.ok(minutes>=15 && minutes<=30 && title && task && change && key,id);
    for (const [fragment,label] of links) {
      assert.match(fragment,/^(chapter-0-(4|7|10)|unit-\d+-(read-[1-6]|proof|project)|work-5-5)$/);
      assert.ok(label);
    }
  }
  for (const n of [5,6,7,9,11,19,23,25]) {
    assert.ok(units.lessons.some(x=>x[2].startsWith('第 '+n+' 章')));
  }
});

test('RoPE reset by eight aliases one frequency but reverses the other', () => {
  const answer = units.lessons.find(([id])=>id==='cache')[5];
  const score = (i,j,t) => Math.cos(i*t)*(-Math.sin(j*t)) + Math.sin(i*t)*Math.cos(j*t);
  for (const [den,resetSign] of [[4,1],[3,-1]]) {
    const t=Math.PI/den, expected=Math.sqrt(den===4 ? 2 : 3)/2;
    assert.ok(Math.abs(score(8,7,t)-expected)<1e-12);
    assert.ok(Math.abs(score(0,-1,t)-expected)<1e-12);
    assert.ok(Math.abs(score(0,7,t)-resetSign*expected)<1e-12);
  }
  assert.match(answer,/π\/4.*√2\/2.*π\/3.*√3\/2.*−√3\/2/);
  const step=units.lessons.find(([id])=>id==='step')[5];
  assert.match(step,/η=0\.25.*到零.*η=0 时参数不动.*η=0\.5 时参数反号/);
});

test('Only observed comparisons are invariant, and equivalence is stronger than implication', () => {
  const [, , , task, , answer] = units.lessons.find(([id])=>id==='identify');
  assert.match(task,/已比较的两对/);
  const [before,after] = [...answer.matchAll(/\((\d+,\d+,\d+,\d+)\)/g)].map(m=>m[1].split(',').map(Number));
  const within = ([a,b,c,d]) => [a-b,c-d];
  assert.deepEqual(within(before),within(after));
  assert.ok((before[0]-before[2])*(after[0]-after[2]) < 0);
  const witness = units.lessons.find(([id])=>id==='witness');
  assert.match(witness[3],/等价/);
  const rows = [0,1].flatMap(p=>[0,1].map(q=>[p & q,q & p,p | q,p & q]));
  const first = broken => [1,2,3].find(i=>rows.some(r=>broken(r[i-1],r[i])));
  assert.ok(witness[5].includes('第 '+first((a,b)=>a!==b)+' 步已不等价'));
  assert.ok(witness[5].includes('第 '+first((a,b)=>a&&!b)+' 步才错'));
});

test('Independent student and reference files, standard library alone verifies frozen groups', () => {
  const lab = 'projects/first-lab/';
  const report = execFileSync('python3',['-B',lab+'lab.py','check','--reference'],
    {cwd:root,encoding:'utf8',stdio:'pipe'});
  assert.match(report,/参考版/);
  assert.notEqual(text(lab+'student.py'),text(lab+'reference.py'));
});

test('Existing browser scripts and project entry pages still link to fast route', () => {
  assert.match(text('assets/course.js'),/\['fast','index'\]/);
  assert.match(text('assets/plan.js'),/projects\/fast.html/);
  assert.match(text('projects/index.html'),/fast.html#lab/);
  for (const key of Object.keys(units)) assert.ok(text('projects/fast.html').includes('id="'+key+'"'));
});

test('The optional fortnight schedule reuses all existing slots once with unchanged minutes', () => {
  const html = text('projects/fast.html');
  const agenda = html.split('<details id="two-weeks">')[1].split('</details>')[0];
  const core = [...units.warmup,...units.lessons];
  const minutes = new Map(core.map(([id,m]) => [id,m]));
  const scheduled = [];
  for (const [,ids,duration,row] of agenda.matchAll(/data-units="([^"]+)"><dt>[^<]*· (\d+) 分<\/dt><dd>(.*?)<\/dd>/g)) {
    const day = ids.split(' ');
    const links = [...row.matchAll(/href="#([^"]+)">[^<]* (\d+)<\/a>/g)];
    assert.deepEqual(links.map(([,id,m])=>[id,+m]),day.map(id=>[id,minutes.get(id)]));
    scheduled.push(...day);
    assert.equal(day.reduce((n,id) => n+minutes.get(id),0), +duration);
    assert.ok(+duration<=90);
  }
  assert.deepEqual(scheduled,core.map(([id])=>id));
  const labs = [...agenda.matchAll(/data-lab="([^"]+)"><dt>[^<]*· (\d+) 分/g)];
  assert.deepEqual(labs.map(m=>m[1]),['decoder','coding']);
  for (const [,group,duration] of labs) assert.equal(total(units[group]), +duration);
  const anchors = [...agenda.matchAll(/href="https:\/\/alan200107\.github\.io\/([^"]+)"/g)].map(m=>m[1]);
  const wanted = (book,ids)=>ids.map(id=>book+'-done-right_zh/#'+id);
  assert.deepEqual(anchors.sort(),[...wanted('quantitative-finance',['fast','quick','s4.1','factors2','train']),
                                   ...wanted('operations-research',['fast','ch05-s12','cC-s7'])].sort());
  assert.doesNotMatch(agenda,/<input|<textarea/);
});
