import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createContext,runInContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read=f=>readFileSync(f,'utf8');
function context(){
  // A fake script transport, without a browser, external resources or persistent data.
  const calls=[],log=[],ctx=createContext({
    URL,console,document:{currentScript:{src:'file:///text/assets/common.js'},
      createElement:()=>({}),head:{append:el=>{calls.push(el.src);log.push(el)}}}
  });
  const run=s=>runInContext(s,ctx);
  for(const file of ['catalog','common','labs','plots'])run(read('assets/'+file+'.js'));
  return {run,calls,log,study:run('Study')};
}
test('28 chapters, no eager scripts, valid no-script entry and paper links',()=>{
  const html=read('read.html');
  assert.doesNotMatch(html,/<script[^>]+chapters\/|v1v1/);
  assert.match(html,/<noscript><style>#opening,[^}]*display:none!important/);
  assert.equal((html.match(/class="slip"/g)||[]).length,95);
  assert.match(html,/1512\.03385v1#page=2/);
  assert.match(html,/1512\.03385v1#page=3/);
  assert.match(html,/id="lite-r02-05"[^]*?href="https:\/\/doi\.org\/10\.1162\/089976698300017746"/);
  assert.match(read('learn/index.zh.html'),/\.\.\/read.html\?entry=learn#review-paperlist/);
  const {run}=context();
  assert.deepEqual([...run('catalog[16].prereq')],[4,5,6,16]);
  assert.equal(run('catalog[27].math'),'二次规划');
  assert.equal(run('catalog.reduce((sum,c)=>sum+c.pages.length,0)'),1090);
});
test('chapter loading shares concurrent work, retries network errors and keeps file URLs',async()=>{
  const {study,calls,log}=context();
  assert.equal(calls.length,0);
  let ok=false;
  const open=()=>study.script('chapters/07.js',()=>ok);
  const first=open(),next=open();
  assert.equal(first,next);
  assert.deepEqual(calls,['file:///text/chapters/07.js']);
  log[0].onerror();
  await assert.rejects(first);
  const again=open();ok=true;log[1].onload();
  await again;await open();assert.equal(calls.length,2);
});
test('7 search shards, safe literal highlighting and cross-chapter content',async()=>{
  const {study,run,log,calls}=context();
  const ready=study.loadIndex();
  for(const el of log){run(read(el.src.slice('file:///text/'.length)));el.onload()}
  await ready;await study.loadIndex();
  assert.equal(calls.length,7);
  assert(study.results(['自然梯度']).some(x=>x.dest==='review-r02-05'));
  assert(study.results(['完全相关','专家']).some(x=>x.n===8));
  assert(study.results(['投机','接受']).some(x=>x.n===22));
  assert.equal(study.highlight('<x&y>.*',['.*']),'&lt;x&amp;y&gt;<mark>.*</mark>');
  assert.equal(study.highlight('a<b',['<']),'a<mark>&lt;</mark>b');
});
test('legacy bookmarks, inserted paragraphs, edits and repeated blocks',()=>{
  const {study}=context();
  function blocks(...values){
    const children=values.map(textContent=>({tagName:'P',dataset:{},textContent}));
    study.assignIds({children});return children;
  }
  const old=blocks('甲','乙','乙'),changed=blocks('新','甲','乙','乙');
  assert.notEqual(old[1].dataset.pid,old[2].dataset.pid);
  assert.equal(study.locate(changed,{j:1,pid:old[1].dataset.pid}),changed[2]);
  assert.equal(study.locate(old,{j:1}),old[1]);
  assert.equal(study.locate(changed,{j:1,pid:'removed'}),undefined);
});
test('merge respects newer progress, unions lists and keeps cancelled review plans',()=>{
  const {study}=context();
  const state=(n,time)=>({
    at:{[n]:{n,p:2,time}},seen:{1:[n]},finish:{[n]:true},fav:[{n,p:2,time}],log:[{n,p:2,time}],
    review:{hist:['q'+n+'-1'],last:'q'+n+'-1',seen:['q'+n+'-1'],later:['e'+n+'-1'],plans:{'q1-1':{at:n===1?1:0,set:time}},time}
  });
  const a=state(1,10),b=state(2,30);
  b.at[1]={n:1,p:3,time:17};
  const s=study.merged(a,b);
  assert.equal(s.last,2);assert.equal(s.at[1].p,3);
  assert.equal(s.fav.length,2);assert.deepEqual([...s.seen[1]],[1,2]);
  assert.equal(s.review.later.length,2);assert.equal(s.review.hist[0],'q2-1');
  assert.equal(s.finish[1]&&s.finish[2],true);
  assert(study.due(a.review,'q1-1'));assert(!study.due(s.review,'q1-1'));
  assert.equal(study.merged(s,b).fav.length,2);
  assert.equal(study.merged(s,b).log.length,2);
});
test('26 diagrams render endpoints and defaults, including softmax overflow',()=>{
  const {run}=context();
  for(let n=3;n<=28;n++){
    const row=run('labs['+n+']');
    for(const value of [row[4],row[7],row[5]]){
      const svg=run('trialPlot('+n+','+value+')');
      assert.match(svg,/<svg [^>]+role="img"/);
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    }
  }
});
test('independent Python checks agree with each displayed default',()=>{
  const {run}=context();
  const lines=execFileSync('python3',['scripts/check.py'],{encoding:'utf8'}).trim().split('\n');
  assert.equal(lines.length,28);
  for(const line of lines){
    const [n,...values]=line.split(' ').map(Number),lab=run('labs['+n+']');
    const rows=n===1?run('prefixTrial(.25,10)').map(x=>['',x]):
      n===2?run('lossTrial(.75,.25,9,.2,.21).flat()').map(x=>['',x]):lab[10](lab[7]);
    assert.equal(values.length,rows.length);
    values.forEach((x,i)=>assert(Math.abs(x-rows[i][1])<1e-8,'chapter '+n));
  }
});

test('completion retires a due card, keeps independent favorites and survives backup merge',()=>{
  const {study}=context(),id='e2-1';
  const make=()=>({seen:[],later:[id],scope:'due',plans:{[id]:{at:1,set:10}},hist:[id]});
  const r=make(),old=make(),pool=()=>[id].filter(k=>study.due(r,k));
  assert.equal(pool().length,1);
  assert.match(study.planLabel(r,id),/已到期/);
  study.complete(r,id);
  assert.equal(pool().length,0);
  assert.equal(r.plans[id].at,0);
  assert.deepEqual(r.seen,[id]);assert.deepEqual(r.later,[id]);
  const state=review=>({seen:{},at:{},finish:{},fav:[],log:[],review});
  for(const [a,b] of [[r,old],[old,r]])assert(!study.due(study.merged(state(a),state(b)).review,id));
  study.plan(r,id,3);
  const scheduled=r.plans[id].at;
  assert(scheduled>Date.now());assert.match(study.planLabel(r,id),/计划/);
  study.complete(r,id);
  assert.equal(r.plans[id].at,scheduled);
  assert.deepEqual(r.seen,[id]);
  study.plan(r,id,0);assert.equal(study.planLabel(r,id),'');
});
test('review shortcuts leave Space, typing and modifier keys alone, including out-of-pool navigation',()=>{
  const {study}=context(),pool=['A','B','C'];
  const key=(key,options={})=>study.reviewKey({key,target:{closest:()=>null},...options},'q');
  assert.equal(key(' '),'');assert.equal(key('a'),'solution');assert.equal(key('a',{ctrlKey:true}),'');
  assert.equal(key('a',{isComposing:true}),'');assert.equal(key('a',{repeat:true}),'');
  assert.equal(key('ArrowRight',{target:{closest:()=>true}}),'');
  assert.equal(key('ArrowLeft'),'prev');assert.equal(key('ArrowRight'),'next');
  assert.equal(study.neighbor([],null,-1),undefined);
  for(const [item,step,want] of [['other',-1,'C'],['other',1,'A'],['A',-1,'C'],['C',1,'A']]){
    assert.equal(study.neighbor(pool,item,step),want);
  }
});
test('review search loads the chosen part only, drops obsolete requests, recovers from an error, and paints warm results once',async()=>{
  const {study,log,run}=context(),box={isConnected:true},notes=[];
  const request=()=>study.indexedSearch(box,['投机'],22,s=>notes.push(s));
  const a=request(),b=request();
  assert.equal(log.length,1);assert(log[0].src.endsWith('search/6.js'));
  log[0].onerror();
  await Promise.all([a,b]);
  assert.equal(notes.length,3);
  assert.match(notes[0],/正在载入/);assert.match(notes.at(-1),/未载入/);
  const retry=request();
  run(read('assets/search/6.js'));log[1].onload();
  await retry;assert.equal(notes.at(-1),'');
  notes.length=0;
  await request();assert.deepEqual(notes,['']);assert.equal(log.length,2);
  assert(study.body({id:'lab22',n:22,page:20}).length>20);
  assert(study.body({id:'q22-1',n:22}).length>20);
});
test('snippets cover far-apart literal hits, preserve searchable TeX and escape markup',()=>{
  const {study}=context(),raw='目标'+'甲'.repeat(260)+'<img>草稿';
  const clipped=study.snippet(raw,['目标','草稿']);
  assert(clipped.length<140);
  const html=study.highlight(clipped,['目标','草稿']);
  assert.match(html,/<mark>目标<\/mark>.*&lt;img&gt;<mark>草稿<\/mark>/);
  const formula='概率 \\left(x\\right)';
  assert.equal(study.snippet(formula,['概率']),'概率 (x)');
  assert(study.snippet(formula,['\\left']).includes('\\left'));
});
test('both reader and guide use distinct titles for labs, bridges and topics',()=>{
  const {study,run}=context();
  const c=run('catalog[5]');
  for(const slug of ['bridge','topic']){
    const label=study.spot(c,{p:c[slug][0],slug});
    assert.equal(label.slug,slug);assert(label.title.includes(c[slug][1]));
  }
  assert(study.spot(c,{p:c.practice[1],slug:'lab'}).title.includes(c.practice[0]));
  const first=run('catalog[0]');
  assert.equal(first.widgets.length,2);
  for(const [p,t] of first.widgets)assert.equal(study.spot(first,{p,slug:'lab'}).title,'动手验算　'+t);
  assert.match(read('read.html'),/<meta name="theme-color"/);
});
test('moving the chapter 14 slider preserves all 998 background samples and uses only value updates',()=>{
  const {run}=context();
  run(`
    const el=()=>({setAttribute(k,v){this[k]=String(v)}});
    const svg=el(),cursor=el(),axis=el(),dots=[el(),el()],labels=[el(),el()];
    let count=0,art='';
    const root={
      set innerHTML(s){count++;art=s},
      querySelector:s=>s==='svg'?svg:s==='.cursor path'?cursor:axis,
      querySelectorAll:s=>s==='.cursor circle'?dots:labels
    };
    const update=mountPlot(root,14,100),same=chartFor(14);
    for(let n=2;n<=500;n++)update(n,labs[14][10](n));
  `);
  assert.equal(run('count'),1);
  assert.equal(run('art').match(/<circle /g).length,998+2);
  assert.equal(run('chartFor(14)===same'),true);
  assert.equal(run('dots[0].cx'),'322');
  assert.match(run('svg["aria-label"]'),/500/);
  assert.match(run('labels[1].textContent'),/0.002/);
});
