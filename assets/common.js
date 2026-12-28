'use strict';
// Both entry points can also be opened directly via file://.
const Study=(()=>{
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const path=document.currentScript.src;
  const asset=file=>new URL('../'+file,path).href;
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
  function loadIndex(){
    return Promise.allSettled(groups.map((_,i)=>script('assets/search/'+(i+1)+'.js',()=>shards.has(i+1))));
  }
  function body(r){
    const chapter=full[r.n];
    if(!chapter)return '';
    return r.id&&r.id[0]!=='s'?chapter.cards[r.id]||'':chapter.body[r.page-1]||'';
  }
  const rows=[];
  for(const c of catalog){
    const add=(type,title,dest,more='',id='',page=0)=>{
      rows.push({n:c.n,type,title,dest,id,page,meta:[type,c.name,more].join(' ')});
    };
    add('章节',c.name,'c'+c.n+'p1',c.question+' '+c.need);
    if(c.practice){
      const [t,p,words]=c.practice;
      add('验算',t,'lab'+c.n,words,'lab'+c.n,p);
    }
    for(const [id,title,name,keys] of c.eg)add('例解',title,'review-'+id,[name,...keys].join(' '),id);
    c.labs.forEach(([num,name],i)=>add('小节',num+'　'+name,'c'+c.n+'p'+c.starts[i]));
    c.tests.forEach((title,i)=>add('习题',title,'review-q'+c.n+'-'+i,'自测','q'+c.n+'-'+i));
    c.ref.forEach(([id,t,title,a,p,loc])=>add('论文',title,'review-'+id,[t,a,loc].join(' '),id));
    c.pages.forEach((title,i)=>add('教材',title,'c'+c.n+'p'+(i+1),'第 '+(i+1)+' 页','',i+1));
  }
  const terms=q=>[...new Set(q.toLowerCase().trim().split(/\s+/).filter(Boolean))];
  function results(words){
    const found=[];
    for(const r of rows){
      const title=r.title.toLowerCase(),meta=r.meta.toLowerCase(),content=body(r),rest=content.toLowerCase();
      if(!words.every(w=>title.includes(w)||meta.includes(w)||rest.includes(w)))continue;
      const score=words.reduce((s,w)=>s+(title.includes(w)?5:meta.includes(w)?2:1),0);
      const useText=words.some(w=>rest.includes(w));
      const ctx=useText?content:r.meta;
      const indices=words.map(w=>ctx.toLowerCase().indexOf(w)).filter(i=>i>=0);
      const start=Math.max(0,Math.min(ctx.length,...indices)-27),end=start+96;
      found.push({...r,score,snippet:(start?'…':'')+ctx.slice(start,end)+(ctx.length>end?'…':'')});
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
  let serial=0;
  function search(el,count,box,link){
    const id=++serial,words=terms(el.value);
    if(!words.length){
      count.textContent='可用空格组合多个关键词，例如“梯度 归一化”。';
      box.replaceChildren();return;
    }
    function paint(note){
      if(id!==serial||!el.isConnected)return;
      const found=results(words);
      count.textContent=note+'找到 '+found.length+' 条'+(found.length>80?'，显示前 80 条。可增加关键词缩小范围。':'');
      box.innerHTML=found.slice(0,80).map(r=>link(r.dest,
        '<small>'+r.type+'　·　第 '+r.n+' 章'+(r.page?'　/　第 '+r.page+' 页':'')+'</small><b>'+
        highlight(r.title,words)+'</b><span>'+highlight(r.snippet,words)+'</span>')).join('');
    }
    if(shards.size===groups.length)return paint('');
    paint('正在载入全文索引…　');
    loadIndex().then(()=>paint(shards.size===groups.length?'':'部分索引未载入，可重新输入以重试。'));
  }
  const editing=e=>e.isComposing||e.target.closest('input,select,textarea,[contenteditable="true"]');
  const shortcut=e=>!e.altKey&&!editing(e)&&((e.ctrlKey||e.metaKey)?e.key.toLowerCase()==='k':e.key==='/');
  const needs=(c,link)=>'<div class="needs"><b>先修</b>　'+[...c.prereq.map(n=>link(n,'第 '+n+' 章')),esc(c.math)].filter(Boolean).join('、')+'</div>';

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
  const locate=(nodes,t)=>t.pid?Array.from(nodes).find(x=>x.dataset.pid===t.pid):nodes[t.j];
  const unique=(a,b)=>[...new Set([...a,...b])];
  function merged(a,b){
    const s={...a,finish:{...a.finish,...b.finish},at:{...a.at},seen:{...a.seen}};
    for(const [n,v] of Object.entries(b.seen))s.seen[n]=unique(s.seen[n]||[],v);
    for(const [n,t] of Object.entries(b.at))if(!s.at[n]||t.time>s.at[n].time)s.at[n]=t;
    s.last=Object.values(s.at).sort((x,y)=>y.time-x.time)[0]?.n||0;
    const combine=(field,identity)=>{
      const used=new Set();
      return [...a[field],...b[field]].sort((x,y)=>y.time-x.time).filter(t=>{
        const k=identity(t);
        if(used.has(k))return false;
        used.add(k);return true;
      });
    };
    s.fav=combine('fav',t=>[t.n,t.p,t.slug].join('/'));
    s.log=combine('log',t=>[t.n,t.p,t.time].join('/')).slice(0,120);
    const x=a.review,y=b.review;
    const laterFirst=(y.time||0)>(x.time||0)||(!x.last&&y.last);
    const r={...(laterFirst?y:x),size:x.size,seen:unique(x.seen,y.seen),later:unique(x.later,y.later),
      hist:(laterFirst?unique(y.hist,x.hist):unique(x.hist,y.hist)).slice(0,180),plans:{...x.plans}};
    for(const [id,plan] of Object.entries(y.plans||{})){
      if(!r.plans[id]||plan.set>r.plans[id].set)r.plans[id]=plan;
    }
    s.lastView=(r.time||0)>(s.at[s.last]?.time||0)||(!s.last&&r.last)?'review':'book';
    s.review=r;
    return s;
  }
  const due=(r,id)=>!!r.plans?.[id]?.at&&r.plans[id].at<=Date.now();
  return {script,addIndex,loadIndex,body,terms,results,highlight,search,editing,shortcut,needs,assignIds,locate,merged,due};
})();
