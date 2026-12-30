'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),by=id=>document.getElementById(id);
const parts=groups,book=catalog.map(c=>({...c,ps:c.pages.map(t=>[t])}));
const C=Object.fromEntries(book.map(c=>[c.n,c]));
// Chapter scripts register into the same objects used by menus and the review index.
Object.defineProperty(book,'push',{value(chapter){
 const c=C[chapter.n];
 if(!c||c.pages.length!==chapter.ps.length)throw Error('章节与目录版本不匹配');
 Object.assign(c,chapter);
 if(rvData)hydrate(c);
 c.loaded=true;
}});
let requestId=0;
function cancelLoading(){
 requestId++;by('opening').hidden=true;
}
function withChapter(n,ready){
 const key=++requestId,box=by('opening');
 if(C[n].loaded){box.hidden=true;ready();return}
 box.hidden=false;box.textContent='正在打开第 '+n+' 章…';
 Study.script('chapters/'+String(n).padStart(2,'0')+'.js',()=>C[n].loaded).then(()=>{
   if(key===requestId){box.hidden=true;ready()}
 },()=>{
   if(key!==requestId)return;
   box.innerHTML='<p>第 '+n+' 章未能载入，请检查网络或文件是否完整。</p><button class="primary">重试</button><a href="index.html">回到学习路线</a>';
   box.querySelector('a').href=by('backToMap').href;
   box.querySelector('button').onclick=()=>withChapter(n,ready);
 });
}
const rail=by('railnav'),desk=by('desk'),view=by('reader'),dialog=by('modal'),pane=by('pane'),pad=i=>String(i).padStart(2,'0'),chName=n=>'第 '+n+' 章　'+C[n].name,pName=t=>C[t.n].ps[t.p-1][0],stamp=t=>new Date(t).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}),KEY='llm-done-right.zh.2';
const clean=s=>String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const hash=(n,p)=>'#c'+n+'p'+p,addr=t=>'#'+Study.spot(C[t.n],t).dest,valid=(n,p)=>Number.isInteger(n)&&!!C[n]&&Number.isInteger(p)&&p>=1&&p<=C[n].ps.length;
const cardIds=new Set(catalog.flatMap(c=>[...c.eg,...c.ref].map(x=>x[0])
 .concat(c.starts.map((_,i)=>'s'+c.n+'-'+i),c.tests.map((_,i)=>'q'+c.n+'-'+i))));
const blank=()=>({format:'math-llm-study-2',last:0,at:{},finish:{},seen:{},fav:[],log:[],font:18,auto:true,review:reviewCheck()});
const oldAnchors={"2/14":[0,1,2,3,4,5,6,7,8,9,11],"4/5":[0,1,2,3,4,5,6,7,8,10],"4/10":[0,1,2,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,25,26,27,28,29],"4/24":[0,1,2,3,4,5,6,7,8,9,11],"4/38":[0,1,2,3,4,5,6,7,8,9,10,12,13],"5/13":[0,1,2,3,6,7,8,9,10,13,14,15],"6/7":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,20,21,22,23,24,26,27,28],"6/20":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,22,23,24,25,26,27],"6/39":[0,1,2,3,4,5,6,7,8,9,10,12,13],"7/4":[0,1,2,3,4,5,6,7,10,11],"7/16":[0,1,2,3,4,5,6,7,8,9,14],"7/25":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,26,27],"8/20":[0,1,2,3,4,5,6,7,8,11,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30],"8/29":[0,1,2,3,4,5,6,7,8,9,12,13],"9/11":[0,1,2,3,4,5,6,7,10,11],"9/15":[0,1,2,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"9/38":[0,1,2,3,4,5,6,7,10,11,12,13,14,15],"10/12":[0,1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27],"10/19":[0,1,2,3,4,6,7,8,9],"10/20":[0,1,2,3,4,5,6,7,11,12],"10/21":[0,1,2,3,4,5,6,7,11,12,13],"11/6":[0,1,4,5,6,7,8,9,10,11],"11/15":[0,1,2,4,5,6,7,8,9,10,11],"11/17":[0,1,2,3,4,5,6,7,10,11],"11/20":[0,1,2,3,4,5,6,9,10,11],"11/29":[0,1,2,3,4,5,6,7,8,9,13],"12/16":[0,1,2,3,4,5,6,7,8,12],"12/25":[0,1,2,3,4,7,8,9,11,12,13,14,15,16,17,18,19,22,23,24,25,26,27],"12/27":[0,1,2,3,4,5,6,7,8,11,12],"13/3":[0,1,2,3,4,5,8,9,10,11,12,13],"13/25":[0,1,2,3,4,5,6,7,9,10,11],"14/16":[0,1,2,3,4,5,6,7,8,9,10,12],"15/24":[0,1,2,3,4,5,6,8,9],"16/11":[0,4,5,5,6,7,8,9,10,11],"17/7":[0,1,2,3,4,5,8,9,10],"17/14":[0,1,2,3,4,5,7,8,9,10],"17/25":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,21,22,23,24,25,26,27],"17/29":[0,1,2,3,4,5,7,8,9,10],"17/39":[0,1,2,3,4,5,6,7,8,9,10,13,14,15],"18/18":[0,1,2,3,6,7,8,9,10,11],"18/23":[0,1,2,5,6,7,8,9,10],"19/14":[0,1,2,3,5,6,7,8,9,10],"19/19":[0,1,2,3,4,5,7,8],"20/11":[0,1,2,3,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],"20/16":[0,1,2,3,4,5,6,9,10,11],"20/17":[0,1,2,3,4,5,8,9,10],"20/23":[0,1,2,3,4,5,6,7,9,10],"21/10":[0,1,2,3,4,5,6,7,10],"21/24":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,17,18,19,21,22,23,24,25],"21/25":[0,1,2,3,4,6,7,8,9,10],"21/29":[0,1,2,3,4,5,6,8,9,10],"22/23":[0,1,2,3,4,5,6,7,8,10],"22/26":[0,1,2,3,4,5,8,9,10,11,12],"23/13":[0,1,4,5,6,7,8,9,10,11],"23/18":[0,1,2,3,6,7,8,9,10],"24/14":[0,1,2,3,4,5,8,9],"24/23":[0,1,2,3,4,5,7,8],"25/5":[0,1,2,5,6,7,8,9],"25/7":[0,1,2,3,4,5,6,7,8,13],"25/13":[0,1,2,3,5,6,7,8],"25/20":[0,1,2,3,4,5,6,7,8,11,12],"26/6":[0,1,2,3,4,5,6,7,8,11,12],"26/15":[0,1,2,3,4,5,8,9],"26/18":[0,1,3,4,5,6,7,8,9],"27/9":[0,1,4,5,6,7,8,9,10],"28/6":[0,1,2,3,4,5,11,12,13],"28/9":[0,1,2,3,4,5,6,7,9,10],"28/12":[0,1,2,3,4,5,9],"28/14":[0,1,2,3,4,5,6,7,9,10],"28/29":[0,1,2,3,4,5,8,9]};
const editionPapers={"6/17":[0,1,2,3,4,5,6,7,9,10,11],"7/3":[0,1,2,4,5,6,7,8,9,10,11,12],"7/27":[0,1,2,3,5,6,7,8,9,10,11,12]};
function trimLoc(t){
 if(!t||!valid(t.n,t.p))return null;
 const fit=(x,d=0)=>Number.isFinite(x)&&Math.abs(x)<1e6?x:d;
 let j=Math.trunc(fit(t.j,-1)),map=oldAnchors[t.n+'/'+t.p];
 if(!t.checkedEdition && j>=0 && map && map[j]!==undefined)j=map[j];
 const map2=editionPapers[t.n+'/'+t.p];
 if(!t.citationEdition && j>=0 && map2 && map2[j]!==undefined)j=map2[j];
 return {n:t.n,p:t.p,quote:typeof t.quote==='string'?t.quote.slice(0,90):'',pid:typeof t.pid==='string'&&/^[\w.-]{1,100}$/.test(t.pid)?t.pid:'',checkedEdition:true,citationEdition:true,slug:['lab','topic','bridge'].includes(t.slug)?t.slug:'',j,r:fit(t.r),s:fit(t.s),y:fit(t.y),w:fit(t.w),h:fit(t.h),f:fit(t.f),time:Number.isFinite(t.time)&&t.time>0&&t.time<=8640000000000000?t.time:Date.now(),mode:['all','story','test'].includes(t.mode)?t.mode:'all'}
}
function verify(obj){
 if(!obj||obj.format!=='math-llm-study-2'||!Array.isArray(obj.fav)||!Array.isArray(obj.log)||!obj.at||!obj.finish||!obj.seen)throw Error('无效的阅读记录');
 const s=blank();s.font=[16,17,18,19,20,21,22].includes(obj.font)?obj.font:18;s.auto=obj.auto!==false;
 for(const {n} of book){
  if(obj.finish[n]===true)s.finish[n]=true;
  let t=trimLoc(obj.at[n]);if(t&&t.n===n)s.at[n]=t;
  if(Array.isArray(obj.seen[n]))s.seen[n]=[...new Set(obj.seen[n].filter(i=>valid(n,i)))];
 }
 if(Number.isInteger(obj.last)&&s.at[obj.last])s.last=obj.last;
 s.lastView=obj.lastView;s.review=reviewCheck(obj.review);s.log=obj.log.map(trimLoc).filter(Boolean).slice(0,120);
 if(obj.training)s.training=Study.training(obj.training);
 if(obj.plan)s.plan=Study.planLog(obj.plan);
 s.fav=Study.bookmarks(obj.fav.map(trimLoc).filter(Boolean).slice(0,1500));return s;
}
const decode=raw=>raw===null?blank():verify(JSON.parse(raw));
let store=blank(),readOnly=false,disk=null,baseline,rvSession=null;
try{disk=localStorage.getItem(KEY);store=decode(disk)}
catch(_){readOnly=true;by('warn').hidden=false}
baseline=JSON.stringify(store);
let active=0,page=0,mode='all',homeKind='contents',homeY=0,session=null,navLock=false,saveLater,token=0,toastTimer,filtered=[],marker=null,armed=false;
const at=n=>store.at[n]||{n,p:1,mode:'all'},last=()=>store.at[store.last],font=()=>document.documentElement.style.setProperty('--f',store.font+'px');
font();if('scrollRestoration' in history)history.scrollRestoration='manual';
function adopt(next,raw){
 const previous=store.review;
 store=next;disk=raw;baseline=JSON.stringify(store);
 // Other tabs may change a plan but must not navigate this tab to their card.
 if(rvSession){
   for(const k of ['plans','later','hist','seen','size','autoHide'])rvSession[k]=store.review[k];
   reviews.style.setProperty('--rSize',rvSession.size+'px');
   // A scroll can discover a newer snapshot before the storage event arrives.
   if(by('opening').hidden&&(rvTab||rvRendered&&rvRendered===rvSession.last)&&
      ['plans','seen','later'].some(k=>JSON.stringify(previous[k])!==JSON.stringify(store.review[k])))refreshReview();
 }
}
function save(){
 if(rvSession){
   if(!rvTab&&rvSession.last){store.lastView='review';rvSession.time=Date.now()}
   store.review={...rvSession};
 }else if(active)store.lastView='book';
 if(readOnly)return false;
 try{
   const raw=localStorage.getItem(KEY);
   if(raw!==disk)adopt(Study.rebase(JSON.parse(baseline),store,decode(raw)),raw);
   const text=JSON.stringify(store);
   if(text!==raw)localStorage.setItem(KEY,text);
   disk=baseline=text;by('warn').hidden=true;return true;
 }catch(_){by('warn').hidden=false;return false}
}
function syncTabs(){
 if(readOnly||!by('warn').hidden)return;
 let next,raw;
 try{
   raw=localStorage.getItem(KEY);if(raw===disk)return;
   next=decode(raw);
 }catch(_){by('warn').hidden=false;return}
 const old=store;
 adopt(next,raw);
 if(old.font!==store.font){
   const t=active&&!navLock&&capture();
   font();if(t)place(t);if(by('fontLabel'))updateFontControls();
 }
 if(by('auto'))by('auto').checked=store.auto;
 if(active){progress();updateDone();updateFlag()}
 else if(!rvSession){
   if(homeKind==='contents')refreshContents(old);
   else if(['recent','marked','complete'].includes(homeKind))showHome(homeKind);
 }
}
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)syncTabs()});
window.addEventListener('pageshow',syncTabs);
function say(t){const m=by('msg');m.textContent=t;m.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>m.style.display='none',2200)}
function newest(t){return store.fav.findIndex(a=>Study.sameBookmark(a,t))}
function icon(a){
 let shape={topics:'M4 4h7v7H4z M14 4h6v6h-6z M4 14h6v6H4z M14 17h7 M17.5 13.5v7',contents:'M3 5h3v3H3z M10 6.5h11 M3 11h3v3H3z M10 12.5h11 M3 17h3v3H3z M10 18.5h11',recent:'M4 8a9 9 0 1 1 0 8 M4 3v6h5 M12 7v6l4 2',marked:'M6 4Q6 3 7 3h10q1 0 1 1v17l-6-4-6 4Z',complete:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M8 12l3 3 5-6',star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'}[a];
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+shape+'"/></svg>'
}
function progress(){let k=book.filter(c=>store.finish[c.n]).length;by('total').textContent=k+' / '+book.length+' 章';by('prog').style.width=(100*k/book.length)+'%'}
const tabNames={contents:'全书目录',topics:'专题路线',recent:'阅读历史',marked:'我的书签',complete:'已读章节',star:'首轮重点'};
function deskSide(){
 by('switcher').innerHTML=Object.entries(tabNames).map(([k,t])=>'<button class="railbtn '+(homeKind===k?'on':'')+'" data-home="'+k+'">'+icon(k)+t+'<b>'+({topics:book.length,complete:Object.keys(store.finish).length,recent:store.log.length,marked:store.fav.length,star:book.flatMap(c=>c.labs).filter(g=>g[2].includes('★')).length}[k]??'')+'</b></button>').join('');
 rail.className='';rail.innerHTML='<div class="smallcap">按篇浏览</div>'+parts.map(([a,b,t],j)=>C[a]?'<a href="#part'+(j+1)+'"><span class="id">'+pad(j+1)+'</span>'+t+'</a>':'').join('');rail.scrollTop=0;progress()
}
function toggleRail(state){document.body.classList.toggle('open',state);by('curtain').hidden=!state}
function tagLink(n,p,txt,cls=''){return '<a class="'+cls+'" href="'+hash(n,p)+'">'+txt+'</a>'}
function resumeLink(n,txt,cls=''){return '<a data-resume="'+n+'" class="'+cls+'" href="'+savedAddr(at(n))+'">'+txt+'</a>'}
function markButton(n){return '<button data-finish="'+n+'" class="mark '+(store.finish[n]?'checked':'')+'" aria-pressed="'+!!store.finish[n]+'">'+(store.finish[n]?'✓ 已读':'标为已读')+'</button>'}
function reason(c,j){
 const [id,title,l]=c.labs[j];return tagLink(c.n,c.starts[j],'<span class="id">'+id+'</span><span>'+clean(title)+'</span><small>'+(l.includes('★')?'★ 必推':l)+'</small>','sectionLink')
}
function item(c){
 const n=c.n,t=store.at[n],seen=store.seen[n]?.length||0;
 return '<div class="row" id="row'+n+'"><div class="n">'+pad(n)+'</div><div class="stack"><div class="between"><h3>'+tagLink(n,1,'<span class="narrow">第 '+n+' 章　</span>'+clean(c.name))+'</h3>'+markButton(n)+'</div><p>'+(Study.optional(n)?'<b>选读　</b>':'')+clean(c.question)+'</p>'+prerequisites(c)+'<div class="flags">'+
 (t?resumeLink(n,'续读第 '+t.p+' 页 →','featured'):'')+tagLink(n,2,'本章路线')+stage(c)+tagLink(n,c.paper,'论文导读')+'<button data-recap="e'+n+'-1">本章例解</button><button data-recap="'+('chap-'+c.n)+'">复习本章</button>'+tagLink(n,c.q,'12 道习题')+tagLink(n,c.q+3,'习题详解')+'</div>'+
 (seen?'<div class="tail"><div class="track"><i style="width:'+100*seen/c.ps.length+'%"></i></div><small>已浏览 '+seen+' / '+c.ps.length+' 页</small></div>':'')+
 '<details><summary>展开 6 个小节</summary><div class="rowgrid">'+c.labs.map((_,i)=>reason(c,i)).join('')+'</div></details></div></div>'
}
const savedAddr=t=>'#'+Study.savedDest(C[t.n],t);
function listing(t,j,type){
 const x=type==='marked',s=type==='recent';return '<div class="listline"><a href="'+savedAddr(t)+'" data-list="'+j+'" data-kind="'+type+'"><span>'+clean(chName(t.n))+'　·　第 '+t.p+' 页</span><b>'+clean(spotLabel(t))+'</b>'+(t.quote?'<span class="bookmarkQuote">'+clean(t.quote)+'</span>':'')+'<span>'+stamp(t.time)+(t.mode==='all'?'':t.mode==='story'?' · 先读直觉':' · 习题模式')+'</span></a>'+(s||x?'<button data-remove="'+j+'" data-kind="'+type+'">移除</button>':'')+'</div>'
}
function resumeCard(){
 let t=last(),res=t||at(1);
 return '<div class="resume"><svg aria-hidden="true" class="artwork" viewBox="0 0 300 200" fill="none" stroke="#84c1b1" stroke-width="1.4">'+Array.from({length:12},(_,i)=>'<path d="M'+(12*i)+' 189 Q '+(148-3*i)+' '+(10+i*6)+' 284 '+(24+i*13)+'"/>').join('')+'</svg><div><small>'+(t?'上次读到　·　'+stamp(t.time):'从第一章开始　/　先看一次词元预测')+'</small><b>'+clean(chName(res.n))+'</b><p>'+(t?'第 '+res.p+' 页　'+clean(spotLabel(res)):clean(C[res.n].question))+'</p></div>'+resumeLink(res.n,t?'继续阅读　→':'读第一章　→','launch')+'</div>';
}
function refreshContents(old){
 const card=desk.querySelector('.resume');
 if(card)card.outerHTML=resumeCard();
 for(const c of book){
   const row=by('row'+c.n);
   if(!row)continue;
   if(old.at[c.n]?.time!==store.at[c.n]?.time||old.seen[c.n]?.length!==store.seen[c.n]?.length){
     const expanded=row.querySelector('details').open;
     row.outerHTML=item(c);
     by('row'+c.n).querySelector('details').open=expanded;
   }else if(old.finish[c.n]!==store.finish[c.n])updateMark(row.querySelector('[data-finish]'),c.n);
 }
 for(const [kind,count] of Object.entries({recent:store.log.length,marked:store.fav.length,complete:Object.keys(store.finish).length})){
   const badge=$('#switcher [data-home="'+kind+'"] b');if(badge)badge.textContent=count;
 }
 progress();
}
function showHome(kind='contents'){
 active=0;page=0;homeKind=kind;marker=session=null;view.hidden=true;view.replaceChildren();desk.hidden=false;document.title='大语言模型的数学原理 · 随身复习版';by('mini').hidden=true;by('done').hidden=by('flag').hidden=true;by('where').textContent=kind==='contents'?'数学博士课程　/　随身复习版':tabNames[kind];by('homeTop').hidden=kind==='contents';
 const card=resumeCard();
 let html='<div class="overline">大语言模型的数学原理</div><h1>'+tabNames[kind]+'</h1>';
 if(kind==='contents'){
    html='<div class="overline">理论推导　·　经典论文　·　习题详解</div><h1>大语言模型的数学原理</h1><p class="guide">7 篇　'+book.length+' 章　'+(book.length*6)+' 小节　'+book.length*12+' 道习题与详解</p>'+card+
    '<div class="jump"><a href="mindmap.html">思维导图</a><a href="index.html#chapter-0">第 0 章 · 数学基础</a>'+tagLink(1,1,'从第一章开始')+'<button data-recap="examples">概念例解</button><button data-recap="paperlist">论文索引</button><button data-recap="start">随身复习</button><button data-home="topics">专题路线</button><button data-home="star">★ 首轮重点</button><button data-home="recent">阅读历史</button><button data-home="marked">我的书签</button><button data-home="complete">已读章节</button></div>'+
    parts.map(([a,b,title],j)=>!C[a]?'':'<section class="unit" id="part'+(j+1)+'"><h2><span>第'+'一二三四五六七'[j]+'篇</span>'+title+'</h2>'+book.filter(c=>c.n>=a&&c.n<=b).map(item).join('')+'</section>').join('');
 }else if(kind==='topics'){html+=explore()
 }else if(kind==='star'){
    const starred=cs=>cs.map(c=>c.labs.map(([id,name,l],i)=>l.includes('★')?'<div class="listline">'+tagLink(c.n,c.starts[i],'<span>'+clean(chName(c.n))+'</span><b>★ '+id+'　'+clean(name)+'</b>')+'</div>':'').join('')).join('');
    html+='<p class="guide">合上教材推一遍，标出每步用到的假设。</p>'+starred(book.filter(c=>!Study.optional(c.n)))+'<h2>选读章节的重点推导</h2>'+starred(book.filter(c=>Study.optional(c.n)))
 }else if(kind==='complete'){
    html+='<p class="guide">读完一章后可手动标记，点“✓ 已读”可以撤销。浏览位置单独保存。</p>'+(book.filter(c=>store.finish[c.n]).map(item).join('')||'<div class="notes">还没有标记为已读的章节。</div>');
 }else{
    let x=kind==='marked',L=x?store.fav:store.log;
    html+='<p class="guide">'+(x?'每个段落都可以单独收藏。点击顶栏“书签”，保存顶栏下方正在读的段落。再次点击可取消这一条。':'保留最近 120 次阅读和跳转。每条记录会更新到离开时的段落，点击可回到当时的位置。')+'</p>'+(L.length?L.map((a,i)=>listing(a,i,kind)).join(''):'<div class="notes">这里还没有'+(x?'书签':'阅读记录')+'。</div>')
 }
 desk.innerHTML=html;deskSide()
}
function sideRead(c){
 by('switcher').innerHTML='<select aria-label="切换章节" id="jumpTitle">'+book.map(k=>'<option value="'+k.n+'" '+(k.n===c.n?'selected':'')+'>'+pad(k.n)+'　'+clean(k.name)+'</option>').join('')+'</select>'+
 '<div class="modes">'+[['all','完整教材'],['story','先读直觉'],['test','做习题']].map(([m,v])=>'<button data-mode="'+m+'" class="'+(m===mode?'active':'')+'">'+v+'</button>').join('')+'</div><div class="flags" style="margin-top:10px;gap:12px;font-size:13px"><button data-home="contents">全书</button><button data-home="topics">专题</button><button data-home="recent">历史</button><button data-home="marked">书签</button><button data-home="complete">已读</button></div>';
 by('jumpTitle').onchange=e=>navigate(at(+e.target.value));
 let s='';c.ps.forEach(([t,m,k],i)=>{
    let p=i+1,j=c.starts.indexOf(p);
    if(j>=0)s+='<div class="group">'+(c.labs[j][2].includes('★')?'★ ':'')+k+'　'+clean(c.labs[j][1])+'</div>';
    if(p===c.paper||p===c.q||p===c.q+3)s+='<div class="group">'+(p===c.paper?'论文导读':p===c.q?'课后习题':'习题详解')+'</div>';
    let label=m==='intro'?'开篇':m==='solutions'?(2*(p-c.q-3)+1)+'–'+(2*(p-c.q-3)+2)+'　'+t:t;
    s+='<a href="'+hash(c.n,p)+'" data-page="'+p+'"><span class="id">'+pad(p)+'</span><span>'+clean(label)+'</span></a>';
    for(let key of ['bridge','topic'])if(c[key]?.[0]===p)s+=fLink(c.n,key,'<span class="id">研</span><span>'+clean(c[key][1])+'</span>','railFocus');
    const lab=Study.spot(c,{p,slug:'lab'});
    if(lab.slug)s+='<a class="railFocus" href="#'+lab.dest+'"><span class="id">算</span><span>'+clean(c.practice?.[0]||t)+'</span></a>';
 });rail.className='reader';rail.innerHTML=s;
}
const modes={intro:'开篇',map:'阅读路线',read:'精读',core:'重点推导',deep:'进阶证明',paper:'原始论文',test:'章末检验',problems:'先独立作答',solutions:'习题详解',summary:'章末复习'};
function allowed(c,p,m){return m==='all'||(m==='story'?c.story.includes(p):p>=c.q&&p<c.q+3)}
const prerequisites=c=>Study.needs(c,(n,t)=>tagLink(n,1,t));
function exerciseHint(c,k,where){
 const text=c.hints?.[k];
 if(!text)return '';
 const id='hint-'+where+'-'+c.n+'-'+k;
 return '<button type="button" class="hintButton" data-hint="'+id+'" aria-expanded="false" aria-controls="'+id+'">看提示</button>'+
  '<span class="exerciseHint" hidden id="'+id+'">'+clean(text)+'</span>';
}
function addExerciseHints(c){
 if(!c.hints)return;
 for(let i=0;i<3;i++){
  const links=Array.from(by('p'+(c.q+i)).querySelectorAll('.text a')).filter(a=>a.textContent.startsWith('解答'));
  links.forEach((a,j)=>a.insertAdjacentHTML('beforebegin',exerciseHint(c,4*i+j,'book')));
 }
}
function renderRead(n){
 const c=C[n];active=n;desk.hidden=true;view.hidden=false;by('done').hidden=by('flag').hidden=by('homeTop').hidden=by('mini').hidden=false;document.title=chName(n)+' · 随身复习版';
 sideRead(c);let head='<div class="readerhead">'+tagLink(n,1,'开篇')+tagLink(n,2,'本章路线')+'<a href="mindmap.html#ch-'+n+'">本章导图</a>'+stage(c)+tagLink(n,c.paper,'论文')+tagLink(n,c.q,'习题')+tagLink(n,c.q+3,'解答')+'<a href="index.html#work-'+n+'-0">实战训练</a><span class="space"></span><span class="meta">'+(mode==='story'?'直觉选读':mode==='test'?'独立练习':'完整教材')+'</span></div>';
 const next=Study.following(n),previous=Study.core[Study.core.indexOf(n)-1];
 const back=previous&&previous!==n-1?resumeLink(previous,'← 主线第 '+previous+' 章'):'';
 const onward=next&&next!==n+1&&!Study.optional(n)?resumeLink(next,'主线第 '+next+' 章 →','featured'):'';
 view.innerHTML=head+(n<=2||mode!=='all'?prerequisites(c):'')+c.ps.map(([t,m,k,,b],i)=>{
    const p=i+1,j=c.labs.findIndex(l=>l[0]===k),label=j<0?chName(n):k+'　'+c.labs[j][1],special=j>=0&&c.labs[j][2].includes('★')&&p===c.starts[j];
    return '<article class="'+m+'" id="p'+p+'" data-p="'+p+'" '+(allowed(c,p,mode)?'':'hidden')+'><header><a href="#p'+(j<0?2:c.starts[j])+'">'+clean(label)+'</a><b>'+(special?'★ 首轮必推':modes[m]||'精读')+'</b></header><div class="text">'+b+'</div><footer>'+tagLink(n,2,'第 '+n+' 章　/　本章路线')+'<span>'+pad(p)+' / '+c.ps.length+'</span></footer></article>'
 }).join('')+
 '<div class="between jumpEnd">'+back+(C[n-1]?resumeLink(n-1,back?'← 选读第 '+(n-1)+' 章':'← 上一章'):'')+'<button class="primary" data-home="contents">全书目录</button>'+markButton(n)+onward+(C[n+1]?resumeLink(n+1,Study.optional(n+1)?'选读第 '+(n+1)+' 章 →':'下一章 →'):'')+'</div>';
 const origin=new URLSearchParams(location.search).get('from');
 if(c.planPages&&origin==='unit-'+n+'-proof'){
  c.planPages.forEach((p,i,ps)=>{
   const nav=document.createElement('nav');
   nav.className='planRead';
   nav.innerHTML='<span>原书推导　'+(i+1)+' / '+ps.length+'</span>'+
    (i?tagLink(n,ps[i-1],'← 第 '+ps[i-1]+' 页'):'')+
    (i+1<ps.length?tagLink(n,ps[i+1],'第 '+ps[i+1]+' 页 →'):'<a href="'+clean(by('backToMap').href)+'">返回本章精编 →</a>');
   by('p'+p).querySelector('footer').before(nav);
  });
 }
 filtered=$$('#reader article:not([hidden])');$$('#railnav a[data-page]').forEach(a=>a.classList.toggle('ghost',!allowed(c,+a.dataset.page,mode)));
 if(n===1)labOne();if(n===2)labTwo();if(n>=3)showLab(c);
 if(n<=2)for(const box of $$('#reader div.widget'))box.insertAdjacentHTML('beforeend',labDownload(n));
 for(const i of new Set(c.papers.map(v=>v.page))){
  const loc=by('p'+i)?.querySelector('.text');
  if(!loc)continue;
  loc.insertAdjacentHTML('beforeend',rvLines(n,i));
  if(c.paperAnchors?.[i])loc.lastElementChild.dataset.pid=c.paperAnchors[i];
 }
 inlineLessons(c);
 const need=by('p2').querySelector('.needed');
 if(need){
  // Linkify the prerequisite list without losing the transition or its saved place.
  need.insertAdjacentHTML('beforebegin',prerequisites(c));
  const links=need.previousElementSibling,transition=need.querySelector('.handoff');
  if(need.dataset.pid)links.dataset.pid=need.dataset.pid;
  if(transition)links.append(transition);
  need.remove();
 }
 for(const el of $$('#reader article > .text'))Study.assignIds(el);
 // Place hints inside existing question paragraphs only after assigning bookmark IDs.
 addExerciseHints(c);
 enableFigures(view);
 $$('.text').forEach(q=>{q.querySelectorAll('.display math').forEach(el=>{const src=el.querySelector('annotation')?.textContent;if(src){el.title='点击查看公式和 LaTeX';el.parentElement.tabIndex=0;el.parentElement.setAttribute('role','button');el.parentElement.setAttribute('aria-label','查看公式与 LaTeX')}})});
 updateDone();progress();
}
function enableFigures(root){
 for(const fig of root.querySelectorAll('figure.art')){
  const label=fig.querySelector('svg')?.getAttribute('aria-label')||'插图';
  fig.tabIndex=0;
  fig.setAttribute('role','button');
  fig.setAttribute('aria-label','放大图示　'+label);
  fig.setAttribute('aria-pressed','false');
  fig.onclick=()=>fig.setAttribute('aria-pressed',String(fig.classList.toggle('large')));
  fig.onkeydown=e=>{
   if(e.key!=='Enter'&&e.key!==' ')return;
   e.preventDefault();if(!e.repeat)fig.click();
  };
 }
}
function updateMark(btn,n){
 const ok=!!store.finish[n];
 btn.textContent=ok?'✓ 已读':'标为已读';
 btn.setAttribute('aria-pressed',String(ok));
 if(btn.matches('.mark'))btn.classList.toggle('checked',ok);
}
function updateDone(){
 updateMark(by('done'),active);
 updateMark(view.querySelector('[data-finish]'),active);
}
function updateFlag(t){
 if(!active)return;
 const flag=by('flag'),yes=newest(t||capture()||{n:active,p:page})>=0;
 if(flag.getAttribute('aria-pressed')===String(yes))return;
 flag.setAttribute('aria-pressed',yes);flag.textContent=yes?'★ 已收藏':'☆ 书签';flag.title=yes?'移除当前段落的书签':'收藏当前段落'
}
function cursor(i,force=false){
 if((page===i&&!force)||!active)return;
 page=i;let L=C[active].ps.length;
 by('where').textContent=innerWidth<=365?active+'章':innerWidth<=465?active+'章 · '+pad(i)+'/'+L:'第 '+active+' 章　'+pad(i)+' / '+L;
 $('#mini i').style.width=100*i/L+'%';
 const pre=rail.querySelector('.on');if(pre)pre.classList.remove('on');
 const a=rail.querySelector('[data-page="'+i+'"]');
 if(a){
  a.classList.add('on');a.setAttribute('aria-current','location');
  const row=a.getBoundingClientRect(),box=rail.getBoundingClientRect();
  if(box.height&&(force||row.top<box.top+5||row.bottom>box.bottom-5))
    rail.scrollTop+=row.top-box.top-Math.max(0,(box.height-row.height)*.35);
 }
 if(pre&&a!==pre)pre.removeAttribute('aria-current');updateFlag()
}
function guideLine(){return by('bar').getBoundingClientRect().bottom+28}
function visible(){let y=guideLine()+55,v=filtered[0];for(let el of filtered){if(el.getBoundingClientRect().top<=y)v=el;else break}return v}
function stepHeight(node){
 const rect=node.getBoundingClientRect(),next=node.nextElementSibling;
 return next?Math.max(1,next.getBoundingClientRect().top-rect.top):Math.max(1,node.closest('article').getBoundingClientRect().bottom-rect.top)
}
function capture(){
 if(!active||!filtered.length)return null;
 let a=visible(),p=Number(a.dataset.p),q=guideLine(),box=a.getBoundingClientRect(),arr=Array.from(a.querySelector('.text').children),j=-1,r=0;
 for(let i=0;i<arr.length;i++){let b=arr[i].getBoundingClientRect();if(b.top>q+0.6)break;if(b.height>0){j=i;r=Math.max(0,q-b.top)/stepHeight(arr[i])}}
 let slug='';
 for(let i=0;i<=j;i++){
   if(arr[i].classList.contains('seminar'))slug=arr[i].id;
   if(arr[i].matches('.worked,.sourceMap'))slug='';
 }
 if(arr[j]?.matches('div.widget'))slug='lab';
 return {n:active,p,j,pid:arr[j]?.dataset.pid||'',r,checkedEdition:true,citationEdition:true,slug,s:(q-box.top)/box.height,y:q-box.top,w:innerWidth,h:innerHeight,f:store.font,time:Date.now(),mode}
}
function setHistory(t,push){
 const precise=t&&(t.quote||t.pid&&!t.w||!push&&location.hash.includes('~'));
 const link=t?(precise?savedAddr(t):addr(t)):'#'+homeKind,st=t?{x:t}:{tab:homeKind,scroll:scrollY};
 try{history[push?'pushState':'replaceState'](st,'',link)}catch(_){}
}
function keep(t,historyToo=true){
 if(!t)return;
 cursor(t.p);updateFlag(t);
 store.last=t.n;store.at[t.n]=t;
 if(!store.seen[t.n])store.seen[t.n]=[];
 if(!store.seen[t.n].includes(t.p))store.seen[t.n].push(t.p);
 const prior=session?store.log.findIndex(x=>x.n===session.n&&x.p===session.p&&x.time===session.time):-1;
 if(prior>=0)store.log.splice(prior,1);
 else if(store.log[0]&&Study.sameBookmark(store.log[0],t))store.log.shift();
 store.log.unshift(t);
 marker=session=t;store.log.length=Math.min(120,store.log.length);
 if(historyToo&&by('review').hidden)setHistory(t,false);save()
}
function flush(hist=true){
 if(!by('review').hidden)return;
 preserveReadingPosition();
 clearTimeout(saveLater);saveLater=null;if(navLock)return;
 if(active)keep(capture(),hist);
 else {homeY=scrollY;if(hist)setHistory(null,false)}
}
function place(t){
 let a=by('p'+t.p),offset=-15;
 if(!t.w&&t.pid){
   const target=Study.locate(a.querySelector('.text').children,t);
   if(target){scrollTo(0,Math.max(0,scrollY+target.getBoundingClientRect().top-guideLine()+1));return}
 }
 if(t.focus){
   let target=t.focus==='lab'?a.querySelector('div.widget'):t.focus==='code'?a.querySelector('.codebar'):by(t.focus);
   if(target){window.scrollTo(0,Math.max(0,scrollY+target.getBoundingClientRect().top-guideLine()+2));return}
 }
 if(t.p===1&&!t.w){scrollTo(0,0);return}
 if(t.w){
    if(t.pid||t.j>=0){
     offset=t.s*a.getBoundingClientRect().height-28;
     let child=Study.locate(a.querySelector('.text').children,t);
     if(child){
       let rect=child.getBoundingClientRect();
       offset=rect.top-a.getBoundingClientRect().top+stepHeight(child)*t.r-28
     }
    }else if(t.w===innerWidth&&t.f===store.font)offset=t.y-28;
    else offset=t.s*a.getBoundingClientRect().height-28
 }
 window.scrollTo(0,Math.max(0,scrollY+a.getBoundingClientRect().top+offset-by('bar').offsetHeight))
}
function navigate(raw,{pop=false,replace=false,origin=false}={}){
 let t=trimLoc(raw);if(!t)return;
 if(dialog.open)dialog.close();
 if(!C[t.n].loaded)return withChapter(t.n,()=>navigate(raw,{pop,replace,origin}));
 cancelLoading();
 let c=C[t.n];t.focus=raw.focus||(!t.w&&Study.spot(c,t).slug);
 if(!allowed(c,t.p,t.mode))t.mode='all';
 if(!pop&&!origin)flush();else{clearTimeout(saveLater);saveLater=null}
 if(dialog.open)dialog.close();toggleRail(false);marker=session=null;navLock=true;let k=++token;
 if(!pop)setHistory(t,!replace);
 if(active!==t.n||mode!==t.mode){mode=t.mode;renderRead(t.n)}
 cursor(t.p,true);place(t);const init=scrollY;
 const finish=()=>{if(k!==token)return;if(Math.abs(scrollY-init)<4)place(t);navLock=false;let z=capture();keep(z)};
 requestAnimationFrame(()=>requestAnimationFrame(finish));
}
function home(kind='contents',pop=false,y=0){
 cancelLoading();if(!pop)flush();clearTimeout(saveLater);saveLater=null;token++;navLock=false;toggleRail(false);if(dialog.open)dialog.close();showHome(kind);scrollTo(0,y);if(!pop)setHistory(null,true)
}
function finish(n){
 if(store.finish[n])delete store.finish[n];else store.finish[n]=true;
 save();progress();
 if(active)updateDone();
 else if(homeKind==='complete'){
   const i=$$('#desk [data-finish]').indexOf(document.activeElement);
   showHome('complete');
   const buttons=$$('#desk [data-finish]');
   if(i>=0)(buttons[i]||buttons.at(-1)||by('reviewJump')).focus();
 }else{
   updateMark(desk.querySelector('[data-finish="'+n+'"]'),n);
   deskSide();
 }
 say(store.finish[n]?'第 '+n+' 章已标为读完':'已撤销第 '+n+' 章的已读标记')
}
function bookmarkQuote(t){
 const node=by('p'+t.p).querySelector('.text').children[t.j];
 if(!node)return '页首';
 if(node.matches('figure.art'))return node.querySelector('svg')?.getAttribute('aria-label')?.slice(0,86)||'插图';
 if(node.matches('div.widget'))return '动手验算';
 const formula=node.classList.contains('display');
 let source=node;
 if(formula){
   while(source.previousElementSibling&&!source.matches('p,h2,h3,h4,li'))source=source.previousElementSibling;
 }
 const copy=source.cloneNode(true);
 for(const el of copy.querySelectorAll('button,svg,script,.exerciseHint'))el.remove();
 for(const m of copy.querySelectorAll('math')){
   m.querySelector('annotation')?.remove();
   m.replaceWith(m.textContent.trim());
 }
 const text=copy.textContent.trim().replace(/\s+/g,' ');
 const preview=text.length>55?text.slice(0,55)+'…':text;
 return (formula?'公式 · ':'')+(preview||'第 '+(t.j+1)+' 段');
}
function star(){
 const t=capture();if(!t)return;
 const k=newest(t);
 if(k>=0)store.fav.splice(k,1);
 else{
  if(store.fav.length>=1500){say('已达 1500 个书签，请先清理旧书签');return}
  t.quote=bookmarkQuote(t);store.fav.unshift(t);
 }
 const saved=save();updateFlag(t);
 say(saved?(k>=0?'已移除当前段落的书签':'已保存书签　'+t.quote.slice(0,22)):'本次更改只在当前标签页有效，请导出备份');
}
function modal(title,html){by('modalTitle').textContent=title;pane.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function settings(){
 modal('阅读设置','<div class="between"><strong>正文字号</strong><span id="fontLabel" aria-live="polite"></span></div><div class="actions"><button id="smaller">减小字号</button><button id="larger">放大字号</button></div><p>试读　先把样本均值写成一项一项的和，再对每一项取期望。</p><label><input type="checkbox" id="auto" '+(store.auto?'checked':'')+'> 打开教材时自动回到上次阅读的位置</label><p>若链接指定了其他章节或页码，会优先打开链接指向的内容。较长公式可以横向滚动，点击独立公式可展开并复制 LaTeX。</p><button class="primary" id="toData">阅读记录与备份</button>');
 updateFontControls();
 by('auto').onchange=e=>{store.auto=e.target.checked;save()};
 by('smaller').onclick=()=>resizeFont(-1);by('larger').onclick=()=>resizeFont(1);by('toData').onclick=backup
}
function updateFontControls(){
 by('fontLabel').textContent=store.font+' px';
 by('smaller').setAttribute('aria-disabled',String(store.font<=16));
 by('larger').setAttribute('aria-disabled',String(store.font>=22));
 pane.querySelector('p').style.fontSize=store.font+'px';
}
function resizeFont(d){
 const size=store.font+d;if(size<16||size>22)return;
 const t=capture();store.font=size;font();save();if(t)place(t);updateFontControls()
}
function backup(){
 if(active)flush();
 const count=Object.keys(store.finish).length;
 modal('阅读记录与备份','<h3>已读 '+count+' 章　·　'+store.fav.length+' 个书签</h3><p>随身复习已读 '+revState().seen.length+' 条，待复习 '+revState().later.length+' 条。备份也包含第 0 章的已读标记与草稿、精编版的进度、用时和笔记，以及实战自评、收藏和作答草稿，请勿公开。</p><p>阅读位置和历史存在当前浏览器的本地存储里。换浏览器、移动文件或清理浏览数据前，建议导出备份。导入后可在另一台设备续读。</p><div class="actions"><button id="export">导出阅读记录</button><button id="import">导入备份</button></div><p>“已读”由你手动勾选。“已浏览”记录停留过的阅读页。每章分别保存最后一次的位置和阅读模式。</p><div class="actions"><button data-home="recent">查看历史</button><button data-home="marked">查看书签</button><button data-home="complete">已读章节</button></div><p id="fileNote" role="status"></p>');
 by('export').onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(store,null,2)],{type:'application/json'}));a.download='LLM数学原理-阅读记录-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);by('fileNote').textContent='已请求下载备份。请妥善保管这个文件。'
 };by('import').onclick=()=>by('loadFile').click()
}
by('loadFile').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value='';
 try{
   if(f.size>20000000)throw Error();let v=verify(JSON.parse(await f.text()));
   modal('确认导入','<p>备份中有 '+Object.keys(v.finish).length+' 个已读章节、'+v.fav.length+' 个书签和 '+v.log.length+' 条阅读历史，另有 '+v.review.seen.length+' 条复习已读记录和 '+Object.keys(v.training?.items||{}).length+' 条实战记录，同一练习取最近修改的一份，第 0 章和精编版的勾选、用时和笔记按栏保留较新记录。建议合并，保留两边的已读、书签和待复习。同章续读与同页同类书签取较新位置，复习计划取较新的设置。阅读历史保留最近 120 条。选择替换将覆盖本机记录。</p><div class="actions"><button class="primary" id="merge">合并记录</button><button id="approve">替换本机记录</button><button id="cancel">保留当前记录</button></div>');
   by('cancel').onclick=backup;
   function restore(next){
     const raw=JSON.stringify(next);
     try{localStorage.setItem(KEY,raw)}
     catch{backup();by('fileNote').textContent='存储空间不足或不可用，未改动记录。';return}
     token++;active=0;navLock=false;clearTimeout(saveLater);saveLater=null;
     adopt(next,raw);readOnly=false;by('warn').hidden=true;
     rvPrev=[];rvSaved={};rvSavedTop=rvListPos=0;
     font();home('contents',true);setHistory(null,false);say('已导入阅读记录')
   }
   by('approve').onclick=()=>restore(v);
   by('merge').onclick=()=>{
     const next=Study.merged(store,v);
     if(next.fav.length>1500){backup();by('fileNote').textContent='合并后超过 1500 个书签，未改动记录。';return}
     restore(next);
   }
 }catch(_){backup();by('fileNote').textContent='无法读取。请选择本书导出的 JSON 备份。'}
};
function search(){
 modal('搜索全书','<input type="search" id="query" placeholder="输入关键词、论文名或小节号" aria-label="搜索全书"><p id="hits" aria-live="polite"></p><div id="results"></div>');
 const q=by('query');
 const guide=new URLSearchParams(location.search).get('entry')==='learn'?'learn/index.zh.html':'index.html';
 q.oninput=()=>Study.search(q,by('hits'),by('results'),(dest,label)=>'<a class="found" href="'+(Study.basicRoute(dest)?guide:'')+'#'+dest+'">'+label+'</a>');
 q.oninput();q.focus()
}
function labDownload(n){return '<p class="legend"><a href="scripts/check.py" download>下载 Python 验算脚本</a>　保存后运行 <code>python3 check.py '+n+'</code>，核对初始值。</p>'}
function showLab(c){
 if(!labs[c.n])return;
 const [sec,title,desc,unit,lo,hi,step,val,example,rule,calc,prompt]=labs[c.n];
 let i=(c.starts[sec+1]||c.paper)-1,el=by('p'+i).querySelector('.text');
 const box=document.createElement('div');box.className='widget trial';box.id='tryMe';
 box.innerHTML='<h4>动手验算　·　'+clean(title)+'</h4><p>'+clean(example)+'</p><label for="slide">'+clean(desc)+'</label>　<output id="number" for="slide"></output><input id="slide" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+val+'"><div id="bars" aria-live="polite"></div><div class="legend">每行条长按该行可取的最大有限绝对值缩放。橙色表示负数，跨行比较请看数值。</div><figure class="plot" id="trialPlot"></figure><p class="rule">'+clean(rule)+'</p><p><strong>想一想</strong>　'+clean(prompt)+'</p>';
 box.insertAdjacentHTML('beforeend',labDownload(c.n));
 el.append(box);const slider=by('slide');let str=v=>!Number.isFinite(v)?'超出范围':v===0?'0':Math.abs(v)<1e-5?v.toExponential(2):String(+v.toFixed(5));
 const {maxima}=chartFor(c.n),paint=mountPlot(by('trialPlot'),c.n,val);
 function recalc(){
    let v=+slider.value,rows=calc(v);
    by('number').textContent=v+unit;paint(v,rows);
    by('bars').innerHTML=rows.map(([label,a],j)=>{
        const limit=maxima[j]||1;
        return '<div class="result '+(a<0?'negative':'')+'"><span>'+clean(label)+'</span><div><i style="width:'+(Number.isFinite(a)?100*Math.abs(a)/limit:0)+'%"></i></div><b>'+str(a)+'</b></div>'
    }).join('')
 }
 slider.oninput=recalc;recalc()
}

const trails=[
 ['群作用与等变性','从位置的置换开始，沿着特征标、稳定子和交换算子，追问对称性允许模型表达什么。',[6,14,8,9,10,16,26]],
 ['可识别性与几何','先找出不改变预测的变换，再看曲率、秩约束和有限步更新。',[2,4,5,7,17,18,28]],
 ['概率、估计与检验','从停止与可达性走向统计推断，分清样本、轨道和独立的抽样单位。',[1,11,12,13,15,23,25]],
 ['从训练目标到实现','把整段序列的目标分解为可计算的局部步骤，检查近似误差如何传到输出。',[3,19,20,21,22,24,27]]
];
function labPage(n){return C[n].widget||C[n].practice[1]}
function fLink(n,k,t,cls=''){return '<a class="'+cls+'" data-focus="'+k+'" data-n="'+n+'" href="#'+k+n+'">'+t+'</a>'}
function stage(c){
 let n=c.n;
 return fLink(n,'topic','研究专题')+(n===6?fLink(n,'bridge','G₂ 选读'):n===9?fLink(n,'bridge','训练实验'):'')+fLink(n,'lab','动手验算')
}
function explore(){
 function entry(n){let c=C[n],[p,t,k,lang]=c.topic;
  return '<div class="listline focusLine">'+fLink(n,'topic','<span>'+k+'　'+clean(c.name)+(lang?'　·　'+lang:'')+'</span><b>'+clean(t)+'</b>')+'<div>'+fLink(n,'lab','验算')+'</div></div>'
 }
 return '<p class="guide">每个专题接在对应小节的推导之后。路线可以交叉阅读，遇到陌生符号可从专题末尾回到小节开头。</p>'+
 '<div class="spot">'+fLink(6,'bridge','<small>选读实验　/　6.1.1</small><b>从紧实型 G₂ 的三形式构造一个注意力头　→</b><span>两个三元组的点积表完全相同。怎样让注意力分辨它们？</span>')+'</div>'+
 '<div class="project">'+fLink(9,'bridge','<b>编程实验　/　用十五次预测训练一个能停下来的语言模型　→</b><span>从似然推到更新式，用 Python 检查梯度，再试着换一批训练文本。</span>')+'</div>'+
 '<div class="trails">'+trails.map(([t,_,l],i)=>'<a href="#trail'+i+'">'+pad(i+1)+'　'+t+'</a>').join('')+'</div>'+
 '<details class="practice"><summary>用 Python 和 Mathematica 复算</summary><p>每段代码都是独立的。先在纸上预估符号和数量级，再复制代码，修改一个输入，观察原结论是否仍成立。</p><p>Python 只用标准库。可将代码粘贴到空白脚本中，保存成 check.py，在同一目录运行 <code>python3 check.py</code>。Mathematica 代码可粘贴到新单元，按 Shift + Enter 求值。</p>'+['Mathematica','Python'].map(l=>'<div class="flags"><b>'+l+'</b>'+book.filter(c=>c.topic[3]===l).map(c=>fLink(c.n,'code','第 '+c.n+' 章')).join('')+'</div>').join('')+'</details>'+
 trails.map(([t,d,L],i)=>'<section class="unit" id="trail'+i+'"><h2><span>路线 '+pad(i+1)+'</span>'+t+'</h2><p class="guide">'+d+'</p>'+L.map(entry).join('')+'</section>').join('')
}
function gotoPiece(n,key,options={}){
 let c=C[n];if(!c)return;
 if(key==='code'&&!c.topic[3])key='topic';
 if(key==='bridge'&&!c.bridge)return;
 const p=key==='lab'?labPage(n):key==='code'?c.topic[0]:c[key][0];
 navigate({n,p,mode:'all',focus:key},options)
}
function spotLabel(t){return Study.spot(C[t.n],t).title}
async function copyExample(btn){
 const code=btn.parentElement.nextElementSibling.querySelector('code'),kind=btn.dataset.copy==='formula'?'公式':'代码';
 try{await navigator.clipboard.writeText(code.textContent);say('已复制'+kind)}
 catch{let r=document.createRange();r.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(r);say('已选中'+kind+'，请用系统的复制命令')}
}
function showFormula(box){
 let m=box.querySelector('math'),source=m?.querySelector('annotation')?.textContent;if(!source)return;
 modal('公式与 LaTeX','<div class="display fullEq"></div><div class="codebar"><b>LaTeX</b><button data-copy="formula">复制公式</button></div><pre class="eqCode"><code></code></pre>');
 pane.querySelector('code').textContent=source;
 let frame=pane.querySelector('.fullEq'),node=m.cloneNode(true);frame.append(node);
 let factor=Math.min(1,frame.clientWidth/(node.getBoundingClientRect().width+2));
 if(factor<1)frame.style.fontSize=Math.max(14,Math.floor(21*factor))+'px'
}

function startFromHash(){
 let s=location.hash.slice(1),t=s.match(/^c(\d+)p(\d+)$/),l=last();
 // A reload can restore the exact paragraph. A shared link has no such history state.
 const current=store.auto&&trimLoc(history.state?.x);
 if(current?.w&&(addr(current)===location.hash||savedAddr(current)===location.hash)){
   navigate(current,{replace:true,origin:true});return
 }
 const loc=new URLSearchParams(location.search).get('jump')?.match(/^(fav|log|at)([0-9]{1,4})$/);
 if(loc){
   const list=store[loc[1]];
   let saved=list?.[Number(loc[2])];
   if((s.includes('~')||/^lab\d+(?:p\d+)?$/.test(s))&&Array.isArray(list)&&(!saved||!Study.matchesSpot(C[saved.n],saved,s)))
     saved=list.find(p=>Study.savedDest(C[p.n],p)===s);
   if(saved&&Study.matchesSpot(C[saved.n],saved,s)){
     navigate(saved,{replace:true,origin:true});return
   }
 }
 const block=s.match(/^c(\d+)p(\d+)~([\w.-]{1,100})$/);
 if(block&&valid(+block[1],+block[2])){
   navigate({n:+block[1],p:+block[2],pid:block[3]==='top'?undefined:block[3]},{replace:true,origin:true});return
 }
 const widget=s.match(/^lab(\d+)p(\d+)$/);
 if(widget&&C[+widget[1]]?.widgets?.some(([p])=>p===+widget[2])){
   navigate({n:+widget[1],p:+widget[2],mode:'all',focus:'lab'},{replace:true,origin:true});return
 }
 const sub=s.match(/^(topic|bridge|lab|code)(\d+)$/);
 if(sub&&C[+sub[2]]&&(sub[1]!=='bridge'||C[+sub[2]].bridge)){gotoPiece(+sub[2],sub[1],{replace:true,origin:true});return}
 if(t&&valid(+t[1],+t[2])){
   navigate({n:+t[1],p:+t[2]},{replace:true,origin:true})
 }else if(!s&&store.auto&&l)navigate(l,{replace:true,origin:true});
 else{let kind=Object.hasOwn(tabNames,s)?s:'contents';home(kind,true);if(/^part[1-7]$/.test(s))by(s)?.scrollIntoView();setHistory(null,false)}
}
by('manage').onclick=backup;by('size').onclick=settings;by('flag').onclick=star;by('done').onclick=()=>finish(active);
by('openRail').onclick=()=>{toggleRail(true);if(active)cursor(page,true)};by('closeRail').onclick=by('curtain').onclick=()=>toggleRail(false);by('close').onclick=()=>dialog.close();by('searchBtn').onclick=search;
dialog.addEventListener('click',e=>{if(e.target===dialog){let b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
document.addEventListener('keydown',e=>{
 if(dialog.open)return;
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('.display[role]')){e.preventDefault();showFormula(e.target);return}
 if(e.key==='Escape'){toggleRail(false);return}
 if(Study.shortcut(e)){e.preventDefault();search()}
});
document.addEventListener('click',e=>{
 let formula=e.target.closest('#reader .display[role]');if(formula&&!getSelection().toString()){showFormula(formula);return}
 let a=e.target.closest('button,a');if(!a)return;let d=a.dataset;
 if(d.focus){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();gotoPiece(+d.n,d.focus);return}
 if(d.copy){copyExample(a);return}
 if(d.home){e.preventDefault();home(d.home,false,d.home==='contents'&&active&&homeKind==='contents'?homeY:0);return}
 if(d.finish){finish(+d.finish);return}
 if(d.remove){(d.kind==='marked'?store.fav:store.log).splice(+d.remove,1);save();showHome(homeKind);return}
 if(d.mode){navigate({n:active,p:d.mode==='test'?C[active].q:1,mode:d.mode});return}
 if(!a.matches('a[href^="#"]'))return;
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 if(d.list!=null){e.preventDefault();navigate((d.kind==='marked'?store.fav:store.log)[+d.list]);return}
 if(d.resume){e.preventDefault();navigate(at(+d.resume));return}
 const h=a.getAttribute('href');
 const lab=h.match(/^#lab(\d+)(?:p(\d+))?$/);
 if(lab){
   e.preventDefault();
   if(lab[2])navigate({n:+lab[1],p:+lab[2],mode:'all',focus:'lab'});
   else gotoPiece(+lab[1],'lab');
   return;
 }
 if(h.startsWith('#review-')){e.preventDefault();rvOpen(h.slice(8));return}
 let m=h.match(/^#(?:c(\d+))?p(\d+)(?:~([\w.-]{1,100}))?$/);
 e.preventDefault();
 if(/^#trail[0-3]$/.test(h)){by(h.slice(1))?.scrollIntoView();return}
 if(/^#part[1-7]$/.test(h)){toggleRail(false);if(active||homeKind!=='contents')home();by(h.slice(1))?.scrollIntoView();return}
 if(m){let n=+m[1]||active,p=+m[2];navigate({n,p,pid:m[3],mode:n===active&&allowed(C[n],p,mode)?mode:'all'})}
});
window.addEventListener('popstate',e=>{
 rvReturning=false;
 if(!e.state&&location.hash.startsWith('#review-')){rvOpen(location.hash.slice(8),true);return}
 if(e.state?.rv){rvOpen(e.state.idx?'index':e.state.rv,true,e.state);return}
 if(!reviews.hidden)rvHide(false);
 if(e.state?.x)navigate(e.state.x,{pop:true});
 else if(e.state?.tab)home(e.state.tab,true,e.state.scroll||0);else startFromHash()
});
window.addEventListener('scroll',()=>{
 if(navLock||!reviews.hidden)return;
 if(active&&!armed){armed=true;requestAnimationFrame(()=>{
   armed=false;
   if(active&&!navLock&&reviews.hidden){
     const t=capture();if(!t)return;
     cursor(t.p);updateFlag(t);marker=t;
   }
 })}
 clearTimeout(saveLater);saveLater=setTimeout(()=>flush(),230)
},{passive:true});
function leaveTab(){
 if(saveLater&&reviews.hidden)flush();
 if(rvTimer)saveCardPosition();
}
window.addEventListener('pagehide',leaveTab);
document.addEventListener('visibilitychange',()=>{if(document.hidden)leaveTab();else syncTabs()});
let viewWidth=innerWidth;
function preserveReadingPosition(){
 if(viewWidth===innerWidth)return;
 viewWidth=innerWidth;
 const t=marker||session;
 if(active&&!navLock&&t&&t.n===active&&t.mode===mode){
  clearTimeout(saveLater);saveLater=null;
  place(t);
  if(reviews.hidden)keep(capture());
 }
}
window.addEventListener('resize',()=>{
 if(innerWidth>930)toggleRail(false);
 preserveReadingPosition();
 if(active&&page)cursor(page,true);
});
function reviewCheck(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 const ok=x=>cardIds.has(x);
 const ids=x=>Array.isArray(x)?[...new Set(x.filter(ok))].slice(0,1000):[];
 const plans={};
 for(const [id,t] of Object.entries(r.plans||{})){
  if(ok(id)&&/^[eq]/.test(id)&&t&&Number.isSafeInteger(t.set)&&t.set>=0&&t.set<=8640000000000000&&Number.isSafeInteger(t.at)&&t.at>=0&&t.at<=8640000000000000)plans[id]={at:t.at,set:t.set};
 }
 const last=ok(r.last)?r.last:'',kind=['e','r','s','q'].includes(r.kind)?r.kind:last[0]||'e';
 let scope=['all','new','hold','done','recent','limited','due'].includes(r.scope)?r.scope:'all';
 if(scope==='due'&&!['e','q'].includes(kind)||scope==='limited'&&kind!=='r')scope='all';
 return {plans,time:Number.isSafeInteger(r.time)&&r.time>=0&&r.time<=8640000000000000?r.time:0,
   last,kind,scope,seen:ids(r.seen),later:ids(r.later),hist:ids(r.hist).slice(0,180),
   size:[17,18,20,22].includes(r.size)?r.size:18,
   chapter:Number.isInteger(r.chapter)&&r.chapter>=-2&&r.chapter<=28?r.chapter:0,
   show:last.startsWith('q')&&r.show===true,autoHide:!!r.autoHide,
   top:Number.isFinite(r.top)&&r.top>0&&r.top<1e6?r.top:0}
}
const mobileEdition=false,reviews=by('review'),rvScroll=by('rvScroll'),rvDock=by('rvDock'),rvH=by('rvHead');
let rvTab=false,rvSearch='',rvPrev=[],rvSaved={},rvOnly='',rvOrigin=null,rvData,rvSavedTop=0,rvListPos=0;
let rvReturning=false,rvRecent=null,rvTimer=null,rvRendered='';
function saveCardPosition(){
 clearTimeout(rvTimer);rvTimer=null;
 if(!rvSession||rvTab||!rvRendered||rvRendered!==rvSession.last)return;
 const top=Math.max(0,Math.round(rvScroll.scrollTop));
 if(top!==rvSession.top){rvSession.top=top;save()}
}
rvScroll.addEventListener('scroll',()=>{
 if(!rvSession||rvTab||!rvRendered||rvRendered!==rvSession.last)return;
 clearTimeout(rvTimer);rvTimer=setTimeout(saveCardPosition,200);
},{passive:true});
const rvKinds={e:'例解',r:'论文',s:'小节',q:'习题'};
const rvModes={all:'全部',new:'未读',hold:'待复习',due:'到期复习',done:'已读',recent:'最近读过',limited:'部分核对'};
const rvIcon=(k,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+({
 logo:'M4 6.5 17 3l2 6 M5 9h14q2 0 2 2v9H5q-2 0-2-2v-7q0-2 2-2ZM7 13h6M7 16h9',
 next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',check:'M4 12l5 5L20 6',
 mark:'M6 3h12v18l-6-4-6 4z',marked:'M6 3h12v18l-6-4-6 4z M9 9l2 2 4-4',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
 book:'M3 4q5-1 9 2 4-3 9-2v15q-5-1-9 2-4-3-9-2ZM12 6v15',
 shuffle:'M3 6h2c6 0 7 12 14 12h2m-3-3 3 3-3 3M3 18h2c1 0 2-.5 3-1.5m7-9C16 6.5 17 6 19 6h2m-3-3 3 3-3 3'
})[k]+'"/></svg>';
function lessonRows(c){
 return c.cases.map((x,i)=>({...x,n:c.n,page:x.steps[0][0],type:'e',ask:x.title,title:x.lab+'　'+x.name,terms:x.steps.flat().join(' ')+' '+x.alt+' '+x.lim}))
}
function inlineLessons(c){
 for(const x of c.cases){
  const ids=new Set();
  for(const [p,topic,line] of x.steps){
   if(ids.has(p))continue;ids.add(p);
   const text=by('p'+p).querySelector('.text');
   const first=x.steps[0][2],start=p===x.steps[0][0],label=(x.extra?'延伸例解':'本页例解')+'　·　'+topic;
   // Preserve shared paragraph URLs issued when every step repeated the setup.
   const prior=label+x.title+(line===first?'':first)+line+'看完整计算、方法对比与反例　→';
   const pid=x.anchors?.[p]||Study.blockId('DIV '+prior.replace(/\s+/g,' ').trim());
   const html='<div class="worked" data-pid="'+pid+'" role="note"><div class="egcap">'+clean(label)+'</div>'+
     (start?'<strong>'+clean(x.title)+'</strong>':'')+'<p>'+clean(line)+'</p>'+
     '<button data-recap="'+x.id+'">'+(start?'完整例解与反例':'回看题设与完整例解')+' →</button></div>';
   text.insertAdjacentHTML('beforeend',html)
  }
 }
}
function worked(v){
 const target=rvData.id['e'+v.ref.replace('.','-')];
 const nextCard=(x,label)=>'<button class="egnext" data-recap="'+x.id+'"><small>'+label+'　·　第 '+x.n+' 章　'+clean(x.name)+'</small><span>'+clean(x.ask)+' →</span></button>';
 // Keep the thematic reference, and offer a way forward without the elective.
 let links=nextCard(target,'接着看');
 if(!Study.optional(v.n)&&Study.optional(target.n)){
  const step=+v.id.split('-')[1],next=Study.following(v.n);
  const onward=step<6?rvData.id['e'+v.n+'-'+(step+1)]:next&&rvData.id['e'+next+'-1'];
  links=(onward?nextCard(onward,'继续主线'):'')+nextCard(target,'选读延伸');
 }
 const go=(p)=>'data-rbook="'+v.n+'-'+p+'"'+(v.extra?' data-extra="'+v.extra+'"':'');
 return '<div class="rvtext egflow">'+v.steps.map(([p,key,text],ix)=>
  '<section class="egpart"><div class="egline"><span>'+pad(ix+1)+'</span><b>'+clean(key)+'</b><button '+go(p)+' aria-label="查看第 '+p+' 页对应推导">'+(v.extra?'专题':p+' 页')+' ↗</button></div><p>'+clean(text)+'</p></section>').join('')+
  '<section class="egcompare"><h2>换一种方法看</h2><p>'+clean(v.alt)+'</p></section><section class="eglimit"><h2>改变条件会怎样？</h2><p>'+clean(v.lim)+'</p></section></div>'+links
}

function rvInit(){
 if(rvData)return;
 rvData={e:[],r:[],s:[],q:[],id:Object.create(null)};
 for(const c of book){
  const n=c.n;
  for(const [id,ask,name,keys,page,lab] of c.eg){
   rvData.e.push({id,ask,name,n,type:'e',page,title:lab+'　'+name,steps:keys.map(k=>[page,k]),terms:keys.join(' ')});
  }
  for(const [id,ask,title,author,page,loc,status] of c.ref)rvData.r.push({id,ask,title,author,page,loc,status,n,type:'r'});
  c.starts.forEach((page,j)=>rvData.s.push({id:'s'+n+'-'+j,n,page,type:'s',ask:c.pages[page-1],title:c.labs[j][0]+'　'+c.labs[j][1],tag:c.labs[j][2]}));
  c.tests.forEach((ask,j)=>rvData.q.push({id:'q'+n+'-'+j,n,type:'q',page:c.q+Math.floor(j/4),sol:c.q+3+Math.floor(j/2),ask,title:'习题 '+(j+1)}));
 }
 for(const k of Object.keys(rvKinds))for(const v of rvData[k]){
  v.search=[v.n,v.terms,C[v.n].name,v.title,v.ask,v.author,v.loc,v.tag].join(' ').toLowerCase();
  rvData.id[v.id]=v;
 }
 for(const c of book)if(c.loaded)hydrate(c);
}
function hydrate(c){
 const n=c.n;
 for(const v of [...lessonRows(c),...c.papers])Object.assign(rvData.id[v.id],v);
  const split=p=>{
   const text=c.ps[p-1][4],blocks=[...text.matchAll(/<h4\b[^>]*>(\d+)[　 ]+([^]*?)<\/h4>/g)];
   return blocks.map((m,i)=>({num:+m[1],name:m[2],html:text.slice(m.index+m[0].length,blocks[i+1]?.index).replace(/<a href="#p\d+">(?:解答[^<]*|返回[^<]*)<\/a>/g,'').replace(/<p>\s*<\/p>/g,''),intro:text.slice(0,blocks[0].index).replace(/<h2>.*?<\/h2>/,'')}))
  };
  const questions=[],solutions=[];
  for(let j=0;j<3;j++) questions.push(...split(c.q+j));
  for(let j=0;j<6;j++) solutions.push(...split(c.q+3+j));
  for(let j=0;j<12;j++){
   let x=questions[j],y=solutions[j]; if(!x||!y||x.num!==j+1||y.num!==j+1)throw Error('题号不匹配 '+n+'-'+j);
   Object.assign(rvData.id['q'+n+'-'+j],{question:x.intro+x.html+exerciseHint(c,j,'card'),solution:'<h4>'+y.name+'</h4>'+y.html});
  }
}
const revState=()=>rvSession||store.review;
function rvMatch(kind,scope,chapter){
 const r=revState();let base=rvData[kind];
 // Freeze the traversal order. Moving the current card to the front of hist
 // would otherwise alternate between the two most recently opened cards.
 if(scope==='recent')base=(rvRecent??=[...r.hist]).map(x=>rvData.id[x]).filter(v=>v&&v.type===kind);
 return base.filter(v=>Study.chapterMatch(v.n,chapter)&&(scope==='all'||scope==='recent'||(scope==='due'&&Study.due(r,v.id))||(scope==='hold'&&r.later.includes(v.id))||(scope==='new'&&!r.seen.includes(v.id))||(scope==='done'&&r.seen.includes(v.id))||(scope==='limited'&&v.status==='partial')))
}
function rvPool(){const r=revState();return rvMatch(r.kind,r.scope,r.chapter)}
function rvCurrent(){let r=revState();return rvData.id[r.last]||rvData[r.kind][0]}
function rvLink(v){return '#review-'+v.id}
function rvURL(){
 if(reviews.hidden||!rvData)return;
 let v=rvCurrent();
 const {kind,scope,chapter}=revState();
 const state={rv:v.id,idx:rvTab,kind,scope,chapter,fromBook:history.state?.fromBook===true};
 try{history.replaceState(state,'',rvTab?'#review-'+({e:'examples',s:'sections',r:'paperlist',q:'exercises'}[revState().kind]||'index'):rvLink(v))}catch(_){}
}
function rvPick(v,remember=true,stay=false){
 if(!v)return;
 if(!C[v.n].loaded)return withChapter(v.n,()=>rvPick(v,remember,stay));
 let r=revState();r.time=Date.now();
 if(r.last&&r.last!==v.id&&remember){rvPrev.push(r.last);if(rvPrev.length>150)rvPrev.shift()}
 clearTimeout(rvTimer);rvTimer=null;
 if(v.id!==r.last||v.type==='q'&&Study.due(r,v.id)){r.show=false;r.top=rvSavedTop=0}
 r.last=v.id;r.kind=v.type;
 if(!stay){rvOnly='';rvSearch='';rvListPos=0}
 r.hist=[v.id,...r.hist.filter(t=>t!==v.id)].slice(0,180);
 rvSaved[r.kind]=r.last;rvTab=false;save();rvDraw(r.top);rvScroll.focus({preventScroll:true})
}
function rvOpen(to,entry=false,prior=null){
 rvInit();
 if(dialog.open)dialog.close();
 if(reviews.hidden){
  rvOrigin=document.activeElement;
  if(!entry)flush();
  rvSession={...store.review};rvRecent=null;rvRendered='';rvSavedTop=0;
  toggleRail(false);reviews.hidden=false;
  document.body.classList.add('onRev');by('rail').inert=true;$('main').inert=true;
  if(Study.due(rvSession,rvSession.last))rvSession.show=false;
  if(!entry)try{history.pushState({rv:true,fromBook:true},'','#review')}catch(_){}
 }
 const r=revState();rvSearch='';rvOnly='';rvListPos=0;
 if(prior&&Object.hasOwn(rvKinds,prior.kind)&&Object.hasOwn(rvModes,prior.scope)&&
    Number.isInteger(prior.chapter)&&(prior.chapter>=-2&&prior.chapter<=0||C[prior.chapter])){
   r.kind=prior.kind;r.scope=prior.scope;r.chapter=prior.chapter;
 }
 if(/^chap-\d+$/.test(to)&&C[Number(to.slice(5))]){
  r.kind='r';r.scope='all';r.chapter=Number(to.slice(5));let pool=rvPool();rvPick(pool.find(v=>!r.seen.includes(v.id))||pool[0])
 }else if(to==='index'||['paperlist','examples','exercises','sections'].includes(to)){
  rvTab=true;if(to!=='index'){r.kind=({examples:'e',exercises:'q',sections:'s',paperlist:'r'})[to];r.chapter=0;r.scope='all'}
  rvDraw()
 }else if(rvData.id[to]){
  const v=rvData.id[to];
  const jump=entry&&new URLSearchParams(location.search).get('jump');
  const range=jump&&/^range(-?[0-9]+)$/.exec(jump);
  // A fresh map jump targets the heading, even for the last open card.
  // Reload and Back carry a prior history entry and still resume reading.
  if(!prior&&jump==='map'){r.show=false;r.top=rvSavedTop=0}
  if(!prior&&range&&+range[1]>=-2&&Study.chapterMatch(v.n,+range[1])){
   r.scope='all';r.chapter=+range[1];
  }else if(jump==='due'&&Study.due(r,v.id)){
   r.scope='due';r.chapter=0;
  }else if(!entry||!rvPool().includes(v)){r.scope='all';r.chapter=0}
  rvPick(v)
 }else{
  let v=rvData.id[r.last];
  if(!v||v.type!==r.kind||!rvPool().includes(v))v=rvPool()[0];
  if(!v){r.scope='all';r.chapter=0;v=rvData[r.kind][0]}
  rvPick(v,false)
 }
}
function rvHide(restore=true){
 if(reviews.hidden)return;
 saveCardPosition();
 // Only the entry pushed by rvOpen has a guaranteed textbook page behind it.
 // Let popstate restore that page once. A shared review link must stay on this site.
 if(restore&&history.state?.fromBook){
  if(rvReturning)return;
  rvReturning=true;
  try{history.back();return}catch(_){rvReturning=false}
 }
 cancelLoading();rvSession=null;reviews.hidden=true;document.body.classList.remove('onRev');by('rail').inert=false;$('main').inert=false;
 if(restore)setHistory(active?capture():null,false);
 if(active&&by('reviewJump'))by('reviewJump').setAttribute('title','返回随身复习');
 document.title=active?chName(active)+' · 随身复习版':'大语言模型的数学原理 · 随身复习版';
 if(rvOrigin?.isConnected)rvOrigin.focus({preventScroll:true});
}
function rvGoBook(n,p,extra){
 // A link to a derivation is a new destination. Back should reopen the card.
 save();rvHide(false);
 if(extra)gotoPiece(n,extra,{origin:true});
 else navigate({n,p,mode:'all'},{origin:true});
}
function rvLines(n,p){
 const lines=C[n].papers.filter(x=>x.page===p);
 if(!lines.length)return '';
 return '<div class="sourceMap"><strong>原文与本章</strong>'+lines.map(x=>'<div class="sRow"><span class="sName">'+clean(x.author)+'　<a target="_blank" rel="noopener noreferrer" href="'+clean(x.url)+'">'+(x.status==='partial'?'部分核对':'原文定位')+' ↗</a></span>'+x.loc+'<br>'+x.scope+' <button data-recap="'+x.id+'">复习这条 →</button></div>').join('')+'</div>'
}
function rvStartPage(){
 const params=new URLSearchParams(location.search),from=params.get('from')||'routes';
 const map=params.get('entry')==='learn'?'learn/index.zh.html':'index.html';
 if(Study.trainRoute(from)||/^(routes|index|mine|questions|quiz|recent|bookmarks|symbols|route-[1-7]|chapter-([1-9]|1\d|2[0-8]))$/.test(from)){document.querySelectorAll('[data-map]').forEach(a=>{a.href=map+'#'+from;a.textContent=from==='routes'?'路线':'返回'})}
 let raw=location.hash.slice(1),on=raw.startsWith('review-')||raw==='review'||(mobileEdition&&!raw);
 if(on){
  const original=raw.slice(7);
  home('contents',true);
  const prior=history.state?.rv?history.state:null;
  rvOpen(prior?.idx?'index':original,true,prior)
 }else if(raw==='backup'){home('contents',true);backup()}else startFromHash()
}
function rvTabs(){
 let r=revState();
 return '<div class="rvtabs" role="group" aria-label="选择复习内容">'+Object.entries(rvKinds).map(([k,name])=>'<button data-rvkind="'+k+'" aria-pressed="'+(r.kind===k)+'">'+name+'<small>'+rvData[k].length+'</small></button>').join('')+'</div>'
}
function planControls(v,r){
 if(!['q','e'].includes(v.type))return '';
 const due=Study.planLabel(r,v.id);
 return '<div class="plans"><b>下次复习</b>　<span>'+(due||'尚未安排')+'</span>'+
 '<div>'+[1,3,7,30].map(d=>'<button data-days="'+d+'">'+d+' 天后</button>').join('')+
 '<button data-days="0" '+(due?'':'hidden')+'>取消</button></div></div>';
}
function rvDetail(v){
 let r=revState(),sub=v.n+' 章　'+C[v.n].name;
 let body='',title=clean(v.ask),more='';
 if(v.type==='r'){
  let secondary=v.other&&v.other.split('#')[0]!==v.url.split('#')[0];
  const label=clean(v.label||(v.status==='partial'?'查看原刊条目':'打开原文'));
  let href='<a rel="noopener noreferrer" target="_blank" href="'+clean(v.url)+'">';
  body='<div class="rvtext">'+v.answer+'</div><div class="rvlens"><b>'+(v.status==='partial'?'核对范围':'原文与推导')+'</b><p>'+v.scope+'</p></div>';
  body+='<div class="rvsource"><div class="rvauthor">'+clean(v.author)+(v.v&&!v.loc.startsWith(v.v)&&!v.author.includes(v.v)?' · '+clean(v.v):'')+(v.status==='partial'?' <span class="partCheck">部分核对</span>':'')+'</div><a class="rvtitle" rel="noopener noreferrer" target="_blank" href="'+clean(v.url)+'">'+clean(v.title)+'</a><div class="rvloc">'+v.loc+'</div><div class="rvbuttons">'+href+label+' ↗</a>'+(v.support?'<a target="_blank" rel="noopener noreferrer" href="'+clean(v.support[1])+'">'+clean(v.support[0])+' ↗</a>':'')+(secondary?'<a target="_blank" rel="noopener noreferrer" href="'+clean(v.other)+'">'+clean(v.otherLabel||(v.other.includes('arxiv.org/abs/')?'版本记录':'来源页'))+' ↗</a>':'')+'</div></div>';
 }else if(v.type==='e'){sub=clean(v.title);body=worked(v)
 }else if(v.type==='s'){
  sub=clean(v.title)+'　'+clean(v.tag);
  const companion=C[v.n].cases.find(x=>x.steps[0][0]===v.page);
  body='<button class="egnext" data-recap="'+companion.id+'"><small>本节例解</small>'+clean(companion.title)+' →</button><div class="text rvtext">'+C[v.n].ps[v.page-1][4].replace(/^<h2>[^]*?<\/h2>/,'')+'</div>'
 }else{
  sub='第 '+v.n+' 章　'+clean(v.title);
  body='<div class="text rvtext">'+v.question+'</div><button data-rc="solution" aria-controls="rvSol" aria-keyshortcuts="A" title="按 A 展开或收起详解" aria-expanded="'+r.show+'" class="rvshow '+(r.show?'rvshown':'')+'">'+(r.show?'收起详解':'查看推导与答案')+'</button><div id="rvSol" class="text rvtext" '+(r.show?'':'hidden')+'>'+v.solution+'</div>';
  more='<button class="rvmore" id="rvWhole" '+(r.show?'':'hidden')+' data-rbook="'+v.n+'-'+v.sol+'"><span>整页详解 · 第 '+v.sol+' 页</span>'+rvIcon('next',17)+'</button>'
 }
 return '<div class="rvbox"><div class="rvmeta"><span class="rvn">'+pad(v.n)+'</span><span class="rvlabel">'+(v.type==='r'?clean(C[v.n].name):sub)+'</span><button data-rc="unread" class="rvtick" aria-label="取消已读" '+(r.seen.includes(v.id)?'':'hidden')+'>'+rvIcon('check',15)+' 已读</button></div><h1 class="rvt">'+title+'</h1>'+body+'<button class="rvmore" data-rbook="'+v.n+'-'+v.page+'"'+(v.extra?' data-extra="'+v.extra+'"':'')+'>'+rvIcon('book',18)+'<span>'+(v.type==='q'?'查看原题与上下文':v.type==='s'?'接着读这一节':v.extra?'阅读完整专题':'回到教材推导')+' · 第 '+v.page+' 页</span>'+rvIcon('next',16)+'</button>'+more+planControls(v,r)+'</div>'
}
function rvFilter(){
 let r=revState();
 return '<div class="rvfilter"><input type="search" autocomplete="off" aria-label="检索复习条目" id="rvFind" placeholder="'+(r.kind==='r'?'搜索论文、作者、定理或关键词':'搜索标题、章节或关键词')+'" value="'+clean(rvSearch)+'"><div class="rvflex"><select id="rvChapter" aria-label="选择章节">'+Study.chapterOptions(r.chapter)+'</select><select id="rvMode" aria-label="选择复习进度">'+Object.entries(rvModes).filter(([k])=>k!=='limited'||r.kind==='r').filter(([k])=>k!=='due'||['e','q'].includes(r.kind)).map(([k,t])=>'<option value="'+k+'" '+(r.scope===k?'selected':'')+'>'+t+'</option>').join('')+'</select></div></div><div id="rvCount" aria-live="polite"></div><div id="rvList"></div>'
}
function rvRow(v,r,terms){
 const show=s=>terms.length?Study.highlight(s,terms):clean(s);
 const date=Study.planLabel(r,v.id);
 const badges=(r.later.includes(v.id)?'　待复习':'')+(r.seen.includes(v.id)?'　✓ 已读':'')+
   (v.status==='partial'?'<span class="partCheck">　部分核对</span>':'')+
   (date?'<span class="planDate'+(Study.due(r,v.id)?' overdue':'')+'">'+clean(date)+'</span>':'');
 let detail='';
 if(v.type==='e')detail='<em>'+show(v.steps.map(s=>s[1]).join(' · '))+'</em>';
 if(v.type==='r')detail='<em>'+show(v.title)+'</em><em>'+show(v.loc)+'</em>';
 if(terms.length){
  const content=Study.body(v),rest=content.toLowerCase();
  const matches=terms.filter(w=>rest.includes(w));
  if(matches.length)detail+='<em class="excerpt">'+show(Study.snippet(content,matches))+'</em>';
  else if(terms.some(w=>C[v.n].name.toLowerCase().includes(w)))detail+='<em>'+show(C[v.n].name)+'</em>';
 }
 return '<button class="rvrow" data-rid="'+v.id+'"><span><small>'+show('第 '+v.n+' 章　'+(v.author||v.title))+badges+
   '</small><b>'+show(v.ask)+'</b>'+detail+'</span>'+rvIcon('next',16)+'</button>';
}
function rvResults(){
 const box=by('rvList'),count=by('rvCount'),terms=Study.terms(rvSearch),r=revState();
 Study.indexedSearch(box,terms,Math.max(0,r.chapter),note=>{
  if(!rvTab||!box.isConnected)return;
  const pool=rvPool().filter(v=>{
    if(!terms.length)return true;
    const content=Study.body(v).toLowerCase();
    return terms.every(s=>v.search.includes(s)||content.includes(s));
  });
  count.textContent=note+pool.length+' 条'+(r.kind==='r'?'　·　按教材章节收录，跨章引用分列':'');
  const empty=r.scope==='due'&&!terms.length?'当前范围没有到期的卡片。':'没有符合条件的条目。';
  const focused=document.activeElement?.dataset?.rid;
  box.innerHTML=pool.map(v=>rvRow(v,r,terms)).join('')||
    (note.startsWith('正在')?'':'<div class="rvindex">'+empty+'<button data-rc="clear">查看全部</button></div>');
  if(focused)(box.querySelector('[data-rid="'+focused+'"]')||by('rvFind')).focus({preventScroll:true});
 });
}
function primaryLabel(v,r){
 if(Study.needsAnswer(v,r))return '查看答案';
 if(Study.due(r,v.id))return '完成复习';
 if(r.scope==='hold')return '掌握了';
 return r.seen.includes(v.id)?'下一条':'读完，下一条';
}
function toggleSolution(r){
 // Keep the focused button and long equation scrollers mounted.
 r.show=!r.show;save();
 const el=by('rvSol'),button=el.previousElementSibling;
 el.hidden=by('rvWhole').hidden=!r.show;
 button.classList.toggle('rvshown',r.show);
 button.setAttribute('aria-expanded',String(r.show));
 button.textContent=r.show?'收起详解':'查看推导与答案';
 rvDock.querySelector('[data-rc="done"] span').textContent=primaryLabel(rvCurrent(),r);
 const {top,bottom}=rvScroll.getBoundingClientRect();
 if((r.show&&el.getBoundingClientRect().top>bottom-150)||button.getBoundingClientRect().top<top)
   button.scrollIntoView({block:'start'});
}
function rvStatus(r,v){
 const pool=rvPool(),index=pool.indexOf(v),seen=r.seen.filter(id=>id[0]===r.kind).length;
 const counter=index<0?'':(index+1)+' / '+pool.length;
 const hint='已读 '+seen+' / '+rvData[r.kind].length+' '+(r.kind==='q'?'题':r.kind==='s'?'节':r.kind==='e'?'例':'条')+'　·　待复习 '+r.later.filter(id=>id[0]===r.kind).length+'　·　进度保存在本浏览器';
 const held=r.later.includes(v.id);
 return {seen,counter,hint,held,holdLabel:rvIcon(held?'marked':'mark',18)+(held?'已收藏':'待复习')};
}
// Storage updates should not tear down a focused control, a zoomed figure or a scrolled equation.
function refreshReview(){
 const r=revState(),v=rvCurrent(),s=rvStatus(r,v);
 rvH.querySelector('.rvprog i').style.width=100*s.seen/rvData[r.kind].length+'%';
 if(rvTab){rvResults();return}
 rvScroll.querySelector('.rvcounter').textContent=s.counter;
 rvScroll.querySelector('.rvhint').textContent=s.hint;
 rvScroll.querySelector('.rvtick').hidden=!r.seen.includes(v.id);
 const hold=rvDock.querySelector('.rvhold');
 hold.setAttribute('aria-pressed',String(s.held));hold.innerHTML=s.holdLabel;
 rvDock.querySelector('.rvgo span').textContent=primaryLabel(v,r);
 if(['e','q'].includes(v.type)){
   const date=Study.planLabel(r,v.id);
   rvScroll.querySelector('.plans span').textContent=date||'尚未安排';
   rvScroll.querySelector('[data-days="0"]').hidden=!date;
 }
}
// A phone may resume the same open card on the day it is due. The answer
// from yesterday must not count as checking today's attempt.
let reviewDay=new Date().toDateString();
function checkReviewDay(){
 const today=new Date().toDateString();
 if(reviewDay===today||document.hidden)return;
 reviewDay=today;
 if(!rvSession||!by('opening').hidden)return;
 const r=revState(),v=rvCurrent();
 if(v.type==='q'&&Study.due(r,v.id)){
  r.show=false;r.top=rvSavedTop=0;
  if(!rvTab){rvDraw(0);return}
 }
 refreshReview();
}
window.addEventListener('pageshow',checkReviewDay);
window.addEventListener('focus',checkReviewDay);
document.addEventListener('visibilitychange',checkReviewDay);
Study.atMidnight(checkReviewDay);
function rvDraw(top=0){
 let r=revState(),v=rvCurrent();
 if(!rvTab&&!C[v.n].loaded)return withChapter(v.n,()=>rvDraw(top));
 cancelLoading();
 const {seen,counter,hint,held,holdLabel}=rvStatus(r,v);
 reviews.style.setProperty('--rSize',r.size+'px');
 document.title=(rvTab?'复习目录':v.ask)+' · 随身复习';
 rvH.innerHTML='<div class="rvbar"><a class="rvlogo" href="index.html" data-map>'+rvIcon('prev',18)+'学习路线</a><span class="rvspace"></span><button class="rvnav" data-rc="size" aria-label="调整字号">Aa</button><button class="rvnav" data-rc="index">'+(rvTab?'回到卡片':rvIcon('list',17)+'目录')+'</button><button class="rvnav rvbook" data-rc="book">'+rvIcon('book',18)+'教材</button></div><div class="rvprog"><i style="width:'+100*seen/rvData[r.kind].length+'%"></i></div>'+(readOnly||!by('warn').hidden?'<div class="rvbad">本地存储不可用，离开前请从教材的阅读记录中导出备份。</div>':'');
 let main='<div class="rvcanvas">'+rvTabs();
 if(rvTab)main+=rvFilter();
 else{
  let filter=(r.chapter===-1?'主线':r.chapter===-2?'选读':r.chapter?'第 '+r.chapter+' 章':r.scope==='all'?'全书':'')+(r.scope!=='all'?' '+rvModes[r.scope]:'');
  main+='<div class="rvtools"><button data-rc="index">'+rvIcon('list',17)+filter+' <span class="rvcounter">'+counter+'</span></button><button data-rc="random">'+rvIcon('shuffle',17)+'换一条</button></div>'+rvDetail(v)+'<div class="rvhint">'+hint+'</div>'
 }
 rvScroll.innerHTML=main+'</div>';
 rvDock.hidden=rvTab;
 if(rvTab){
  rvResults();by('rvFind').oninput=e=>{rvSearch=e.target.value;rvResults();rvScroll.scrollTop=0};
  by('rvChapter').onchange=e=>{r.chapter=+e.target.value;save();rvResults();rvScroll.scrollTop=0;rvURL()};
  by('rvMode').onchange=e=>{r.scope=e.target.value;rvRecent=null;save();rvResults();rvScroll.scrollTop=0;rvURL()};
 }else{
  for(let el of rvScroll.querySelectorAll('div.widget')){el.innerHTML='<button data-rbook="'+v.n+'-'+v.page+'">进入教材做互动验算 →</button>';el.removeAttribute('id')}
  enableFigures(rvScroll);
  for(let el of rvScroll.querySelectorAll('.text .display')){el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label','展开公式')}
  rvDock.innerHTML='<div class="rvfoot"><button class="rvprev" data-rc="prev" aria-label="上一条">'+rvIcon('prev')+'</button><button data-rc="hold" class="rvhold" aria-pressed="'+held+'">'+holdLabel+'</button><button data-rc="done" class="rvgo"><span>'+primaryLabel(v,r)+'</span>'+rvIcon('next',17)+'</button></div>'
 }
 if(!rvTab)rvRendered=v.id;
 rvScroll.scrollTop=top;
 for(const a of rvH.querySelectorAll('[data-map]')){a.href=by('backToMap').href;if(by('backToMap').textContent==='返回')a.innerHTML=rvIcon('prev',18)+'返回导览'}rvURL()
}
function rvMove(action){
 checkReviewDay();
 const v=rvCurrent(),r=revState(),pool=rvPool(),i=pool.indexOf(v);
 if(action==='index'){
  if(!rvTab){saveCardPosition();rvSavedTop=rvScroll.scrollTop;rvTab=true;rvDraw(rvListPos)}
  else{
   rvListPos=rvScroll.scrollTop;
   if(pool.includes(v)&&rvRendered===v.id){rvTab=false;rvDraw(rvSavedTop);rvScroll.focus({preventScroll:true})}
   else if(pool.includes(v))rvPick(v,false,true);
   else if(pool.length)rvPick(pool[0]);
   else{r.kind=v.type;r.scope='all';r.chapter=0;rvPick(v)}
  }return
 }
 if(action==='book'){rvHide();return}
 if(action==='clear'){r.chapter=0;r.scope='all';rvSearch='';save();rvDraw();return}
 if(action==='size'){
  const steps=[17,18,20,22];r.size=steps[(steps.indexOf(r.size)+1)%steps.length];save();reviews.style.setProperty('--rSize',r.size+'px');say('复习字号 '+r.size+' px');return
 }
 if(action==='solution'||(action==='done'&&Study.needsAnswer(v,r))){
  if(v.type==='q')toggleSolution(r);
  return
 }
 if(action==='next'){rvPick(Study.neighbor(pool,v,1));return}
 if(action==='prev'){
  while(rvPrev.length){
   const prev=rvData.id[rvPrev.pop()];
   if(!prev||prev===v)continue;
   // Never escape a filtered queue to revisit an item just completed.
   if((r.chapter||r.scope!=='all')&&!pool.includes(prev))continue;
   rvPick(prev,false);return
  }
  rvPick(Study.neighbor(pool,v,-1),false);return
 }
 if(action==='random'){
  let choices=pool.filter(t=>t.id!==v.id),newer=choices.filter(t=>!r.seen.includes(t.id));
  if(newer.length)choices=newer;
  if(!choices.length){say('当前筛选只有一条，可在目录切换范围');return}
  rvPick(choices[Math.floor(Math.random()*choices.length)]);return
 }
 if(action==='hold'){
  if(r.later.includes(v.id))r.later=r.later.filter(x=>x!==v.id);else r.later.unshift(v.id);
  if(r.scope!=='hold'){save();rvDraw(rvScroll.scrollTop);return}
 }else if(action==='unread'){
  r.seen=r.seen.filter(x=>x!==v.id);
  if(r.scope!=='done'){save();rvDraw(rvScroll.scrollTop);return}
 }else if(action==='done'){
  Study.complete(r,v.id);
 }else return;
 save();
 let now=rvPool();
 if(!now.length){
  rvTab=true;rvSearch='';rvDraw();
  if(r.scope==='due')say('当前范围的到期复习已完成');
  return
 }
 let candidates=pool.slice(i+1).concat(pool.slice(0,i+1)).filter(t=>now.includes(t));
 let next=(r.scope==='all'?candidates.find(t=>!r.seen.includes(t.id)):null)||candidates[0]||now[0];
 rvPick(next);if(next===v)say('已读完当前范围，可在目录切换章节')
}
document.addEventListener('click',e=>{
 const hint=e.target.closest('button[data-hint]');
 if(hint){
  const content=by(hint.dataset.hint);
  content.hidden=!content.hidden;
  hint.setAttribute('aria-expanded',String(!content.hidden));
  hint.textContent=content.hidden?'看提示':'收起提示';
  return;
 }
 let el=e.target.closest('[data-recap]');
 if(el){e.preventDefault();e.stopImmediatePropagation();rvOpen(el.dataset.recap);return}
 if(!reviews.contains(e.target)||e.target.closest('figure.art'))return;
 e.stopPropagation();
 let eq=e.target.closest('.display');if(eq&&!getSelection().toString()){showFormula(eq);return}
 let a=e.target.closest('button,a');if(!a)return;
 let d=a.dataset;
 if(d.days){
  const r=revState(),v=rvCurrent(),days=+d.days;
  Study.plan(r,v.id,days);
  save();
  if(r.scope==='due'){const next=rvPool()[0];if(next)rvPick(next);else{rvTab=true;rvDraw()}}
  else rvDraw(rvScroll.scrollTop);
  say(days?'已安排 '+days+' 天后复习':'已取消复习计划');return;
 }
 if(d.rc){rvMove(d.rc);return}
 if(d.rvkind){
  let r=revState();r.kind=d.rvkind;rvSearch='';rvListPos=0;
  if(r.scope==='due'&&!['e','q'].includes(r.kind)||r.scope==='limited'&&r.kind!=='r')r.scope='all';
  if(rvTab){save();rvDraw();return}
  let pool=rvPool();
  if(!pool.length){rvTab=true;rvDraw();return}
  rvPick(pool.find(t=>t.id===rvSaved[r.kind])||pool.find(t=>!r.seen.includes(t.id))||pool[0]);return
 }
 if(d.rid){rvListPos=rvScroll.scrollTop;rvPick(rvData.id[d.rid],true,true);return}
 if(d.rbook){const [n,p]=d.rbook.split('-').map(Number);rvGoBook(n,p,d.extra);return}
 let m=a.getAttribute('href')?.match(/^#(?:c(\d+))?p(\d+)$/);
 if(m){e.preventDefault();rvGoBook(+m[1]||rvCurrent().n,+m[2])}
},true);
document.addEventListener('keydown',e=>{
 if(reviews.hidden||dialog.open)return;
 if(e.target.matches('figure.art')&&['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  const scrollers='.display,pre,.tabl,.text p,.text li';
  for(let el=e.target.closest(scrollers);el;el=el.parentElement?.closest(scrollers)){
   if(el.scrollWidth>el.clientWidth+1)return;
  }
 }
 if(e.key==='Escape'){if(rvTab)rvMove('index');else rvHide();e.preventDefault()}
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('#review .display[role]')){e.preventDefault();showFormula(e.target)}
 if(Study.shortcut(e)){
  e.preventDefault();if(!rvTab)rvMove('index');by('rvFind').focus()
 }else if(!rvTab&&by('opening').hidden){
  const action=Study.reviewKey(e,rvCurrent().type);
  if(action){e.preventDefault();rvMove(action)}
 }
 e.stopImmediatePropagation()
},true);

if(book.length!==28||book.some((c,i)=>c.n!==i+1))throw Error('章节数据不完整');
cancelLoading();
rvStartPage();
