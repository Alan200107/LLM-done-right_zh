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
  return {ctx,run,calls,log,study:run('Study')};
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
  assert.deepEqual([...run('catalog[16].prereq')],[4,5,6,7]);
  assert.equal(run('catalog[27].math'),'二次规划');
  assert.equal(run('catalog.reduce((sum,c)=>sum+c.pages.length,0)'),1090);
});
test('the job track is closed under prerequisites and the two elective groups complete the original book',()=>{
  const {study,run}=context();
  const core=[...study.core],extra=study.extra.flatMap(([,ns])=>ns);
  assert.equal(core.length,20);
  assert.deepEqual([...core,...extra].sort((a,b)=>a-b),Array.from({length:28},(_,i)=>i+1));
  const catalog=run('catalog');
  for(const [i,n] of core.entries()){
    for(const k of catalog[n-1].prereq)assert(core.slice(0,i).includes(k),'missing '+k+' before '+n);
    assert.equal(study.following(n),core[i+1]);
  }
  for(const [,ns] of study.extra)for(const [i,n] of ns.entries()){
    assert(study.optional(n));
    assert.equal(study.following(n),ns[i+1]);
    for(const k of catalog[n-1].prereq)assert(core.includes(k)||ns.slice(0,i).includes(k));
  }
});
test('all five main-track skips have a direct review link and no required elective links',()=>{
  const {study}=context(),jumps=[];
  for(const [i,n] of study.core.entries()){
    const c=JSON.parse(read('chapters/'+String(n).padStart(2,'0')+'.js').trim().slice(10,-2));
    const previous=study.core[i-1];
    if(previous&&n>previous+1){
      jumps.push(n);
      assert(c.ps[1][4].includes('主线衔接'));
      assert(c.ps[1][4].includes('href="#c'+previous+'p'));
    }
    for(const page of c.ps)for(const [,to,title] of page[4].matchAll(/href="#c(\d+)p[^"]*">([^<]+)/g)){
      if(study.optional(+to))assert.match(title,/选读/,n+' → '+to);
    }
  }
  assert.deepEqual(jumps,[9,11,15,18,27]);
});
test('a core example can continue on the main path even when its related case is optional',()=>{
  const {run}=reviewShell('#contents');
  run('rvInit()');
  for(const n of run('Study.core'))run(read('chapters/'+String(n).padStart(2,'0')+'.js'));
  const refs=run(`rvData.e.filter(x=>!Study.optional(x.n)&&Study.optional(+x.ref.split('.')[0]))
    .map(x=>[x.id,'e'+x.ref.replace('.','-'),worked(x)])`);
  assert(refs.length>0);
  for(const [id,optional,html] of refs){
    const links=[...html.matchAll(/class="egnext" data-recap="([^"]+)"><small>([^<]*)/g)];
    assert.equal(links.length,2,id);
    assert.match(links[0][2],/继续主线/);
    assert.equal(run('Study.optional(rvData.id["'+links[0][1]+'"].n)'),false);
    assert.equal(links[1][1],optional);
    assert.match(links[1][2],/选读延伸/);
  }
});
test('every chapter guide links to its own derivations and all 26 checkpoints have a stable destination',()=>{
  for(let n=1;n<=28;n++){
    const c=JSON.parse(read('chapters/'+String(n).padStart(2,'0')+'.js').trim().slice(10,-2));
    const guide=c.ps[1][4],intro=guide.match(/<p\b[^>]*>(.*?)<\/p>/)[1];
    assert.equal(intro.replace(/<[^>]+>/g,''),c.focus);
    const pages=Array.from(intro.matchAll(/href="#p(\d+)"/g),m=>+m[1]);
    assert(pages.length>=2&&pages.every(p=>p>=3&&p<c.paper),String(n));
    if(n<3)continue;
    const [,dest,page,pid]=guide.match(/href="#c(\d+)p(\d+)~([\w.-]+)"/);
    assert.equal(+dest,n);
    assert.equal(+page,c.paper);
    assert.match(c.ps[page-1][4].split('data-pid="'+pid+'"')[1].slice(0,50),/检验题/);
    assert.equal(guide.includes('合上书后试一试'),n>=23);
  }
});
test('chapter zero has standalone math lessons, links and notes outside the plan budget',()=>{
  const {run,study}=context();
  for(const file of ['problems','plan','basics'])run(read('assets/'+file+'.js'));
  run("const C=[null,...catalog],heading=()=>'',readTo=()=>'';Plan.load({})");
  assert.equal((run("Plan.render('chapter-0')").match(/class="unitPlanRow/g)||[]).length,20);
  const related=new Set();
  for(const x of run('foundations')){
    const route='chapter-0-'+x.id;
    assert(study.trainRoute(route));
    const lesson=run("Plan.render('"+route+"')");
    assert.doesNotMatch(lesson,/plan-minutes|unitBudget|小时|分钟|undefined/);
    assert.match(lesson,/看提示[\s\S]+核对答案与推导/);
    assert.equal((lesson.match(/class="baseMath"/g)||[]).length,Object.values(x).flat().filter(s=>typeof s==='string').join('').split('$').length>>1);
    for(const n of x.links){
      related.add(n);
      assert.ok(lesson.includes('href="#unit-'+n+'"'));
      assert.ok(run("Plan.render('unit-"+n+"')").includes('href="#'+route+'"'));
    }
  }
  assert.equal(related.size,28);
  assert.ok(study.results(['贝叶斯','条件概率']).some(r=>r.dest==='chapter-0-4'));
  for(const id of ['chapter-0-21','chapter-0-0','chapter-00','chapter-0-01','chapter-0-1-read'])assert.equal(study.trainRoute(id),false);
  run("Plan.load({plan:{'5-diagnose':{v:true,t:1},'5-minutes':{v:138,t:2},'0-4-read':{v:true,t:3},'0-4-note':{v:'<x>',t:4},'0-4-minutes':{v:100,t:5}}})");
  const plan=run("Plan.render('plan')");
  assert.match(plan,/0 \/ 28 章已完成/);
  assert.match(plan,/1 \/ 20 节已读/);
  assert.match(plan,/预计余量 8 小时 22 分/);
  assert.match(plan,/href="#unit-5-read"/);
  assert.match(run("Plan.render('chapter-0-4')"),/&lt;x&gt;/);
  run("Plan.load({plan:{'0-20-read':{v:true,t:20},'0-20-note':{v:'方差未变',t:21}}})");
  assert.match(run("Plan.render('chapter-0-20')"),/方差未变/);
  assert.match(run("Plan.render('plan')"),/href="#unit-1"/);
  assert.equal(study.planLog({'0-4-minutes':{v:10,t:6}})['0-4-minutes'],undefined);
});
test('compact text covers 28 chapters and 168 sections in 72 hours plus 8 hours of reserve',()=>{
  const {run}=context();
  for(const file of ['problems','plan'])run(read('assets/'+file+'.js'));
  run("const C=[null,...catalog],heading=()=>'',readTo=(dest,label)=>'<a href=\"#'+dest+'\">'+label+'</a>';Plan.load({})");
  const units=run('compactBook');
  assert.deepEqual(Array.from(units,d=>d.n),Array.from({length:28},(_,i)=>i+1));
  let minutes=0,cases=0,papers=0;
  for(const [i,d] of units.entries()){
    const route='unit-'+(i+1),html=run("Plan.render('"+route+"')");
    assert.ok(run("Study.planRoute('"+route+"-read')"));
    assert.equal((html.match(/type="checkbox"/g)||[]).length,10);
    assert.equal((html.match(/<h4>/g)||[]).length,6);
    assert.equal((html.match(/data-kind="quiz"/g)||[]).length,12);
    cases+=(html.match(/data-kind="case"/g)||[]).length;
    papers+=(html.match(/data-kind="paper"/g)||[]).length;
    assert.doesNotMatch(html,/NaN 分钟|undefined|<details[^>]* open/);
    assert.equal((html.match(/class="planTask"/g)||[]).length,7);
    const c=run('catalog['+(d.n-1)+']');
    assert.ok(html.includes('class="mathBridge"'));
    assert.ok(html.includes(run('Study.esc')(d.bridge)));
    for(const [j,p] of c.starts.entries()){
      assert.ok(html.includes('#c'+d.n+'p'+p+'"'));
      assert.ok(html.includes('id="step-read-'+(j+1)+'"'));
      assert.ok(run("Study.trainRoute('"+route+"-read-"+(j+1)+"')"));
    }
    assert.deepEqual(c.planPages,d.pages);
    for(const p of d.pages)assert.ok(html.includes('#c'+d.n+'p'+p+'"'));
    for(const k of [0,d.math,d.applied])assert.ok(html.includes('href="#work-'+d.n+'-'+k+'"'));
    const t=[...html.matchAll(/class="stepBar"><span>(\d+) 分钟/g)].reduce((v,m)=>v+Number(m[1]),0);
    assert.ok(t===150||t===160);
    minutes+=t;
  }
  assert.deepEqual([minutes,cases,papers],[4320,198,95]);
  for(const invalid of ['unit-0','unit-29','unit-4-foo','unit-4-read-7','unit-4-proof-1'])assert.equal(run("Study.trainRoute('"+invalid+"')"),false);
  assert.equal((run("Plan.render('plan')").match(/class="unitPlanRow/g)||[]).length,28);
  run("Plan.load({plan:{'8-diagnose':{v:true,t:42},'8-minutes':{v:180,t:44}}})");
  assert.match(run("Plan.render('plan')"),/href="#unit-8-read"/);
  assert.match(run("Plan.render('plan')"),/预计余量 7 小时 30 分/);
  const ticks=[...run("Plan.render('unit-8')").matchAll(/id="tick-([a-z]+)"/g)];
  const plan=Object.fromEntries(ticks.map(([,k])=>['8-'+k,{v:true,t:60}]));
  run('Plan.load('+JSON.stringify({plan})+')');
  assert.match(run("Plan.render('plan')"),/href="#unit-9"[^>]*>开始学习/);
});
test('all compact tracks expose both hints, separate solutions, and copy only the assignment',async()=>{
  const {ctx,run,study}=context();
  let copied;
  const nodes={};
  Object.assign(ctx,{$:key=>nodes[key]??={},navigator:{clipboard:{writeText:t=>{copied=t}}},
    reading:{querySelector:()=>({querySelectorAll:()=>[]})}});
  for(const file of ['problems','plan'])run(read('assets/'+file+'.js'));
  run("const C=[null,...catalog],readTo=()=>'';let view;Plan.load({})");
  for(const [i,d] of run('compactBook').entries()){
    const html=run("view='unit-"+d.n+"-project';Plan.mount();Plan.render(view)");
    const tasks=run('problems['+i+'].tasks');
    const quick=html.split('id="step-others"')[1].split('id="step-project"')[0];
    for(const word of ['提示 1','提示 2','回看精讲','核对变式答案'])assert.equal(quick.split('<summary>'+word).length-1,4);
    for(const [j,t] of tasks.entries()){
      if([d.math,d.applied].includes(j+1))continue;
      for(const s of [t[3],t[4],d.sections[t[1]-1]])assert.ok(quick.includes(study.esc(s)),d.n+'-'+(j+1));
    }
    await nodes.copyPlan.onclick();
    assert.ok(copied.includes(d.project));
    for(const s of [d.projectHint,d.check,...d.probe,d.exitHint,d.answer,...run('problems['+i+'].project.review')]){
      assert.ok(html.includes(study.esc(s)),d.n+' missing material');
      assert.ok(!copied.includes(s),d.n+' leaked material');
    }
  }
});
test('automatic recommendations skip electives, honor scheduled reviews and allow completion',()=>{
  const {run}=context();
  run(read('assets/problems.js'));run(read('assets/plan.js'));run(read('assets/course.js'));
  run("const C=[null,...catalog],num=String,head=s=>s,readTo=()=>'',heading=()=>'',resume=()=>'',view='today';let items={};"+
      "const finishChapter=n=>{for(let k=0;k<=8;k++)items['work-'+n+'-'+k]={time:40,...(k?{log:[[40,3]]}:{answers:[0,0,0]})}};"+
      "const home=last=>{Course.load({training:{items,last}});return Course.render(view).split('focusPanel')[1].split('</section>')[0]}");
  assert.match(run("finishChapter(7);home('work-7-8')"),/href="#work-9-0"/);
  assert.match(run("home('work-8-5')"),/href="#work-8-5"/);
  assert.match(run("Study.core.forEach(finishChapter);home('work-27-8')"),/主线训练已完成/);
  assert.match(run("items['work-8-7']={time:50,at:1,log:[[50,1]]};home('work-27-8')"),/到期复习[^]*href="#work-8-7"/);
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
test('Shared-pool overlap bounds and the original VJP, risk and weighting anchors',()=>{
  const chapter=n=>JSON.parse(read('chapters/'+n+'.js').trim().slice(10,-2));
  const {cases}=chapter('25');
  const overlap=cases.find(x=>x.id==='e25-2').lim;
  for(const n of [80,100]){
    // Two 60-element success sets squeezed against opposite ends of the eligible range.
    const eligible=Array.from({length:n},(_,i)=>i);
    const a=new Set(eligible.slice(0,60)), b=eligible.slice(-60);
    assert.ok(overlap.includes('60+60−'+n+'='+b.filter(i=>a.has(i)).length));
  }
  assert.equal(cases.find(x=>x.id==='e25-5').anchors[23],'b7bucea');
  for(const [n,p,id] of [['05',21,'bhuqf06'],['23',29,'b1x28s8q'],['23',36,'bnimdvg']]){
    assert.ok(chapter(n).ps[p-1][4].includes('data-pid="'+id+'"'));
  }
});
test('A row shift can preserve causal outputs without preserving cached keys',()=>{
  const chapter=n=>JSON.parse(read('chapters/'+n+'.js').trim().slice(10,-2));
  const keys=x=>x.map(v=>v+x.reduce((a,b)=>a+b,0));
  const p=([a,b])=>Math.exp(b)/(Math.exp(a)+Math.exp(b));
  const [old]=keys([0]), full=keys([0,1]);
  assert.ok(Math.abs(p(full)-p([0,1]))<1e-15);
  const example=chapter('27').ps[12][4];
  for(const result of [p(full),p([old,full[1]])]) assert.ok(example.includes('≈'+result.toFixed(3)));
  assert.ok(p([old,full[1]])-p(full)>0.14);
  const f=Math.fround, v=2**24;
  assert.equal(f(f(v+1)-v),0);
  assert.equal(f(v+f(1-v)),1);
  assert.ok(JSON.parse(read('compact-book.json'))[26].proof[3].includes('0 和约 1/3'));
  for(const [n,page,pid] of [['07',13,'b1nac0ps'],['27',13,'bfvodvk'],['27',13,'b19v6fs9'],
                             ['27',15,'bz2a4zt'],['28',5,'bhwhrf5'],['28',5,'buj3t4h']]){
    assert.ok(chapter(n).ps[page-1][4].includes('data-pid="'+pid+'"'));
  }
  assert.equal(chapter('07').cases.find(c=>c.id==='e7-3').anchors[16],'bdj6fxk');
});
test('Self-sampling entropy and a correct-answer event cannot replace supervised likelihoods',()=>{
  const chapter=n=>JSON.parse(read('chapters/'+n+'.js').trim().slice(10,-2));
  const q=[.01,.99], entropy=-q.reduce((s,x)=>s+x*Math.log(x),0);
  const wrong=Math.sqrt(entropy/2);
  assert.ok(wrong < 1-q[0] && 1-q[0] <= Math.sqrt(-Math.log(q[0])/2));
  assert.ok(chapter('02').ps[8][4].includes('≈'+wrong.toFixed(3)));
  const answer=chapter('18').cases.find(x=>x.id==='e18-1');
  for(const p of [.4+.4,.4]) assert.ok(answer.steps[0][2].includes('≈'+(-Math.log(p)).toFixed(3)));
  assert.equal(answer.anchors[3],'bjvv32p');
  assert.equal(chapter('09').paperAnchors[17],'bjmuv7a');
});
test('New prefix weights recover the exact gain, and EOS odds survive a preceding fork',()=>{
  const chapter=n=>JSON.parse(read('chapters/'+n+'.js').trim().slice(10,-2));
  const p=.5,q=.6;
  const increment=weight=>p*(q-p)+weight*(q-p);
  assert.ok(Math.abs(increment(q)-(q*q-p*p))<1e-12);
  assert.ok(increment(p)<increment(q));
  const page=chapter(20).ps[12][4];
  for(const w of [p,q]) assert.ok(page.includes(increment(w).toFixed(2)));
  const dpo=chapter(21).cases.find(x=>x.id==='e21-3');
  const odds=(.75*.6/(.5*.4))/(.25*.5/(.5*.5));
  assert.ok(dpo.steps.find(([p])=>p===14)[2].includes('ln '+odds.toFixed(1)));
  assert.equal(dpo.anchors[14],'b18usud2');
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
test('every slider step has valid coordinates and preserves the mathematical constraints',()=>{
  const {run}=context();
  for(let n=3;n<=28;n++){
    const [,,,,lo,hi,step,,,,calc]=run('labs['+n+']');
    const {frame}=run('chartFor('+n+')');
    for(let i=0;i<=Math.round((hi-lo)/step);i++){
      const x=+(lo+step*i).toFixed(6),rows=calc(x),{px,points,label}=frame(x,rows);
      const where='chapter '+n+' at '+x;
      assert(px>=54&&px<=322,where);
      assert.doesNotMatch(label,/undefined|NaN|Infinity/,where);
      for(const {py} of points)assert((n===27&&py===null)||(py!==null&&py>=18&&py<=148),where);
      const values=rows.map(r=>r[1]);
      // In chapter 27 only the deliberately naive expression may overflow.
      assert(values.every((v,j)=>Number.isFinite(v)||(n===27&&j===2&&x>=710)),where);
      const [a,b,c]=values;
      const same=(u,v)=>assert(Math.abs(u-v)<1e-10,where);
      if(n===3)same(a+b,c);
      if(n===5)same(2*a+b,1);
      if(n===6){same(a,c);same(b,c)}
      if(n===7){same(a,0);assert(b>=0&&b<c)}
      if(n===9)same(b**4,c);
      if(n===15){same(a+b,1);same(.75*a+.25*b,c)}
      if(n===17)same(a-b,c);
      if(n===20)same(b-a,c);
      if(n===21)same(a-b,c);
      if(n===22)same(a+b+c,1);
      if(n===23)assert(c>=Math.max(a,b));
      if(n===24){same(a+b,.5);same(2*b,c)}
      if(n===25)same(a+c,1);
      if(n===26)same(a-b,c);
      if(n===27){same(b,44/7);if(x<=700)same(b,c)}
      if(n===28)same(b-2*x*.49*a+a*a,c);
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

test('all 32 labs have unambiguous links and stale jump indices cannot override a page',()=>{
  const {run,study}=context(),destinations=[];
  for(const c of run('catalog')){
    const pages=c.widgets?.map(w=>w[0])||[c.practice[1]];
    for(const p of pages){
      const position={n:c.n,p,slug:'lab'};
      const {dest}=study.spot(c,position);
      destinations.push(dest);
      assert.equal(dest,'lab'+c.n+(pages.length>1?'p'+p:''));
      assert(study.matchesSpot(c,position,dest));
      assert(study.matchesSpot(c,position,'c'+c.n+'p'+p));
      assert(study.matchesSpot(c,position,'lab'+c.n)); // pre-upgrade link
      for(const other of pages.filter(x=>x!==p)){
        assert(!study.matchesSpot(c,{...position,p:other},dest));
      }
      assert(!study.matchesSpot(c,{...position,slug:''},dest));
    }
  }
  assert.equal(new Set(destinations).size,32);
  const pos={n:1,p:22,slug:'lab',pid:'b7pq02',j:0};
  const node={dataset:{pid:'stopping-widget'},matches:s=>s==='div.widget'};
  assert.equal(study.locate([node],pos),node);
  assert.equal(study.locate([node],{...pos,slug:''}),undefined);
});

test('chapter 1 curve is not a widget and keeps the three probability markers',()=>{
  const c=JSON.parse(read('chapters/01.js').trim().slice(10,-2));
  const page=c.ps[21][4],marker=page.match(/<g id="moving"[^>]*>.*?<\/g>/s)[0];
  assert.doesNotMatch(marker,/widget|<p\b/);
  assert.equal(marker.match(/<circle\b/g).length,3);
  assert.equal(page.match(/class="widget"/g).length,1);
  assert.match(page,/<div class="widget" id="stopping-widget">/);
});

test('an already read exercise needs a fresh answer when due, without changing other cards',()=>{
  const {study}=context(),v={id:'q1-0',type:'q'};
  const r={seen:[],plans:{},show:false};
  assert(study.needsAnswer(v,r));
  r.seen.push(v.id);
  assert(!study.needsAnswer(v,r));
  study.plan(r,v.id,3);
  assert(!study.needsAnswer(v,r));
  r.plans[v.id].at=1;
  assert(study.needsAnswer(v,r));
  assert(!study.needsAnswer({type:'e',id:'e1-1'},r));
  r.show=true;
  assert(!study.needsAnswer(v,r));
  study.complete(r,v.id);
  assert.equal(r.plans[v.id].at,0);
  assert.deepEqual(r.seen,[v.id]);
});

test('theme controls still work without matchMedia or persistent storage',()=>{
  const {run}=context();
  run("const addEventListener=()=>{},events={};document.documentElement={dataset:{}};document.querySelector=()=>null;document.querySelectorAll=()=>[];document.addEventListener=(k,fn)=>events[k]=fn");
  run(read('assets/theme.js'));
  assert.equal(run('document.documentElement.dataset.theme'),'light');
  run('events.click({target:{closest:()=>true}})');
  assert.equal(run('document.documentElement.dataset.theme'),'dark');
});

// Exercise the reader's actual push/replace/pop handlers. These tests only need
// the menu and review shell, so no layout engine or real browsing data is used.
function reviewShell(hash,storage=new Map()){
  const {ctx,run}=context(),events={},nodes=new Map(),noop=()=>{};
  function node(id){
    if(!nodes.has(id))nodes.set(id,{
      hidden:true,isConnected:true,style:{setProperty(k,v){this[k]=v}},classList:{toggle:noop,add:noop,remove:noop},
      focus:noop,replaceChildren:noop,addEventListener:noop,querySelectorAll:()=>[],querySelector:node,setAttribute:noop
    });
    return nodes.get(id);
  }
  Object.assign(ctx.document,{body:node('body'),documentElement:node('html'),getElementById:node,
    querySelector:node,querySelectorAll:()=>[],addEventListener:noop});
  const location={hash,search:''},entries=[{hash:'#outside',state:null},{hash,state:null}];
  let pos=1;
  function move(step){
    pos+=step;
    location.hash=entries[pos].hash;
    events.popstate({state:entries[pos].state});
  }
  const history={
    get state(){return entries[pos].state},
    pushState(state,_,hash){entries.splice(++pos,Infinity,{state,hash});location.hash=hash},
    replaceState(state,_,hash){entries[pos]={state,hash};location.hash=hash},
    back:()=>move(-1),forward:()=>move(1)
  };
  Object.assign(ctx,{URLSearchParams,clearTimeout,innerWidth:1024,scrollY:0,scrollTo:noop,location,history,
    window:{addEventListener:(k,f)=>events[k]=f},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}});
  run(read('assets/reader.js'));
  return {run,location,history,entries,events,storage};
}
test('all 336 exercises have their own hidden hint and matching answer',()=>{
  const {run}=reviewShell('#contents');
  run('rvInit()');
  const core=run('Study.core');
  for(let n=1;n<=28;n++){
    run(read('chapters/'+String(n).padStart(2,'0')+'.js'));
    const c=run('C['+n+']');
    assert.equal(c.hints.length,12);
    for(const [k,hint] of c.hints.entries()){
      const id='q'+n+'-'+k,card=run('rvData.id["'+id+'"]');
      assert.ok(card.question.includes('hidden id="hint-card-'+n+'-'+k+'">'+run('clean('+JSON.stringify(hint)+')')+'</span>'),id);
      const source=c.ps[card.sol-1][4].match(new RegExp('<h4\\b[^>]*>'+(k+1)+'[　 ]+([^]*?)</h4>'));
      assert.ok(source&&card.solution.startsWith('<h4>'+source[1]+'</h4>'),id);
      assert.doesNotMatch(card.question,/解答 →|<h4\b/,id);
      assert.doesNotMatch(card.solution,/data-hint=/,id);
    }
    if(core.includes(n))for(const page of c.ps.slice(c.q-1,c.q+8)){
      for(const [,target] of page[4].matchAll(/href="#c(\d+)p/g))assert.ok(core.includes(+target),n+' → '+target);
    }
  }
});
test('review lists retain the selected route across gaps in chapter numbering',()=>{
  const {run}=reviewShell('#contents');
  run('rvInit()');
  const main=run("rvMatch('q','all',-1)"),extra=run("rvMatch('q','all',-2)");
  assert.equal(main.length,240);
  assert.equal(extra.length,96);
  assert.equal(new Set([...main,...extra].map(v=>v.id)).size,336);
  for(const [prev,next] of [[7,9],[9,11],[12,15],[15,18],[25,27]]){
    const i=main.findIndex(v=>v.id==='q'+prev+'-11');
    assert.equal(main[i+1].id,'q'+next+'-0');
  }
});
test('closing an in-book review consumes just its entry, including after Forward',()=>{
  const {run,location,history,entries}=reviewShell('#recent');
  run("rvOpen('examples');rvOpen('exercises')");
  assert.equal(location.hash,'#review-exercises');
  run("rvMove('book')");
  assert.equal(location.hash,'#recent');
  assert.equal(run('reviews.hidden'),true);
  assert.deepEqual(entries.map(x=>x.hash),['#outside','#recent','#review-exercises']);
  history.forward();
  assert.equal(location.hash,'#review-exercises');
  assert.equal(run('reviews.hidden'),false);
  run('rvHide()');
  assert.equal(location.hash,'#recent');
});
test('closing a direct review link stays on site and cannot go back to an external entry',()=>{
  const {run,location,entries}=reviewShell('#review-exercises');
  run("rvMove('book')");
  assert.equal(location.hash,'#contents');
  assert.deepEqual(entries.map(x=>x.hash),['#outside','#contents']);
});
test('reader distinguishes shared, stale, matching and refreshed experiment links',()=>{
  const {run,location,history}=reviewShell('#contents');
  run("let target; navigate=t=>{target=t}; store.fav=[{n:1,p:8,slug:'lab'},{n:1,p:22,slug:'lab',pid:'stopping-widget',w:390,r:.35}]");
  location.hash='#lab1p22';
  for(const search of ['','?jump=fav0','?jump=fav9']){
    location.search=search;
    run('startFromHash()');
    assert.equal(run('target.p'),22);
    if(search)assert.equal(run('target.r'),.35);
    else assert.equal(run('target.focus'),'lab');
  }
  location.search='?jump=fav1';
  run('startFromHash()');
  assert.equal(run('target.pid'),'stopping-widget');
  history.replaceState({x:{n:1,p:22,w:390,slug:'lab',pid:'stopping-widget',r:0.4}},'',location.hash);
  run('startFromHash()');
  assert.equal(run('target.r'),0.4);
  location.hash='#lab1p8';
  run('startFromHash()');
  assert.equal(run('target.p'),8);
});
test('reopening the same overdue exercise clears the answer saved in an earlier visit',()=>{
  const {run}=reviewShell('#contents');
  run(read('chapters/01.js'));
  run("store.review=reviewCheck({kind:'q',last:'q1-0',seen:['q1-0'],show:true,plans:{'q1-0':{set:1,at:2}}});rvOpen('q1-0')");
  assert.equal(run('revState().show'),false);
  assert.match(run('rvDock.innerHTML'),/查看答案/);
  assert(run("Study.due(revState(),'q1-0')"));
  run('revState().show=true;rvDraw()');
  assert.match(run('rvDock.innerHTML'),/完成复习/);
});

test('two stale tabs save independent edits, including cancellations and removals',()=>{
  const disk=new Map(),a=reviewShell('#contents',disk),b=reviewShell('#contents',disk);
  const readBack=()=>JSON.parse(disk.get('llm-done-right.zh.2'));
  a.run("store.fav.push(trimLoc({n:2,p:22,pid:'left',time:4}));store.finish[2]=true;save()");
  b.run(read('chapters/07.js'));
  b.run("rvOpen('q7-0');rvMove('hold');Study.plan(revState(),'q7-0',3);save()");
  a.run("store.at[2]=trimLoc({n:2,p:22,pid:'right',time:10});store.last=2;store.seen[2]=[22];save()");
  let s=readBack();
  assert.deepEqual(s.fav.map(x=>x.pid),['left']);
  assert.equal(s.finish[2],true);assert.deepEqual(s.seen[2],[22]);
  assert.deepEqual(s.review.later,['q7-0']);assert(s.review.plans['q7-0'].at>Date.now());
  b.run("rvMove('hold');Study.plan(revState(),'q7-0',0);save()");
  a.run("store.fav=[];delete store.finish[2];save()");
  b.run("revState().seen.push('q7-0');save()");
  s=readBack();
  assert.equal(s.fav.length,0);assert.deepEqual(s.finish,{});
  assert.deepEqual(s.review.later,[]);assert.equal(s.review.plans['q7-0'].at,0);
  assert.deepEqual(s.review.seen,['q7-0']);assert.equal(s.at[2].pid,'right');
});

test('a storage notification updates shared plans but never switches the visible card',()=>{
  const disk=new Map(),a=reviewShell('#contents',disk),b=reviewShell('#contents',disk);
  for(const tab of [a,b])tab.run(read('chapters/01.js'));
  a.run("rvOpen('q1-1')");
  b.run("rvOpen('q1-2');rvMove('hold');Study.plan(revState(),'q1-2',7);save()");
  a.events.storage({key:'llm-done-right.zh.2'});
  assert.equal(a.run('rvCurrent().id'),'q1-1');
  assert.equal(a.run('revState().later[0]'),'q1-2');
  assert(a.run("revState().plans['q1-2'].at")>Date.now());
  a.run('leaveTab()');
  assert.equal(JSON.parse(disk.get('llm-done-right.zh.2')).review.last,'q1-2');
});

test('review settings survive delayed storage events and scrolling in a stale tab',()=>{
  for(const notify of [true,false]){
    const disk=new Map(),a=reviewShell('#contents',disk),b=reviewShell('#contents',disk);
    for(const tab of [a,b])tab.run(read('chapters/01.js'));
    a.run("Date.now=()=>12345;rvOpen('q1-1')");
    a.run("rvDraw=()=>{throw Error('card remounted during sync')}");
    b.run("rvOpen('q1-2');revState().size=22;revState().autoHide=true;revState().later.push('q1-1');save()");
    if(notify){
      a.events.storage({key:'llm-done-right.zh.2'});
      assert.equal(a.run("reviews.style['--rSize']"),'22px');
    }
    a.run('rvScroll.scrollTop=120;saveCardPosition()');
    const r=JSON.parse(disk.get('llm-done-right.zh.2')).review;
    assert.equal(r.last,'q1-1');assert.equal(r.top,120);
    assert.equal(r.size,22);assert.equal(r.autoHide,true);
    assert.match(a.run("rvDock.querySelector('.rvhold').innerHTML"),/已收藏/);
    assert.equal(a.run("reviews.style['--rSize']"),'22px');
    a.run('revState().size=17;save()');
    assert.equal(JSON.parse(disk.get('llm-done-right.zh.2')).review.size,17);
  }
});

test('legacy bookmarks share an identity with their anchored versions, never with two distinct IDs',()=>{
  const {run}=reviewShell('#contents');
  run(`
    const old=trimLoc({n:6,p:20,slug:'topic',j:5,time:2,w:900,r:.2});
    const current={...old,pid:'bxyz',time:4,r:.7}, other={...current,pid:'bother',time:5};
    const bookmarks=(...fav)=>({...blank(),fav});
    const mix=(a,b)=>Study.merged(bookmarks(a),bookmarks(b)).fav;
  `);
  for(const pair of ['old,current','current,old']){
    assert.equal(run('mix('+pair+').length'),1);
    assert.equal(run('mix('+pair+')[0].r'),.7);
  }
  assert.equal(run('mix({...old,time:8},current)[0].pid'),'bxyz');
  assert.equal(run('mix({...old,time:8},current)[0].r'),.2);
  assert.equal(run('verify(bookmarks(old,current,other)).fav.length'),2);
  assert.equal(run('Study.rebase(blank(),bookmarks(old),bookmarks(current)).fav[0].time'),4);
  assert.equal(run('Study.rebase(bookmarks(old),blank(),bookmarks(current)).fav.length'),0);
  assert.equal(run('Study.rebase(bookmarks(current),blank(),bookmarks(other)).fav.length'),1);
  assert.equal(run('mix(old,{...current,j:6}).length'),2);
  assert.equal(run('mix(old,{...current,slug:""}).length'),2);
});

test('same-page paragraphs have distinct portable links and survive reordering and backup merge',()=>{
  const {run,location}=reviewShell('#contents');
  run("const one=trimLoc({n:2,p:22,pid:'bfirst',j:3,time:3,w:1200,r:.25,quote:'原句'}),two=trimLoc({...one,pid:'bnext',j:4,time:5});store.fav=[two,one]");
  assert.equal(run('newest(one)'),1);
  assert.equal(run("newest({...one,j:4,pid:'other'})"),-1);
  assert.equal(run("newest({...one,pid:''})"),1);
  assert.equal(run("savedAddr(one)"),'#c2p22~bfirst');
  assert.equal(run('Study.merged(store,verify(JSON.parse(JSON.stringify(store)))).fav.length'),2);
  location.hash='#c2p22~bfirst';location.search='?jump=fav0';
  run('let target;navigate=t=>{target=t};startFromHash()');
  assert.equal(run('target.r'),.25);
  assert.equal(run('target.quote'),'原句');
  run('store.fav=[];startFromHash()');
  assert.equal(run('target.pid'),'bfirst');
  assert.equal(run('target.p'),22);
  location.hash='#c2p22~top';
  run('store.fav=[two];startFromHash()');
  assert.equal(run('target.pid'),undefined);
});

test('recent review traversal does not loop between two cards as history changes',()=>{
  const {run}=reviewShell('#contents');
  run(read('chapters/01.js'));
  run("store.review=reviewCheck({kind:'q',last:'q1-0',hist:['q1-0','q1-1','q1-2'],scope:'recent'});rvOpen('start')");
  for(const id of ['q1-0','q1-1','q1-2','q1-0']){
    assert.equal(run('rvCurrent().id'),id);
    assert.equal(run('revState().hist[0]'),id);
    run("rvMove('next')");
  }
});

test('entering from the index records the first card and restores its scroll only on that card',()=>{
  const {run,storage}=reviewShell('#review-exercises');
  run(read('chapters/01.js'));
  run("rvMove('index');rvScroll.scrollTop=276;saveCardPosition()");
  const saved=JSON.parse(storage.get('llm-done-right.zh.2')).review;
  assert.equal(saved.last,'q1-0');assert.deepEqual(saved.hist,['q1-0']);assert.equal(saved.top,276);
  run("rvHide(false);rvOpen('q1-0',true)");
  assert.equal(run('rvScroll.scrollTop'),276);
  run("rvMove('next')");
  assert.equal(run('rvScroll.scrollTop'),0);
});

test('review imports accept all 797 catalog IDs, discard unknown cards and preserve legacy records',()=>{
  const {run}=reviewShell('#contents');
  run("rvInit();const ids=Object.keys(rvData.id);const checked=reviewCheck({seen:ids.concat(['q0-0','q99-0','r00-08','s1-8','e2-79']),plans:{'q1-99':{at:40,set:10},'q2-0':{at:1,set:3}},last:'s200-1',top:-2,scope:'due',kind:'s'})");
  assert.equal(run('checked.seen.length'),797);
  assert.equal(run('checked.scope'),'all');assert.equal(run('checked.last'),'');
  assert.equal(run('checked.top'),0);assert.deepEqual([...run('Object.keys(checked.plans)')],['q2-0']);
  run("const restored=verify({format:'math-llm-study-2',last:1,at:{1:{n:1,p:22,j:4}},seen:{},finish:{},fav:[{n:1,p:22,j:4}],log:[]})");
  assert.equal(run('restored.fav[0].j'),4);assert.equal(run('restored.at[1].p'),22);
});

test('unreadable stored data is never silently replaced by a fresh profile',()=>{
  const key='llm-done-right.zh.2',disk=new Map([[key,'{unfinished']]);
  const {run}=reviewShell('#contents',disk);
  assert.equal(run('save()'),false);
  assert.equal(disk.get(key),'{unfinished');
});

test('entry points agree on cache versions and the lazy loader follows the current version',async()=>{
  const tags=['index.html','read.html','learn/index.zh.html'].map(file=>read(file).match(/assets\/common\.js\?v=([a-f0-9]{12})/)[1]);
  assert.equal(new Set(tags).size,1);
  const sent=[];
  const ctx=createContext({URL,document:{currentScript:{src:'https://example.org/text/assets/common.js?v='+tags[0]},
    createElement:()=>({}),head:{append:el=>sent.push(el)}}});
  runInContext(read('assets/catalog.js'),ctx);runInContext(read('assets/common.js'),ctx);
  const pending=runInContext('Study.loadIndex(1)',ctx);
  assert.equal(sent[0].src,'https://example.org/text/assets/search/1.js?v='+tags[0]);
  runInContext(read('assets/search/1.js'),ctx);sent[0].onload();
  await pending;
});

test('all 797 cards render with their own chapter loaded and link back to their source page',()=>{
  const {run}=reviewShell('#contents');
  run('rvInit()');
  for(let i=1;i<=28;i++)run(read('chapters/'+String(i).padStart(2,'0')+'.js'));
  const cards=run('Object.values(rvData.id).map(v=>[v.id,v.n,v.page,rvDetail(v)])');
  assert.equal(cards.length,797);
  for(const [id,n,p,html] of cards){
    assert(html.includes('data-rbook="'+n+'-'+p+'"'),id);
    assert(!html.includes('data-recap="undefined"'),id);
    if(id.startsWith('q')){
      assert.match(html,/id="rvSol"/);
      assert.match(html,/整页详解/);
    }
  }
});

test('the guide resumes section cards in review and ignores malformed history entries',()=>{
  const {ctx,run}=context();
  const node=()=>({classList:{toggle(){}},setAttribute(){},querySelector:()=>({textContent:'本机记录'}),
    addEventListener(){},focus(){}});
  const ids=Object.fromEntries(['side','shade','content','progress','chapterlist','find','lookup','query','close'].map(k=>[k,node()]));
  Object.assign(ctx.document,{body:node(),getElementById:k=>ids[k],querySelector:node,querySelectorAll:()=>[],addEventListener(){}});
  const profile={review:{last:'s2-1',hist:['s2-1','q4-0','bogus'],later:['s2-1','s2-1'],seen:['q4-99'],plans:{'q4-0':null}},
    lastView:'review',fav:[{n:2,p:22,pid:'p-a',quote:'<摘录>'}],log:{bad:true}};
  Object.assign(ctx,{location:{pathname:'/learn/index.zh.html',hash:'#mine'},localStorage:{getItem:()=>JSON.stringify(profile)},addEventListener(){}});
  for(const file of ['problems','plan','course','guide'])run(read('assets/'+file+'.js'));
  assert.match(ids.content.innerHTML,/\.\.\/read\.html\?from=mine&amp;entry=learn#review-s2-1/);
  assert.match(ids.content.innerHTML,/#c2p22~p-a/);
  assert.match(ids.content.innerHTML,/&lt;摘录&gt;/);
  assert.match(ids.content.innerHTML,/复习 0 条.*待复习 1 条/);
  assert.doesNotMatch(ids.content.innerHTML,/bogus|Invalid Date/);
});

test('practice backups retain answers, plans and pre-existing reading positions across merge and rebase',()=>{
  const {run}=reviewShell('#contents');
  run("const oldBook=verify({...blank(),last:1,at:{1:{n:1,p:22,time:5}},fav:[{n:1,p:22,time:10}]})");
  run("const a=verify({...oldBook,training:{last:'work-5-5',items:{'work-5-5':{star:true,time:20,at:90,draft:'分母',draftAt:18,log:[[20,2],[30,9]]},'work-29-1':{star:true}}}})");
  run("const b=verify({...blank(),training:{last:'work-1-7',items:{'work-5-5':{time:10,draft:'旧'},'work-1-7':{time:30,checks:[true,false,true,false]}}}})");
  run("const ab=Study.merged(a,b), recovered=verify(JSON.parse(JSON.stringify(ab))), synced=Study.rebase(oldBook,{...oldBook,font:20},recovered)");
  assert.equal(run("synced.training.last"),'work-1-7');
  assert.equal(run("synced.training.items['work-5-5'].draft"),'分母');
  assert.equal(run("synced.training.items['work-5-5'].at"),90);
  assert.equal(run("synced.training.items['work-5-5'].log.length"),1);
  assert.equal(run("synced.training.items['work-1-7'].checks[2]"),true);
  assert.equal(run("Object.keys(synced.training.items).length"),2);
  assert.equal(run("synced.fav[0].p"),22);
  assert.equal(run("synced.at[1].p"),22);
  assert.equal(run("Study.merged(oldBook,a).training.items['work-5-5'].star"),true);
});
test('all 252 practice routes render with source links, closed solutions and chapter-specific handoffs',()=>{
  const {run}=context();
  run(read('assets/problems.js'));run(read('assets/plan.js'));run(read('assets/course.js'));
  run("const C=[null,...catalog],num=i=>String(i).padStart(2,'0'),head=s=>s,readTo=(dest,label)=>'<a href=\"#'+dest+'\">'+label+'</a>';let view;");
  assert.equal(run('new Set(Course.index.map(r=>r.dest)).size'),252);
  assert.equal(run("Study.results(['提前泄露'],Course.index).some(r=>r.dest==='work-5-7')"),true);
  for(let n=1;n<=28;n++)for(let k=0;k<=8;k++){
    const id='work-'+n+'-'+k;
    const html=run("view='"+id+"';Course.render(view)");
    assert.match(html,/<h1>[^<]+<\/h1>/);
    assert.equal(run('Study.isWork(view)'),true);
    assert.doesNotMatch(html,/undefined|NaN 日|<details[^>]* open/);
    if(k===0)assert.equal((html.match(/<fieldset>/g)||[]).length,3);
    if(k>0&&k<7){
      const page=run('catalog['+(n-1)+'].starts[problems['+(n-1)+'].tasks['+(k-1)+'][1]-1]');
      assert.ok(html.includes('#c'+n+'p'+page+'"'));
      assert.match(html,/提示 1[^]*提示 2[^]*查看分步解析[^]*核对变式答案/);
      if(k===5)assert.match(html,/<pre tabindex="0"><code>/);
    }
    if(k===7){
      assert.equal((html.match(/data-check=/g)||[]).length,4);
      assert.match(html,/复制完整任务[^]*实验记录[^]*验收清单 · 含预期结果[^]*评审追问[^]*提示 · 从哪里查起[^]*核对评审思路[^]*导出我的实战报告[^]*参考报告/);
    }
    if(k===8)assert.equal((html.match(/class="round"/g)||[]).length,3);
  }
});
test('hand calculations used in causal attention, cached attention and quantization exercises',()=>{
  const readout=(v,w,visible)=>v.slice(0,visible).reduce((s,x,i)=>s+w[i]*x,0)/w.reduce((s,x)=>s+x,0);
  assert.equal(readout([2,5,11],[1,2,3],3),7.5);
  assert.equal(readout([2,5,11],[1,2,3],2),2);
  assert.equal(readout([2,5,11],[1,2,9],2),1);
  assert.equal(readout([2,5],[1,2],2),4);
  assert.equal(readout([2,4,6,8],[1,1,1,1],4),5);
  assert.equal(readout([2,4,6,8,10],[1,1,1,1,1],5),6);
  const loss=(a,b)=>4*a*a+2*a*b+b*b;
  assert.ok(Math.abs(loss(.2,-.2)-.12)<1e-12);
  assert.ok(loss(.2,-.5)>loss(.2,0));
});

test('project handoffs withhold grading material and exported reports separate reference values from observations',async()=>{
  const {ctx,run}=context();
  let copied,download,stored=null;
  const shell={},nav={clientWidth:800,querySelector:()=>({offsetLeft:0,offsetWidth:80})};
  Object.assign(ctx,{
    key:'test',localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v}},
    $:()=>null,reading:{querySelector:s=>s==='.course'?shell:nav},
    navigator:{clipboard:{writeText:s=>{copied=s}}},
    Blob,URL:{createObjectURL:blob=>{download=blob;return 'blob:report'}},setTimeout:()=>{},
    num:n=>String(n).padStart(2,'0')
  });
  ctx.document.createElement=()=>({click(){}});
  run(read('assets/problems.js'));run(read('assets/plan.js'));run(read('assets/course.js'));
  run('let view');
  const click=act=>shell.onclick({target:{closest:()=>({dataset:{act}})}});
  for(let n=1;n<=28;n++){
    const p=run("view='work-"+n+"-7';Course.mount();problems["+(n-1)+"].project");
    const edit=(field,value)=>shell.oninput({target:{dataset:{field},value,hasAttribute:()=>false}});
    edit('more','我的测量 '+n);edit('note','我的决策 '+n);
    copied=download=null;
    await click('copy');
    for(const part of [p.brief,...p.steps,p.prompt])assert.ok(copied.includes(part),n+' missing assignment');
    for(const part of [...p.checks,...p.review,...p.solution,'我的测量','我的决策'])assert.ok(!copied.includes(part),n+' leaked '+part);
    await click('download');
    const md=await download.text();
    for(const part of ['我的测量 '+n,'我的决策 '+n,'含题设参考值',p.review[0],...p.checks])assert.ok(md.includes(part),n+' missing report field');
    assert.ok(!md.includes(p.review[2]));
    assert.ok(run("Course.index").some(r=>r.dest==='work-'+n+'-7'&&r.meta.includes(p.review[0].toLowerCase())));
  }
});

test('cancelling before, on or after the due date keeps the correct report and review history',async()=>{
  const {ctx,run}=context();
  const shell={},nav={clientWidth:800,querySelector:()=>({offsetLeft:0,offsetWidth:80})};
  let stored,download;
  Object.assign(ctx,{
    key:'test',localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v}},
    $:()=>null,reading:{querySelector:s=>s==='.course'?shell:nav},
    Blob,URL:{createObjectURL:blob=>{download=blob;return 'blob:report'}},setTimeout:()=>{},
    draw:()=>{},num:String
  });
  ctx.document.createElement=()=>({click(){}});
  run(read('assets/problems.js'));run(read('assets/plan.js'));run(read('assets/course.js'));
  run("let view='work-5-7';Date.now=()=>200");
  const click=act=>shell.onclick({target:{closest:()=>({dataset:{act}})}});
  for(const at of [201,200,199]){
    const item={at,time:100,log:[[100,1]],draft:'旧预判',draftAt:100,more:'旧测量',moreAt:100,
      note:'旧决策',noteAt:100,checks:[true,false,false,false],checksAt:100};
    stored=JSON.stringify({format:'math-llm-study-2',fav:[],at:{},training:{items:{'work-5-7':item}}});
    run('Course.mount()');
    await click('cancel');
    const saved=JSON.parse(stored).training.items['work-5-7'];
    assert.equal(saved.at,0);
    assert.equal(saved.cycle,at<=200?at:0);
    assert.deepEqual(saved.log,item.log);
    assert.equal(saved.more,item.more);
    run('Course.mount()');
    await click('download');
    const md=await download.text();
    if(at<=200)assert.doesNotMatch(md,/旧预判|旧测量|旧决策|\[x\]/);
    else for(const part of ['旧预判','旧测量','旧决策','[x]'])assert.ok(md.includes(part));
  }
});
