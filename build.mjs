import { readFileSync as read, writeFileSync as write } from "node:fs";
import { strict as assert } from "node:assert";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));

const groups = [[1,4,"概率、信息与表示"],[5,8,"Transformer 的数学结构"],[9,13,"预训练、泛化与规模律"],[14,17,"表达能力与上下文学习"],[18,21,"微调、偏好与策略优化"],[22,25,"生成、推理与统计评估"],[26,28,"训练与推理系统"]];
const ids = new Set(), targets = [], stats = {pages:0, sections:0, cases:0, tests:0, references:0};
const catalog = Array.from({length:28}, (_,i) => {
  const n=i+1;
  const src=read('chapters/'+String(n).padStart(2,'0')+'.js','utf8').trim();
  assert(src.startsWith('book.push(') && src.endsWith(');'));
  const c=JSON.parse(src.slice(10,-2));
  assert.equal(c.n,n);
  const {name,question,starts,labs,q,paper,topic,focus}=c;
  const pages=c.ps.map(p=>p[0]);
  const eg=c.cases.map(({id,title,name,steps,ref})=>{
    assert(!ids.has(id));
    ids.add(id);
    targets.push('e'+ref.replace('.','-'));
    for(const [p,k,t] of steps)assert(pages[p-1] && k && t);
    return [id,title,name,steps.map(s=>s[1]),steps[0][0]];
  });
  const tests=c.ps.slice(q-1,q+2).flatMap(p=>Array.from(p[4].matchAll(/<h4>\d+[　 ]+([\s\S]*?)<\/h4>/g),m=>m[1].replace(/<[^>]*>/g,'')));
  assert.equal(tests.length,12);
  assert.equal(eg.length,c.bridge?8:7);
  const ref=c.papers.map(p=>[p.id,p.ask,p.title,p.author]);
  stats.pages+=pages.length;
  stats.sections+=labs.length;
  stats.cases+=eg.length;
  stats.tests+=tests.length;
  stats.references+=ref.length;
  return {n,name,question,starts,labs,q,paper,topic,focus,pages,eg,tests,ref};
});
for(const id of targets)assert(ids.has(id),id);
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c');
write('assets/catalog.js','const groups='+json(groups)+',catalog='+json(catalog)+';\n');
write('learn/index.zh.html',read('index.html','utf8').replaceAll('href="assets/','href="../assets/').replaceAll('src="assets/','src="../assets/').replaceAll('href="read.html','href="../read.html'));
console.log(stats);
