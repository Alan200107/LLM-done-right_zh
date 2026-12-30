// Bundles are classic scripts so they also load from an unzipped file:// copy.
// Use the TeX annotation in checked-in MathML as the equation's cache key.
import {strict as assert} from 'node:assert';
import {existsSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const source=math=>{
  const m=math.match(/^<math\b[^]*?<annotation encoding="application\/x-tex">([^]*?)<\/annotation><\/semantics><\/math>$/);
  assert(m&&!/<(?:script|merror|a|style)\b|\son\w+=|href=/i.test(math),'复习卡公式无效 '+math.slice(-200));
  return m[1].replaceAll('&#39;',"'").replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
};
const read=path=>readFileSync(path,'utf8').trim();
export function compileCards(chapter,keys,check){
  const input='map/cards/'+chapter+'.txt',file='assets/review/'+chapter+'.js';
  const prefix='MapReview["'+chapter+'"]=';
  const cache=new Map();
  if(existsSync(file)){
    const old=read(file);
    assert(old.startsWith(prefix)&&old.endsWith(';'),file);
    for(const [lines] of Object.values(JSON.parse(old.slice(prefix.length,-1)))){
      for(const math of lines)cache.set(source(math),math);
    }
  }
  const seen=new Map(),missing=new Set();
  for(const line of read(input).split(/\r?\n/)){
    const fields=line.split('|').map(s=>s.trim());
    const [key,tex,idea,demo]=fields,where=input+' 第 '+key+' 项';
    assert(fields.length===4&&fields.every(Boolean)&&!seen.has(key),where+' 格式或编号');
    const eq=tex.split('；').map(s=>s.trim());
    assert(eq.every(t=>t&&!t.includes('$')),where+' 公式');
    assert(idea.length>=10&&demo.length>=10&&!/[$\\]/.test(idea+demo),where+' 解释或例子');
    for(const t of eq)if(!cache.has(t))missing.add(t);
    seen.set(key,[eq,idea,demo]);
  }
  assert.deepEqual([...seen.keys()],keys,input+' 与知识点不符');
  if(missing.size){
    assert(!check,input+' 新增公式请先运行 node build.mjs');
    const batch=[...missing];
    const p=spawnSync('pandoc',['-f','markdown','-t','html','--mathml','--wrap=none'],{
      input:batch.map(t=>'$'+t+'$').join('\n\n'),encoding:'utf8',maxBuffer:8*1024*1024});
    if(p.error)throw p.error;
    assert(p.status===0&&!p.stderr,input+' '+p.stderr);
    const results=p.stdout.match(/<math\b[^]*?<\/math>/g)||[];
    assert.equal(results.length,batch.length,input+' 公式转换不完整');
    for(const [i,math] of results.entries()){
      assert.equal(source(math),batch[i],input);
      cache.set(batch[i],math);
    }
  }
  const rows={};
  for(const [key,[eq,idea,demo]] of seen)rows[key]=[eq.map(t=>cache.get(t)),idea,demo];
  return [file,prefix+JSON.stringify(rows).replaceAll('<','\\u003c')+';\n'];
}
