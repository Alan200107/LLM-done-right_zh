'use strict';
// Both entry points can also be opened directly via file://.
const Study=(()=>{
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const path=document.currentScript.src;
  const version=new URL(path).searchParams.get('v');
  function asset(file){
    const target=new URL('../'+file,path);
    if(version&&target.protocol!=='file:')target.searchParams.set('v',version);
    return target.href;
  }
  const pending=new Map();
  function script(file,ready){
    if(ready())return Promise.resolve();
    if(pending.has(file))return pending.get(file);
    const promise=new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      el.src=asset(file);
      el.onload=()=>ready()?resolve():reject(Error(file));
      el.onerror=()=>reject(Error(file));
      document.head.append(el);
    }).finally(()=>pending.delete(file));
    pending.set(file,promise);
    return promise;
  }

  const shards=new Set(),full={};
  function addIndex(id,data){Object.assign(full,data);shards.add(id)}
  const indexesFor=n=>groups.flatMap(([a,b],i)=>!n||(a<=n&&n<=b)?[i+1]:[]);
  const fullIndex=n=>indexesFor(n).every(id=>shards.has(id));
  function loadIndex(n=0){
    return Promise.allSettled(indexesFor(n).filter(id=>!shards.has(id)).map(id=>
      script('assets/search/'+id+'.js',()=>shards.has(id))));
  }
  // Reuse requests in flight. Cached results render once, even on rapid edits.
  const searches=new WeakMap();
  function indexedSearch(box,words,n,paint){
    const run={};
    searches.set(box,run);
    if(!words.length||fullIndex(n))return paint('');
    paint('正在载入全文索引…　');
    return loadIndex(n).then(()=>{
      if(searches.get(box)!==run||!box.isConnected)return;
      paint(fullIndex(n)?'':'部分索引未载入，可重新输入以重试。');
    });
  }
  function body(r){
    const chapter=full[r.n];
    if(!chapter)return '';
    // Section and lab hits refer to a page. Only examples, papers and quizzes have card text.
    return /^[eqr]/.test(r.id||'')?chapter.cards[r.id]||'':chapter.body[r.page-1]||'';
  }
  const labDest=(c,p)=>'lab'+c.n+(c.widgets?.some(([k])=>k===p)?'p'+p:'');
  function spot(c,p){
    const page=c.pages[p.p-1];
    if(p.slug==='lab'){
      const item=c.practice?.[1]===p.p?c.practice[0]:c.widgets?.find(([k])=>k===p.p)?.[1];
      if(item||p.p===c.widget)return {slug:'lab',dest:labDest(c,p.p),title:'动手验算　'+(item||page)};
    }
    if(['topic','bridge'].includes(p.slug)&&c[p.slug]?.[0]===p.p){
      return {slug:p.slug,dest:p.slug+c.n,title:(p.slug==='bridge'?'延伸专题　':'专题　')+c[p.slug][1]};
    }
    return {slug:'',dest:'c'+c.n+'p'+p.p,title:page};
  }
  function matchesSpot(c,p,hash){
    // A jump index can go stale. A page-specific hash always takes precedence.
    if(hash.includes('~'))return hash===savedDest(c,p);
    const {slug,dest}=spot(c,p);
    return hash===dest||hash==='c'+c.n+'p'+p.p||(slug==='lab'&&hash==='lab'+c.n);
  }
  function savedDest(c,p){
    const {slug,dest}=spot(c,p);
    const pid=typeof p.pid==='string'&&/^[\w.-]{1,100}$/.test(p.pid)?p.pid:'';
    if(!pid&&p.w&&p.j===-1&&!slug)return dest+'~top';
    if(!pid||pid===slug||slug==='lab'&&/^(?:tryMe|lab\d+|entropy-widget|stopping-widget)$/.test(pid))return dest;
    return 'c'+c.n+'p'+p.p+'~'+pid;
  }
  const bookmarkKey=t=>[t.n,t.p,t.pid||(t.slug||'')+'@'+(t.j??-1)].join('/');
  function sameBookmark(t,u){
    if(t.n!==u.n||t.p!==u.p)return false;
    if(t.pid&&u.pid)return t.pid===u.pid;
    if((t.slug||'')!==(u.slug||''))return false;
    if(t.pid)return sameBookmark(u,t);
    if(u.pid&&t.slug&&!t.w&&t.j<0)return t.slug===u.pid||t.slug==='lab';
    return (t.j??-1)===(u.j??-1);
  }
  // Resolve an old numeric position against one anchored record before comparing
  // sets. Two different IDs can have the same index after a paragraph insertion.
  function bookmarks(records,base=[],local=[]){
    const pages=new Map(),page=t=>t.n+'/'+t.p;
    for(const t of [...records,...local,...base]){
      if(!t.pid)continue;
      if(!pages.has(page(t)))pages.set(page(t),[]);
      pages.get(page(t)).push(t);
    }
    for(const group of pages.values())group.sort((a,b)=>b.time-a.time);
    function index(items){
      const map=new Map();
      for(let t of items){
        const anchor=!t.pid&&pages.get(page(t))?.find(u=>sameBookmark(t,u));
        if(anchor)t={...t,pid:anchor.pid};
        const k=bookmarkKey(t);
        if(!map.has(k)||t.time>map.get(k).time)map.set(k,t);
      }
      return map;
    }
    const result=index(records);
    if(base.length||local.length){
      const before=index(base),after=index(local);
      for(const k of before.keys())if(!after.has(k))result.delete(k);
      for(const [k,t] of after){
        if(JSON.stringify(before.get(k))===JSON.stringify(t))continue;
        if(!result.has(k)||t.time>=result.get(k).time)result.set(k,t);
      }
    }
    return [...result.values()].sort((a,b)=>b.time-a.time);
  }
  const rows=foundations.map(b=>({
    n:0,type:'数学基础',title:'0.'+b.id+'　'+b.title,dest:'chapter-0-'+b.id,
    meta:['数学基础',b.ask,...b.defs,b.proofTitle,...b.proof,b.example,b.pitfall,b.quiz].join(' ').replaceAll('$','')
  }));
  for(const c of catalog){
    const add=(type,title,dest,more='',id='',page=0)=>{
      rows.push({n:c.n,type,title,dest,id,page,meta:[type,c.name,more].join(' ')});
    };
    add('章节',c.name,'c'+c.n+'p1',c.question+' '+c.need);
    if(c.practice){
      const [t,p,words]=c.practice;
      add('验算',t,'lab'+c.n,words,'lab'+c.n,p);
    }
    for(const [p,t] of c.widgets||[]){
      const dest=labDest(c,p);
      add('验算',t,dest,'',dest,p);
    }
    for(const [id,title,name,keys] of c.eg)add('例解',title,'review-'+id,[name,...keys].join(' '),id);
    c.labs.forEach(([num,name],i)=>add('小节',num+'　'+name,'c'+c.n+'p'+c.starts[i]));
    c.tests.forEach((title,i)=>add('习题',title,'review-q'+c.n+'-'+i,'自测','q'+c.n+'-'+i));
    c.ref.forEach(([id,t,title,a,p,loc])=>add('论文',title,'review-'+id,[t,a,loc].join(' '),id));
    c.pages.forEach((title,i)=>add('教材',title,'c'+c.n+'p'+(i+1),'第 '+(i+1)+' 页','',i+1));
  }
  const terms=q=>[...new Set(q.toLowerCase().trim().split(/\s+/).filter(Boolean))];
  // Keep the raw TeX searchable. Only simplify the visible snippet when that
  // preserves the user's literal search terms.
  function snippet(content,words,fallback=''){
    const raw=[content,fallback].filter(Boolean).join('　').replace(/\s+/g,' ').trim();
    const plain=raw.replace(/\\(?:left|right|bigg?|Bigg?)\b/g,'')
      .replace(/\\(?:mathrm|mathbf|mathit|operatorname|text)\{([^{}]*)\}/g,'$1')
      .replace(/\\(?:,|;|!|quad\b|qquad\b)/g,' ').replace(/\s+/g,' ');
    const lower=plain.toLowerCase(),original=raw.toLowerCase();
    const s=words.some(w=>original.includes(w)&&!lower.includes(w))?raw:plain;
    const normalized=s.toLowerCase();
    const matches=words.map(w=>[normalized.indexOf(w),w.length]).filter(([p])=>p>=0).sort((a,b)=>a[0]-b[0]);
    if(!matches.length)return s.slice(0,96)+(s.length>96?'…':'');
    const windows=[],pad=matches.length===1?36:19;
    for(const [pos,len] of matches){
      const a=Math.max(0,pos-pad),b=Math.min(s.length,pos+len+pad);
      const prev=windows.at(-1);
      if(prev&&a<=prev[1]+6)prev[1]=Math.max(b,prev[1]);
      else if(windows.length<4)windows.push([a,b]);
    }
    return (windows[0][0]?'…':'')+windows.map(([a,b])=>s.slice(a,b)).join(' … ')+(windows.at(-1)[1]<s.length?'…':'');
  }
  function results(words,extra=[]){
    const found=[];
    for(const r of [...rows,...extra]){
      const title=r.title.toLowerCase(),meta=r.meta.toLowerCase(),content=body(r),rest=content.toLowerCase();
      if(!words.every(w=>title.includes(w)||meta.includes(w)||rest.includes(w)))continue;
      const score=words.reduce((s,w)=>s+(title.includes(w)?5:meta.includes(w)?2:1),0);
      const missing=words.filter(w=>!title.includes(w));
      const context=missing.some(w=>rest.includes(w))?content:'';
      found.push({...r,score,snippet:snippet(context,missing,r.meta)});
    }
    return found.sort((a,b)=>b.score-a.score);
  }
  // Highlight literal terms only. Neither the query nor indexed prose is markup.
  function highlight(s,words){
    const lower=s.toLowerCase();
    let pos=0,out='';
    while(pos<s.length){
      let i=s.length,size=0;
      for(const w of words){
        const k=lower.indexOf(w,pos);
        if(k>=0&&(k<i||k===i&&w.length>size)){i=k;size=w.length}
      }
      out+=esc(s.slice(pos,i));
      if(!size)break;
      out+='<mark>'+esc(s.slice(i,i+size))+'</mark>';
      pos=i+size;
    }
    return out;
  }
  function search(el,count,box,link,extra){
    const words=terms(el.value);
    if(!words.length){
      searches.delete(box);
      count.textContent='可用空格组合多个关键词，例如“梯度 归一化”。';
      box.replaceChildren();return;
    }
    function paint(note){
      if(!el.isConnected)return;
      const found=results(words,extra);
      count.textContent=note+'找到 '+found.length+' 条'+(found.length>80?'，显示前 80 条。可增加关键词缩小范围。':'');
      box.innerHTML=found.slice(0,80).map(r=>link(r.dest,
        '<small>'+r.type+'　·　第 '+r.n+' 章'+(r.page?'　/　第 '+r.page+' 页':'')+'</small><b>'+
        highlight(r.title,words)+'</b><span>'+highlight(r.snippet,words)+'</span>')).join('');
    }
    return indexedSearch(box,words,0,paint);
  }
  const editing=e=>e.isComposing||e.target.isContentEditable||e.target.closest('input,select,textarea');
  const shortcut=e=>!e.altKey&&!editing(e)&&((e.ctrlKey||e.metaKey)?e.key.toLowerCase()==='k':e.key==='/');
  const needs=(c,link)=>'<div class="needs"><b>先修</b>　'+[...c.prereq.map(n=>link(n,'第 '+n+' 章')),esc(c.math)].filter(Boolean).join('、')+'</div>';

  // Reading order is independent of the permanent chapter, exercise and backup IDs.
  const main=[
    ['从文本到概率',[1,2,3,4]],
    ['Transformer 与训练排错',[5,6,7,9]],
    ['数据质量与少样本预测',[11,12,15]],
    ['微调与偏好优化',[18,19,20,21]],
    ['生成、检索、评估与部署',[22,23,24,25,27]]
  ];
  const extra=[
    ['模型原理与机制分析',[10,14,16,17]],
    ['专家路由、训练规模与压缩',[8,13,26,28]]
  ];
  const core=main.flatMap(([,ns])=>ns);
  const optional=n=>!core.includes(n);
  // Positive values retain the original chapter numbers, including in saved filters.
  const chapterMatch=(n,choice)=>choice===-1?!optional(n):choice===-2?optional(n):!choice||n===choice;
  const chapterOptions=(choice=0)=>[
    [0,'全部 '+catalog.length+' 章'],[-1,'主线 '+core.length+' 章'],[-2,'选读 '+(catalog.length-core.length)+' 章'],
    ...catalog.map(c=>[c.n,String(c.n).padStart(2,'0')+' '+(optional(c.n)?'选读 · ':'')+c.name])
  ].map(([value,label])=>'<option value="'+value+'"'+(choice===value?' selected':'')+'>'+esc(label)+'</option>').join('');
  function following(n){
    const order=optional(n)?extra.find(([,ns])=>ns.includes(n))?.[1]:core;
    return order?.[order.indexOf(n)+1];
  }

  // Page-local, deterministic IDs. Keep explicit anchors and number identical siblings.
  function blockId(text){
    let h=2166136261;
    for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
    return 'b'+(h>>>0).toString(36);
  }
  function assignIds(el){
    const counts=new Map();
    for(const child of el.children){
      const key=child.dataset.pid||child.id||blockId(child.tagName+' '+child.textContent.replace(/\s+/g,' ').trim());
      const idx=counts.get(key)||0;
      child.dataset.pid=key+(idx?'-'+idx:'');
      counts.set(key,idx+1);
    }
  }
  function locate(nodes,t){
    const old=nodes[t.j];
    if(!t.pid)return old;
    const hit=Array.from(nodes).find(x=>x.dataset.pid===t.pid);
    if(hit)return hit;
    // Before the two chapter 1 experiments had IDs, their hashes included live output.
    if(t.n===1&&t.slug==='lab'&&/^b[a-z0-9]+$/.test(t.pid)&&old?.matches('div.widget'))return old;
  }
  const unique=(a,b)=>[...new Set([...a,...b])];
  // Stage 0 is the diagnostic, 1–6 are individual exercises, 7–8 project/interview.
  const isWork=id=>typeof id==='string'&&/^work-([1-9]|1\d|2[0-8])-[0-8]$/.test(id);
  const validBasic=id=>/^[1-9]\d*$/.test(id)&&Number(id)<=foundations.length;
  const basicRoute=id=>id==='chapter-0'||(typeof id==='string'&&id.startsWith('chapter-0-')&&validBasic(id.slice(10)));
  const planRoute=id=>basicRoute(id)||id==='plan'||/^unit-([1-9]|1\d|2[0-8])(-(diagnose|read(?:-[1-6])?|proof|papers|math|applied|others|project|quiz|exit))?$/.test(id);
  const trainRoute=id=>isWork(id)||planRoute(id)||['today','bank','jobs','mock','drills'].includes(id);
  // Store each checkbox and draft independently. A later uncheck also survives import.
  function planLog(raw){
    const data={};
    for(const [id,item] of Object.entries(raw||{})){
      const match=/^([1-9]|1\d|2[0-8])-(diagnose|read|proof|papers|math|applied|others|project|quiz|exit|minutes|report|note)$/.exec(id)
        ||/^(0-\d+)-(read|note)$/.exec(id);
      if(!match||(id.startsWith('0-')&&!validBasic(match[1].slice(2))))continue;
      if(!Number.isSafeInteger(item?.t)||item.t<=0||item.t>=8640000000000000)continue;
      const field=match[2],v=item.v;
      if(field==='minutes'){
        if(v!==null&&!(Number.isInteger(v)&&v>=0&&v<=1440))continue;
      }else if(field==='report'||field==='note'){
        if(typeof v!=='string')continue;
      }else if(typeof v!=='boolean')continue;
      data[id]={t:item.t,v:typeof v==='string'?v.slice(0,3000):v};
    }
    return data;
  }
  function training(raw){
    const items={};
    const date=t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000?t:0;
    const pick=a=>Number.isInteger(a)&&a>=0&&a<5?a:-1;
    for(const [id,r] of Object.entries(raw?.items||{})){
      if(!isWork(id)||!r||typeof r!=='object'||Array.isArray(r))continue;
      const t=items[id]={time:date(r.time),star:r.star===true,at:date(r.at)};
      if(date(r.cycle))t.cycle=r.cycle;
      if(Array.isArray(r.answers))t.answers=r.answers.slice(0,3).map(pick);
      // Keep unfinished choices separate from the last graded diagnostic.
      if(Array.isArray(r.pending)){
        const choices=[0,1,2].map(i=>pick(r.pending[i]));
        if(choices.some(a=>a!==-1)){t.pending=choices;t.pendingAt=date(r.pendingAt)}
      }
      if(Array.isArray(r.checks)){
        t.checks=r.checks.slice(0,4).map(a=>a===true);
        t.checksAt=date(r.checksAt);
      }
      if(r.round===1||r.round===2){t.round=r.round;t.roundAt=date(r.roundAt)}
      for(const k of ['draft','more','note'])if(typeof r[k]==='string'){
        t[k]=r[k].slice(0,6000);t[k+'At']=date(r[k+'At']);
      }
      if(Array.isArray(r.log))t.log=r.log.filter(p=>Array.isArray(p)&&date(p[0])&&[1,2,3,4].includes(p[1])).slice(-30).map(([d,g])=>[d,g]);
    }
    return {last:isWork(raw?.last)?raw.last:'',items};
  }
  const logKey=t=>[t.n,t.p,t.time].join('/');
  // Unlike importing a backup, saving from a second tab must preserve removals.
  // Apply only the edits made since this tab's last snapshot to the latest data.
  function rebase(base,local,latest){
    const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
    const list=(before,after,remote,key=x=>x)=>{
      const prev=new Map(before.map(x=>[key(x),x]));
      const next=new Set(after.map(key));
      const edits=after.filter(x=>changed(prev.get(key(x)),x));
      const added=new Set(edits.map(key));
      return edits.concat(remote.filter(x=>!added.has(key(x))&&(!prev.has(key(x))||next.has(key(x)))));
    };
    function fields(old,now,remote){
      const result={...remote};
      for(const k of new Set([...Object.keys(old),...Object.keys(now)])){
        if(!changed(old[k],now[k]))continue;
        if(Object.hasOwn(now,k))result[k]=now[k];else delete result[k];
      }
      return result;
    }
    const s={...latest};
    for(const key of ['font','auto','lastView'])if(local[key]!==base[key])s[key]=local[key];
    s.finish=fields(base.finish,local.finish,latest.finish);
    s.at=fields(base.at,local.at,latest.at);
    if(local.last&&changed(local.at[local.last],base.at[local.last])){s.last=local.last;s.lastView='book'}
    s.seen={...latest.seen};
    for(const [n,pages] of Object.entries(local.seen)){
      if(changed(base.seen[n],pages))s.seen[n]=list(base.seen[n]||[],pages,s.seen[n]||[]);
    }
    s.fav=bookmarks(latest.fav,base.fav,local.fav);
    s.log=list(base.log,local.log,latest.log,logKey).slice(0,120);
    const b=base.review,l=local.review,r=latest.review;
    // Two writes can share a timestamp. Never attach this tab's scroll or
    // solution visibility to another tab's card.
    const current=['time','last','top','show'].some(k=>l[k]!==b[k]);
    s.review=current?{...l}:fields(b,l,r);
    // Moving within a card updates the cursor, not the user's preferences.
    for(const k of ['size','autoHide'])s.review[k]=l[k]!==b[k]?l[k]:r[k];
    if(current)s.lastView='review';
    for(const k of ['seen','later'])s.review[k]=list(b[k],l[k],r[k]);
    s.review.plans=fields(b.plans,l.plans,r.plans);
    s.review.hist=unique(current&&l.last?[l.last]:[],r.hist).slice(0,180);
    return s;
  }
  function merged(a,b){
    const s={...a,finish:{...a.finish,...b.finish},at:{...a.at},seen:{...a.seen}};
    for(const [n,v] of Object.entries(b.seen))s.seen[n]=unique(s.seen[n]||[],v);
    for(const [n,t] of Object.entries(b.at))if(!s.at[n]||t.time>s.at[n].time)s.at[n]=t;
    s.last=Object.values(s.at).sort((x,y)=>y.time-x.time)[0]?.n||0;
    s.fav=bookmarks([...a.fav,...b.fav]);
    const used=new Set();
    s.log=[...a.log,...b.log].sort((x,y)=>y.time-x.time).filter(t=>{
      const k=logKey(t);
      if(used.has(k))return false;
      used.add(k);return true;
    }).slice(0,120);
    const x=a.review,y=b.review;
    const laterFirst=(y.time||0)>(x.time||0)||(!x.last&&y.last);
    const r={...(laterFirst?y:x),size:x.size,seen:unique(x.seen,y.seen),later:unique(x.later,y.later),
      hist:(laterFirst?unique(y.hist,x.hist):unique(x.hist,y.hist)).slice(0,180),plans:{...x.plans}};
    for(const [id,plan] of Object.entries(y.plans||{})){
      const old=r.plans[id];
      if(!old||plan.set>old.set||(plan.set===old.set&&!plan.at))r.plans[id]=plan;
    }
    s.lastView=(r.time||0)>(s.at[s.last]?.time||0)||(!s.last&&r.last)?'review':'book';
    s.review=r;
    if(a.plan||b.plan){
      s.plan=planLog(a.plan);
      for(const [id,item] of Object.entries(planLog(b.plan))){
        if(!s.plan[id]||item.t>s.plan[id].t)s.plan[id]=item;
      }
    }
    if(a.training||b.training){
      const t=s.training=training(a.training),other=training(b.training);
      const latest=({items,last})=>items[last]?.time||0;
      if(!t.last||latest(other)>latest(t))t.last=other.last;
      for(const [id,v] of Object.entries(other.items)){
        if(!t.items[id]||v.time>t.items[id].time)t.items[id]=v;
      }
    }
    return s;
  }
  const due=(r,id)=>!!r.plans?.[id]?.at&&r.plans[id].at<=Date.now();
  const needsAnswer=(v,r)=>v.type==='q'&&!r.show&&(due(r,v.id)||!r.seen.includes(v.id));
  function planLabel(r,id){
    const at=r.plans?.[id]?.at;
    return at?(due(r,id)?'已到期 · ':'计划 · ')+new Date(at).toLocaleDateString('zh-CN'):'';
  }
  function plan(r,id,days){
    const now=Date.now(),date=new Date(now);
    date.setDate(date.getDate()+days);date.setHours(0,0,0,0);
    // Zero is a cancellation record. A merge with an older backup must not revive it.
    const set=Math.max(now,(r.plans[id]?.set||0)+1);
    r.plans[id]={at:days?date.getTime():0,set};
  }
  function complete(r,id){
    if(!r.seen.includes(id))r.seen.push(id);
    if(r.scope==='hold')r.later=r.later.filter(x=>x!==id);
    if(due(r,id))plan(r,id,0);
  }
  function neighbor(pool,current,step){
    if(!pool.length)return;
    const i=pool.indexOf(current);
    return i<0?(step<0?pool.at(-1):pool[0]):pool[(i+step+pool.length)%pool.length];
  }
  function reviewKey(e,kind){
    if(editing(e)||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return '';
    if(e.key==='ArrowLeft')return 'prev';
    if(e.key==='ArrowRight')return 'next';
    if(kind==='q'&&!e.repeat&&e.key.toLowerCase()==='a')return 'solution';
    return '';
  }
  // Calendar days can be longer or shorter than 24 hours. Returning from
  // sleep is handled independently by pageshow, focus and visibilitychange.
  function atMidnight(refresh){
    const now=new Date(),next=new Date(now);
    next.setHours(24,0,0,0);
    globalThis.setTimeout?.(()=>{atMidnight(refresh);refresh()},next-now+50);
  }
  return {main,extra,core,optional,chapterMatch,chapterOptions,following,isWork,basicRoute,planRoute,planLog,trainRoute,training,esc,script,addIndex,loadIndex,indexedSearch,body,terms,results,snippet,highlight,search,editing,shortcut,needs,
    blockId,assignIds,locate,merged,rebase,spot,matchesSpot,savedDest,sameBookmark,bookmarks,due,needsAnswer,planLabel,plan,complete,neighbor,reviewKey,atMidnight};
})();
