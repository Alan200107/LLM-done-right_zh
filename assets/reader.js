'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),by=id=>document.getElementById(id);
function labOne(){
function rate(){
  const p=$('#errorRate').value/100,h=(p>0&&p<1)?-p*Math.log2(p)-(1-p)*Math.log2(1-p):0;
  $('#pr').textContent=Math.round(p*100)+'%';$('#length').style.width=h*100+'%';$('#hlong').textContent=h.toFixed(3)+' bit';
  $('#compare').textContent='多看一位，平均节省 '+(1-h).toFixed(3)+' bit。'+(p==.5?' 此时抄写和翻转的机会相同。':p>.5?' 更常翻转时，反过来猜更有利。':p==0?' 完全照抄，下一位就确定了。':' 试试把翻转概率调到 50%。');
}
function steps(){
  const n=+$('#steps').value;$('#step').textContent=n;
  const marker=$('#moving');marker.setAttribute('transform','translate('+(46+36*n)+' 0)');marker.style.visibility=n<=12?'visible':'hidden';[2**(-n),1/(n+1),(n+2)/(2*n+2)].forEach((q,i)=>marker.querySelectorAll('circle')[i].setAttribute('cy',153-132*q));
  const str=p=>p<.0001?p.toExponential(2):p.toFixed(4);
  $('#aa').textContent='甲　'+str(2**-n);$('#ab').textContent='乙　'+str(1/(n+1));$('#ac').textContent='丙　'+str((n+2)/(2*n+2));
}
$('#steps').oninput=steps;$('#errorRate').oninput=rate;rate();steps();

}
function labTwo(){
function bars(n,rows,cap,places=4){
  const scale=Math.max(...rows.map(r=>r[1]),0.000001);
  $('#b'+n).innerHTML=rows.map(r=>'<div class="result"><span>'+r[0]+'</span><div><i style="width:'+Math.max(0,100*r[1]/scale)+'%"></i></div><b>'+r[1].toFixed(places)+'</b></div>').join('');
  $('#c'+n).textContent=cap;
}
function reset(){
 const read=i=>{let v=+$('#r'+i).value;$('#v'+i).textContent=i==3?v:v+'%';return i==3?v:v/100};
 const r=read(1),q=read(2),k=read(3),p=read(4),a=read(5),ln=Math.log;
 const risk=r=>-.75*ln(r)-.25*ln(1-r),rel=(p,q)=>p*ln(p/q)+(1-p)*ln((1-p)/(1-q));
 bars(1,[['期望损失',risk(r)],['可达到的最低值',risk(.75)]],'偏离真实报价多付 '+Math.max(0,rel(.75,r)).toFixed(4)+' nat。');
 let first=rel(.75,q), d=(.75-q)*ln(2);
 bars(2,[['完整路径 KL',first+.75*ln(2)],['错用模型权重',first+q*ln(2)]],(q==.75?'两种前缀权重恰好一致。':'换权重后'+(d>0?'少算':'多算')+Math.abs(d).toFixed(4)+' nat。')+'只有第一步的模型分布被改变。');
 bars(3,[['词元等权',1/(1+k)],['篇内先平均',.5]],'两行显示各自学到的最优概率。长度为 1 时二者相同。');
 const logit=v=>ln(v/(1-v)),kl=rel(p,a);
 bars(4,[['精确 KL',kl],['概率坐标近似',(p-a)**2/(2*p*(1-p))],['对数优势近似',p*(1-p)*(logit(a)-logit(p))**2/2]],'单位为 nat。试试把两个概率拉远，观察两种局部近似各自的误差。',8);
}
if($('#r1')){$$('.widget input').forEach(el=>el.oninput=reset);reset()}

}
const C=Object.fromEntries(book.map(c=>[c.n,c])),parts=[[1,4,'概率、信息与表示'],[5,8,'Transformer 的数学结构'],[9,13,'预训练、泛化与规模律'],[14,17,'表达能力与上下文学习'],[18,21,'微调、偏好与策略优化'],[22,25,'生成、推理与统计评估'],[26,28,'训练与推理系统']];
const rail=by('railnav'),desk=by('desk'),view=by('reader'),dialog=by('modal'),pane=by('pane'),pad=i=>String(i).padStart(2,'0'),chName=n=>'第 '+n+' 章　'+C[n].name,pName=t=>C[t.n].ps[t.p-1][0],stamp=t=>new Date(t).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}),KEY='llm-done-right.zh.2';
const clean=s=>String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const hash=(n,p)=>'#c'+n+'p'+p,addr=t=>hash(t.n,t.p),valid=(n,p)=>Number.isInteger(n)&&!!C[n]&&Number.isInteger(p)&&p>=1&&p<=C[n].ps.length;
const blank=()=>({format:'math-llm-study-2',last:0,at:{},finish:{},seen:{},fav:[],log:[],font:18,auto:true});
const oldAnchors={"2/14":[0,1,2,3,4,5,6,7,8,9,11],"4/5":[0,1,2,3,4,5,6,7,8,10],"4/10":[0,1,2,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,25,26,27,28,29],"4/24":[0,1,2,3,4,5,6,7,8,9,11],"4/38":[0,1,2,3,4,5,6,7,8,9,10,12,13],"5/13":[0,1,2,3,6,7,8,9,10,13,14,15],"6/7":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,20,21,22,23,24,26,27,28],"6/20":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,22,23,24,25,26,27],"6/39":[0,1,2,3,4,5,6,7,8,9,10,12,13],"7/4":[0,1,2,3,4,5,6,7,10,11],"7/16":[0,1,2,3,4,5,6,7,8,9,14],"7/25":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,26,27],"8/20":[0,1,2,3,4,5,6,7,8,11,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30],"8/29":[0,1,2,3,4,5,6,7,8,9,12,13],"9/11":[0,1,2,3,4,5,6,7,10,11],"9/15":[0,1,2,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"9/38":[0,1,2,3,4,5,6,7,10,11,12,13,14,15],"10/12":[0,1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27],"10/19":[0,1,2,3,4,6,7,8,9],"10/20":[0,1,2,3,4,5,6,7,11,12],"10/21":[0,1,2,3,4,5,6,7,11,12,13],"11/6":[0,1,4,5,6,7,8,9,10,11],"11/15":[0,1,2,4,5,6,7,8,9,10,11],"11/17":[0,1,2,3,4,5,6,7,10,11],"11/20":[0,1,2,3,4,5,6,9,10,11],"11/29":[0,1,2,3,4,5,6,7,8,9,13],"12/16":[0,1,2,3,4,5,6,7,8,12],"12/25":[0,1,2,3,4,7,8,9,11,12,13,14,15,16,17,18,19,22,23,24,25,26,27],"12/27":[0,1,2,3,4,5,6,7,8,11,12],"13/3":[0,1,2,3,4,5,8,9,10,11,12,13],"13/25":[0,1,2,3,4,5,6,7,9,10,11],"14/16":[0,1,2,3,4,5,6,7,8,9,10,12],"15/24":[0,1,2,3,4,5,6,8,9],"16/11":[0,4,5,5,6,7,8,9,10,11],"17/7":[0,1,2,3,4,5,8,9,10],"17/14":[0,1,2,3,4,5,7,8,9,10],"17/25":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,21,22,23,24,25,26,27],"17/29":[0,1,2,3,4,5,7,8,9,10],"17/39":[0,1,2,3,4,5,6,7,8,9,10,13,14,15],"18/18":[0,1,2,3,6,7,8,9,10,11],"18/23":[0,1,2,5,6,7,8,9,10],"19/14":[0,1,2,3,5,6,7,8,9,10],"19/19":[0,1,2,3,4,5,7,8],"20/11":[0,1,2,3,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],"20/16":[0,1,2,3,4,5,6,9,10,11],"20/17":[0,1,2,3,4,5,8,9,10],"20/23":[0,1,2,3,4,5,6,7,9,10],"21/10":[0,1,2,3,4,5,6,7,10],"21/24":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,17,18,19,21,22,23,24,25],"21/25":[0,1,2,3,4,6,7,8,9,10],"21/29":[0,1,2,3,4,5,6,8,9,10],"22/23":[0,1,2,3,4,5,6,7,8,10],"22/26":[0,1,2,3,4,5,8,9,10,11,12],"23/13":[0,1,4,5,6,7,8,9,10,11],"23/18":[0,1,2,3,6,7,8,9,10],"24/14":[0,1,2,3,4,5,8,9],"24/23":[0,1,2,3,4,5,7,8],"25/5":[0,1,2,5,6,7,8,9],"25/7":[0,1,2,3,4,5,6,7,8,13],"25/13":[0,1,2,3,5,6,7,8],"25/20":[0,1,2,3,4,5,6,7,8,11,12],"26/6":[0,1,2,3,4,5,6,7,8,11,12],"26/15":[0,1,2,3,4,5,8,9],"26/18":[0,1,3,4,5,6,7,8,9],"27/9":[0,1,4,5,6,7,8,9,10],"28/6":[0,1,2,3,4,5,11,12,13],"28/9":[0,1,2,3,4,5,6,7,9,10],"28/12":[0,1,2,3,4,5,9],"28/14":[0,1,2,3,4,5,6,7,9,10],"28/29":[0,1,2,3,4,5,8,9]};
const editionPapers={"6/17":[0,1,2,3,4,5,6,7,9,10,11],"7/3":[0,1,2,4,5,6,7,8,9,10,11,12],"7/27":[0,1,2,3,5,6,7,8,9,10,11,12]};
function trimLoc(t){
 if(!t||!valid(t.n,t.p))return null;
 const fit=(x,d=0)=>Number.isFinite(x)&&Math.abs(x)<1e6?x:d;
 let j=Math.trunc(fit(t.j,-1)),map=oldAnchors[t.n+'/'+t.p];
 if(!t.checkedEdition && j>=0 && map && map[j]!==undefined)j=map[j];
 const map2=editionPapers[t.n+'/'+t.p];
 if(!t.citationEdition && j>=0 && map2 && map2[j]!==undefined)j=map2[j];
 return {n:t.n,p:t.p,checkedEdition:true,citationEdition:true,slug:['lab','topic','bridge'].includes(t.slug)?t.slug:'',j,r:fit(t.r),s:fit(t.s),y:fit(t.y),w:fit(t.w),h:fit(t.h),f:fit(t.f),time:Number.isFinite(t.time)&&t.time>0&&t.time<=8640000000000000?t.time:Date.now(),mode:['all','story','test'].includes(t.mode)?t.mode:'all'}
}
function verify(obj){
 if(!obj||obj.format!=='math-llm-study-2'||!Array.isArray(obj.fav)||!Array.isArray(obj.log)||!obj.at||!obj.finish||!obj.seen)throw Error('无效的阅读记录');
 const s=blank();s.font=[16,17,18,19,20,21,22].includes(obj.font)?obj.font:18;s.auto=obj.auto!==false;
 for(let {n,ps} of book){
  if(obj.finish[n]===true)s.finish[n]=true;
  let t=trimLoc(obj.at[n]);if(t&&t.n===n)s.at[n]=t;
  if(Array.isArray(obj.seen[n]))s.seen[n]=[...new Set(obj.seen[n].filter(i=>valid(n,i)))];
 }
 if(Number.isInteger(obj.last)&&s.at[obj.last])s.last=obj.last;
 s.lastView=obj.lastView;s.review=reviewCheck(obj.review);s.log=obj.log.map(trimLoc).filter(Boolean).slice(0,120);s.fav=obj.fav.map(trimLoc).filter(Boolean).slice(0,1500);return s;
}
let store=blank(),readOnly=false;try{const v=localStorage.getItem(KEY);if(v)store=verify(JSON.parse(v));localStorage.setItem(KEY,JSON.stringify(store))}catch(_){readOnly=true;by('warn').hidden=false}
let active=0,page=0,mode='all',homeKind='contents',homeY=0,session=null,navLock=false,saveLater,token=0,toastTimer,filtered=[],marker=null,searchIndex=null,armed=false;
const at=n=>store.at[n]||{n,p:1,mode:'all'},last=()=>store.at[store.last],font=()=>document.documentElement.style.setProperty('--f',store.font+'px');
font();if('scrollRestoration' in history)history.scrollRestoration='manual';
function save(){try{if(typeof reviews!='undefined'&&!reviews.hidden&&!rvTab&&store.review?.last)store.lastView='review';else if(active&&reviews.hidden)store.lastView='book';localStorage.setItem(KEY,JSON.stringify(store));by('warn').hidden=true}catch(_){by('warn').hidden=false}}
function say(t){const m=by('msg');m.textContent=t;m.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>m.style.display='none',2200)}
function newest(t){return store.fav.findIndex(a=>a.n===t.n&&a.p===t.p&&(a.slug||'')===(t.slug||''))}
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
function resumeLink(n,txt,cls=''){return '<a data-resume="'+n+'" class="'+cls+'" href="'+addr(at(n))+'">'+txt+'</a>'}
function markButton(n){return '<button data-finish="'+n+'" class="mark '+(store.finish[n]?'checked':'')+'" aria-pressed="'+!!store.finish[n]+'">'+(store.finish[n]?'✓ 已读':'标为已读')+'</button>'}
function reason(c,j){
 const [id,title,l]=c.labs[j];return tagLink(c.n,c.starts[j],'<span class="id">'+id+'</span><span>'+clean(title)+'</span><small>'+(l.includes('★')?'★ 必推':l)+'</small>','sectionLink')
}
function item(c){
 const n=c.n,t=store.at[n],seen=store.seen[n]?.length||0;
 return '<div class="row" id="row'+n+'"><div class="n">'+pad(n)+'</div><div class="stack"><div class="between"><h3>'+tagLink(n,1,'<span class="narrow">第 '+n+' 章　</span>'+clean(c.name))+'</h3>'+markButton(n)+'</div><p>'+clean(c.question)+'</p><div class="flags">'+
 (t?resumeLink(n,'续读第 '+t.p+' 页 →','featured'):'')+tagLink(n,2,'本章路线')+stage(c)+tagLink(n,c.paper,'论文导读')+'<button data-recap="e'+n+'-1">本章例解</button><button data-recap="'+('chap-'+c.n)+'">复习本章</button>'+tagLink(n,c.q,'12 道习题')+tagLink(n,c.q+3,'习题详解')+'</div>'+
 (seen?'<div class="tail"><div class="track"><i style="width:'+100*seen/c.ps.length+'%"></i></div><small>已浏览 '+seen+' / '+c.ps.length+' 页</small></div>':'')+
 '<details '+(n===3?'open':'')+'><summary>展开 6 个小节</summary><div class="rowgrid">'+c.labs.map((_,i)=>reason(c,i)).join('')+'</div></details></div></div>'
}
function listing(t,j,type){
 const x=type==='marked',s=type==='recent';return '<div class="listline"><a href="'+addr(t)+'" data-list="'+j+'" data-kind="'+type+'"><span>'+clean(chName(t.n))+'　·　第 '+t.p+' 页</span><b>'+clean(spotLabel(t))+'</b><span>'+stamp(t.time)+(t.mode==='all'?'':t.mode==='story'?' · 先读直觉':' · 习题模式')+'</span></a>'+(s||x?'<button data-remove="'+j+'" data-kind="'+type+'">移除</button>':'')+'</div>'
}
function showHome(kind='contents'){
 active=0;page=0;homeKind=kind;session=null;view.hidden=true;view.replaceChildren();desk.hidden=false;document.title='大语言模型的数学原理 · 随身复习版';by('mini').hidden=true;by('done').hidden=by('flag').hidden=true;by('where').textContent=kind==='contents'?'数学博士课程　/　随身复习版':tabNames[kind];by('homeTop').hidden=kind==='contents';
 let t=last(),res=t||at(1);
 let card='<div class="resume"><svg class="artwork" viewBox="0 0 300 200" fill="none" stroke="#84c1b1" stroke-width="1.4">'+Array.from({length:12},(_,i)=>'<path d="M'+(12*i)+' 189 Q '+(148-3*i)+' '+(10+i*6)+' 284 '+(24+i*13)+'"/>').join('')+'</svg><div><small>'+(t?'上次读到　·　'+stamp(t.time):'从第一章开始　/　先看一次词元预测')+'</small><b>'+clean(chName(res.n))+'</b><p>'+(t?'第 '+res.p+' 页　'+clean(spotLabel(res)):clean(C[res.n].question))+'</p></div>'+resumeLink(res.n,t?'继续阅读　→':'读第一章　→','launch')+'</div>';
 let html='<div class="overline">大语言模型的数学原理</div><h1>'+tabNames[kind]+'</h1>';
 if(kind==='contents'){
    html='<div class="overline">理论推导　·　经典论文　·　习题详解</div><h1>大语言模型的数学原理</h1><p class="guide">7 篇　'+book.length+' 章　'+(book.length*6)+' 小节　'+book.length*12+' 道习题与详解</p>'+card+
    '<div class="jump">'+tagLink(1,1,'从第一章开始')+'<button data-recap="examples">概念例解</button><button data-recap="paperlist">论文索引</button><button data-recap="start">随身复习</button><button data-home="topics">专题路线</button><button data-home="star">★ 首轮重点</button><button data-home="recent">阅读历史</button><button data-home="marked">我的书签</button><button data-home="complete">已读章节</button></div>'+
    parts.map(([a,b,title],j)=>!C[a]?'':'<section class="unit" id="part'+(j+1)+'"><h2><span>第'+'一二三四五六七'[j]+'篇</span>'+title+'</h2>'+book.filter(c=>c.n>=a&&c.n<=b).map(item).join('')+'</section>').join('');
 }else if(kind==='topics'){html+=explore()
 }else if(kind==='star'){
    html+='<p class="guide">先看例子，再合上教材推一遍。检查每个等号在哪里用到了假设。</p>'+book.map(c=>c.labs.map(([id,name,l],i)=>l.includes('★')?'<div class="listline">'+tagLink(c.n,c.starts[i],'<span>'+clean(chName(c.n))+'</span><b>★ '+id+'　'+clean(name)+'</b>')+'</div>':'').join('')).join('')
 }else if(kind==='complete'){
    html+='<p class="guide">读完一章后可手动标记，点“✓ 已读”可以撤销。浏览位置单独保存。</p>'+(book.filter(c=>store.finish[c.n]).map(item).join('')||'<div class="notes">还没有标记为已读的章节。</div>');
 }else{
    let x=kind==='marked',L=x?store.fav:store.log;
    html+='<p class="guide">'+(x?'同一页的正文、专题和验算可以分别收藏。书签会保存添加时的段落位置。阅读时点击上方“书签”即可收藏。':'保留最近 120 次阅读和跳转。每条记录会更新到离开时的段落，点击可回到当时的位置。')+'</p>'+(L.length?L.map((a,i)=>listing(a,i,kind)).join(''):'<div class="notes">这里还没有'+(x?'书签':'阅读记录')+'。</div>')
 }
 desk.innerHTML=html;deskSide()
}
function sideRead(c){
 by('switcher').innerHTML='<select aria-label="切换章节" id="jumpTitle">'+book.map(k=>'<option value="'+k.n+'" '+(k.n===c.n?'selected':'')+'>'+pad(k.n)+'　'+clean(k.name)+'</option>').join('')+'</select>'+
 '<div class="modes">'+[['all','完整教材'],['story','先读直觉'],['test','做习题']].map(([m,v])=>'<button data-mode="'+m+'" class="'+(m===mode?'active':'')+'">'+v+'</button>').join('')+'</div><div class="flags" style="margin-top:10px;gap:12px;font-size:13px"><button data-home="contents">全书</button><button data-home="topics">专题</button><button data-home="recent">历史</button><button data-home="marked">书签</button><button data-home="complete">已读</button></div>';
 by('jumpTitle').onchange=e=>navigate(at(+e.target.value));
 let s='';c.ps.forEach(([t,m,k,x],i)=>{
    let p=i+1,j=c.starts.indexOf(p);
    if(j>=0)s+='<div class="group">'+(c.labs[j][2].includes('★')?'★ ':'')+k+'　'+clean(c.labs[j][1])+'</div>';
    if(p===c.paper||p===c.q||p===c.q+3)s+='<div class="group">'+(p===c.paper?'论文导读':p===c.q?'课后习题':'习题详解')+'</div>';
    let label=m==='intro'?'开篇':m==='solutions'?(2*(p-c.q-3)+1)+'–'+(2*(p-c.q-3)+2)+'　'+t:t;
    s+='<a href="'+hash(c.n,p)+'" data-page="'+p+'"><span class="id">'+pad(p)+'</span><span>'+clean(label)+'</span></a>';
    for(let key of ['bridge','topic'])if(c[key]?.[0]===p)s+=fLink(c.n,key,'<span class="id">研</span><span>'+clean(c[key][1])+'</span>','railFocus');
    if(p===labPage(c.n))s+=fLink(c.n,'lab','<span class="id">算</span><span>'+(labs[c.n]?.[1]||'动手验算')+'</span>','railFocus');
 });rail.className='reader';rail.innerHTML=s;
}
const modes={intro:'开篇',map:'阅读路线',read:'精读',core:'重点推导',deep:'进阶证明',paper:'原始论文',test:'章末检验',problems:'先独立作答',solutions:'习题详解',summary:'章末复习'};
function allowed(c,p,m){return m==='all'||(m==='story'?c.story.includes(p):p>=c.q&&p<c.q+3)}
function renderRead(n){
 const c=C[n];active=n;desk.hidden=true;view.hidden=false;by('done').hidden=by('flag').hidden=by('homeTop').hidden=by('mini').hidden=false;document.title=chName(n)+' · 随身复习版';
 sideRead(c);let head='<div class="readerhead">'+tagLink(n,1,'开篇')+tagLink(n,2,'本章路线')+stage(c)+tagLink(n,c.paper,'论文')+tagLink(n,c.q,'习题')+tagLink(n,c.q+3,'解答')+'<span class="space"></span><span class="meta">'+(mode==='story'?'直觉选读':mode==='test'?'独立练习':'完整教材')+'</span></div>';
 view.innerHTML=head+c.ps.map(([t,m,k,isnew,b],i)=>{
    const p=i+1,j=c.labs.findIndex(l=>l[0]===k),label=j<0?chName(n):k+'　'+c.labs[j][1],special=j>=0&&c.labs[j][2].includes('★')&&p===c.starts[j];
    return '<article class="'+m+'" id="p'+p+'" data-p="'+p+'" '+(allowed(c,p,mode)?'':'hidden')+'><header><a href="#p'+(j<0?2:c.starts[j])+'">'+clean(label)+'</a><b>'+(special?'★ 首轮必推':modes[m]||'精读')+'</b></header><div class="text">'+b+'</div><footer>'+tagLink(n,2,'第 '+n+' 章　/　本章路线')+'<span>'+pad(p)+' / '+c.ps.length+'</span></footer></article>'
 }).join('')+
 '<div class="between jumpEnd">'+(C[n-1]?resumeLink(n-1,'← 上一章'):'')+'<button class="primary" data-home="contents">全书目录</button>'+markButton(n)+(C[n+1]?resumeLink(n+1,'下一章 →'):'')+'</div>';
 filtered=$$('#reader article:not([hidden])');$$('#railnav a[data-page]').forEach(a=>a.classList.toggle('ghost',!allowed(c,+a.dataset.page,mode)));
 if(n===1)labOne();if(n===2)labTwo();if(n>=3)showLab(c);
 for(const i of new Set(c.papers.map(v=>v.page))){
  const loc=by('p'+i)?.querySelector('.text');
  if(loc)loc.insertAdjacentHTML('beforeend',rvLines(n,i))
 }
 inlineLessons(c);
 $$('.art').forEach(f=>f.onclick=()=>f.classList.toggle('large'));
 $$('.text').forEach(q=>{q.querySelectorAll('.display math').forEach(el=>{const src=el.querySelector('annotation')?.textContent;if(src){el.title='点击查看公式和 LaTeX';el.parentElement.tabIndex=0;el.parentElement.setAttribute('role','button');el.parentElement.setAttribute('aria-label','查看公式与 LaTeX')}})});
 updateDone();progress();
}
function updateDone(){
 let ok=!!store.finish[active];by('done').textContent=ok?'✓ 已读':'标为已读';by('done').setAttribute('aria-pressed',ok);
 let child=view.querySelector('[data-finish]');if(child)child.outerHTML=markButton(active)
}
function updateFlag(){
 if(!active)return;
 let yes=newest(capture()||{n:active,p:page})>=0;by('flag').setAttribute('aria-pressed',yes);by('flag').textContent=yes?'★ 已收藏':'☆ 书签';by('flag').title=yes?'移除当前位置的书签':'收藏当前段落'
}
function cursor(i,force=false){
 if((page===i&&!force)||!active)return;
 page=i;let L=C[active].ps.length;
 by('where').textContent=innerWidth<=365?active+'章':innerWidth<=465?active+'章 · '+pad(i)+'/'+L:'第 '+active+' 章　'+pad(i)+' / '+L;
 $('#mini i').style.width=100*i/L+'%';
 const pre=rail.querySelector('.on');if(pre)pre.classList.remove('on');
 const a=rail.querySelector('[data-page="'+i+'"]');
 if(a){a.classList.add('on');a.setAttribute('aria-current','location');const t=a.offsetTop-rail.offsetTop;if(force||t-rail.scrollTop<6||t-rail.scrollTop>rail.clientHeight-a.offsetHeight-6)rail.scrollTop=Math.max(0,t-rail.clientHeight*.35)}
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
 for(let i=0;i<arr.length;i++){let b=arr[i].getBoundingClientRect();if(b.top>q)break;if(b.height>0){j=i;r=(q-b.top)/stepHeight(arr[i])}}
 let slug='';
 for(let i=0;i<=j;i++){if(arr[i].classList.contains('seminar'))slug=arr[i].id;if(arr[i].classList.contains('widget'))slug='lab'}
 return {n:active,p,j,r,checkedEdition:true,citationEdition:true,slug,s:(q-box.top)/box.height,y:q-box.top,w:innerWidth,h:innerHeight,f:store.font,time:Date.now(),mode}
}
function setHistory(t,push){
 const link=t?addr(t):'#'+homeKind,st=t?{x:t}:{tab:homeKind,scroll:scrollY};
 try{history[push?'pushState':'replaceState'](st,'',link)}catch(_){}
}
function keep(t,historyToo=true){
 if(!t)return;
 cursor(t.p);updateFlag();
 store.last=t.n;store.at[t.n]=t;
 if(!store.seen[t.n])store.seen[t.n]=[];
 if(!store.seen[t.n].includes(t.p))store.seen[t.n].push(t.p);
 if(session&&store.log[0]===session)store.log[0]=t;
 else if(store.log[0]?.n===t.n&&store.log[0]?.p===t.p&&store.log[0]?.slug===t.slug)store.log[0]=t;
 else store.log.unshift(t);
 session=t;store.log.length=Math.min(120,store.log.length);
 if(historyToo&&by('review').hidden)setHistory(t,false);save()
}
function flush(hist=true){
 if(!by('review').hidden)return;
 preserveReadingPosition();
 clearTimeout(saveLater);if(navLock)return;
 if(active)keep(capture(),hist);
 else {homeY=scrollY;if(hist)setHistory(null,false)}
}
function place(t){
 let a=by('p'+t.p),offset=-15;
 if(t.focus){
   let target=t.focus==='lab'?a.querySelector('div.widget'):t.focus==='code'?a.querySelector('.codebar'):by(t.focus);
   if(target){window.scrollTo(0,Math.max(0,scrollY+target.getBoundingClientRect().top-guideLine()+2));return}
 }
 if(t.p===1&&!t.w){scrollTo(0,0);return}
 if(t.w){
    if(t.j>=0){
     let child=a.querySelector('.text').children[t.j];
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
 t.focus=raw.focus;let c=C[t.n];if(!allowed(c,t.p,t.mode))t.mode='all';
 if(!pop&&!origin)flush();else clearTimeout(saveLater);
 if(dialog.open)dialog.close();toggleRail(false);session=null;navLock=true;let k=++token;
 if(!pop)setHistory(t,!replace);
 if(active!==t.n||mode!==t.mode){mode=t.mode;renderRead(t.n)}
 cursor(t.p,true);place(t);const init=scrollY;
 const finish=()=>{if(k!==token)return;if(Math.abs(scrollY-init)<4)place(t);navLock=false;let z=capture();keep(z)};
 requestAnimationFrame(()=>requestAnimationFrame(finish));
}
function home(kind='contents',pop=false,y=0){
 if(!pop)flush();clearTimeout(saveLater);token++;navLock=false;toggleRail(false);if(dialog.open)dialog.close();showHome(kind);scrollTo(0,y);if(!pop)setHistory(null,true)
}
function finish(n){
 if(store.finish[n])delete store.finish[n];else store.finish[n]=true;
 save();progress();if(active)updateDone();else{let btn=document.querySelector('[data-finish="'+n+'"]');if(homeKind==='complete')showHome('complete');else{if(btn)btn.outerHTML=markButton(n);deskSide()}}
 say(store.finish[n]?'第 '+n+' 章已标为读完':'已撤销第 '+n+' 章的已读标记')
}
function star(){let t=capture();if(!t)return;let k=newest(t);if(k>=0)store.fav.splice(k,1);else store.fav.unshift(t);save();updateFlag();say(k>=0?'已移除当前位置的书签':'已保存到当前段落')}
function modal(title,html){by('modalTitle').textContent=title;pane.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function settings(){
 modal('阅读设置','<div class="between"><strong>正文字号</strong><span>'+store.font+' px</span></div><div class="actions"><button id="smaller" '+(store.font<=16?'disabled':'')+'>减小字号</button><button id="larger" '+(store.font>=22?'disabled':'')+'>放大字号</button></div><p>试读　先把样本均值写成一项一项的和，再对每一项取期望。</p><label><input type="checkbox" id="auto" '+(store.auto?'checked':'')+'> 打开教材时自动回到上次阅读的位置</label><p>若链接指定了其他章节或页码，会优先打开链接指向的内容。较长公式可以横向滚动，点击独立公式可展开并复制 LaTeX。</p><button class="primary" id="toData">阅读记录与备份</button>');
 pane.querySelector('p').style.fontSize=store.font+'px';
 by('auto').onchange=e=>{store.auto=e.target.checked;save()};
 by('smaller').onclick=()=>resizeFont(-1);by('larger').onclick=()=>resizeFont(1);by('toData').onclick=backup
}
function resizeFont(d){let t=capture();store.font=Math.max(16,Math.min(22,store.font+d));font();save();if(t)place(t);settings()}
function backup(){
 if(active)flush();
 const count=Object.keys(store.finish).length;
 modal('阅读记录与备份','<h3>已读 '+count+' 章　·　'+store.fav.length+' 个书签</h3><p>随身复习已读 '+revState().seen.length+' 条，待复习 '+revState().later.length+' 条。复习进度也包含在备份中。</p><p>阅读位置和历史存在当前浏览器的本地存储里。换浏览器、移动文件或清理浏览数据前，建议导出备份。导入后可在另一台设备续读。</p><div class="actions"><button id="export">导出阅读记录</button><button id="import">导入备份</button></div><p>“已读”由你手动勾选。“已浏览”记录停留过的阅读页。每章分别保存最后一次的位置和阅读模式。</p><div class="actions"><button data-home="recent">查看历史</button><button data-home="marked">查看书签</button><button data-home="complete">已读章节</button></div><p id="fileNote" role="status"></p>');
 by('export').onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(store,null,2)],{type:'application/json'}));a.download='LLM数学原理-阅读记录-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);by('fileNote').textContent='已请求下载备份。请妥善保管这个文件。'
 };by('import').onclick=()=>by('loadFile').click()
}
by('loadFile').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value='';
 try{
   if(f.size>3000000)throw Error();let v=verify(JSON.parse(await f.text()));
   modal('确认导入','<p>备份中有 '+Object.keys(v.finish).length+' 个已读章节、'+v.fav.length+' 个书签和 '+v.log.length+' 条阅读历史，另有 '+v.review.seen.length+' 条复习已读记录。导入将替换当前记录。</p><div class="actions"><button id="approve">确认替换</button><button id="cancel">保留当前记录</button></div>');
   by('cancel').onclick=backup;by('approve').onclick=()=>{token++;active=0;navLock=false;clearTimeout(saveLater);store=v;save();font();home('contents',true);setHistory(null,false);say('已导入阅读记录')}
 }catch(_){backup();by('fileNote').textContent='无法读取。请选择本书导出的 JSON 备份。'}
};
function search(){
 if(!searchIndex){
   searchIndex=[];for(let c of book)for(let [j,[t,m,k,x,b]] of c.ps.entries()){
    let extra=c.cases.filter(v=>v.steps.some(s=>s[0]===j+1)).map(v=>[v.title,v.name,...v.steps.filter(s=>s[0]===j+1).flat(),v.alt,v.lim].join(' ')).join(' ');
    let raw=(b.replace(/<[^>]*>/g,' ')+' '+extra).replace(/\s+/g,' ');if(c.topic[0]===j+1)t+='　·　'+c.topic[1];if(c.bridge?.[0]===j+1)t+='　·　'+c.bridge[1];
    let sec=c.labs.find(l=>l[0]===k)?.[1]||'';
    searchIndex.push([c.n,j+1,t,(k+' '+t+' '+sec).toLowerCase(),(k+' '+sec+' '+raw).toLowerCase()])
   }
 }
 modal('搜索全书','<input type="search" id="query" placeholder="输入关键词、论文名或小节号" aria-label="搜索全书"><p id="hits"></p><div id="results"></div>');let q=by('query');
 q.oninput=()=>{
   let term=q.value.toLowerCase().trim();if(!term){by('hits').textContent='可用空格组合多个关键词，例如“梯度 归一化”。';by('results').innerHTML='';return}
   let list=searchIndex.filter(x=>term.split(/\s+/).every(w=>x[4].includes(w)));
   list.sort((a,b)=>Number(b[3].includes(term))-Number(a[3].includes(term)));
   by('hits').textContent='找到 '+list.length+' 页';
   by('results').innerHTML=list.map(([n,p,t])=>'<div class="listline">'+tagLink(n,p,'<span>'+clean(chName(n))+'　·　第 '+p+' 页</span><b>'+clean(t)+'</b>')+(C[n].topic[0]===p?fLink(n,'topic','专题 ↗','direct'):C[n].bridge?.[0]===p?fLink(n,'bridge','选读 ↗','direct'):'')+'</div>').join('')
 };q.oninput();q.focus()
}
const scale=(x,a,b)=>Math.max(a,Math.min(b,x)),sig=x=>1/(1+Math.exp(-x)),sq=x=>x*x;
function choose(n,k){if(k<0||n<k)return 0;let a=1;for(let i=1;i<=Math.min(k,n-k);i++)a=a*(n-i+1)/i;return Math.round(a)}
const labs={
3:[5,'同一段文字，两种切法','生成词元 ab 的概率','%',1,49,1,25,'每次独立抽卡，a、b 各占 1/4，ab 占 p，结束占 1/2−p。观察漏掉 a 接 b 的代价。','单卡路径为 p × (1/2−p)，双卡路径为 (1/4)² × (1/2−p)。',x=>{let p=x/100,h=.5-p;return [['单卡路径',p*h],['双卡路径',h/16],['全文概率',(p+1/16)*h]]},'调到 25%，两条相加是否为 5/64？'],
4:[2,'负例数怎样移动最优打分','每个正例的负例数','',1,16,1,4,'某词对的正例质量为 0.12，每次噪声抽样的对应质量为 0.02。打分可以独立调整。','最优分数 s = ln(6/k)，最优二分类概率为 6/(6+k)。',k=>[['正例质量',.12],['总负例质量',.02*k],['最优分数',Math.log(6/k)],['正例概率',6/(6+k)]],'找到使两类质量相等的 k，检查最优分数的符号。'],
5:[3,'降温后，两项并列第一会怎样','温度','',.05,4,.05,1,'打分为 (2, 2, 0)。先减行最大值，再算三个概率与熵。','令 t = exp(−2/T)，前两项各为 1/(2+t)，末项为 t/(2+t)。',T=>{let t=Math.exp(-2/T),p=1/(2+t),q=t*p;return [['第一项与第二项各',p],['第三项',q],['熵（nat）',-2*p*Math.log(p)-q*Math.log(q)]]},'降温到接近零，熵趋近 ln 2。为什么还保留一份二选一的不确定性？'],
6:[3,'旋转的相位差','键位置减查询位置','',-12,12,1,3,'单个二维块，查询 (1,0)，键 (0,1)。每步旋转 π/6，固定查询位置 3。这里让位置取任意整数，不加因果掩码。下方是未经缩放的点积。','一起平移 7 步前后都应得到 −sin(Δπ/6)。',d=>{let t=Math.PI/6,f=m=>Math.sin(m*t)*Math.cos((m+d)*t)-Math.cos(m*t)*Math.sin((m+d)*t);return [['原坐标',d%6?f(3):0],['一起平移后',d%6?f(10):0],['相对位移公式',d%6?-Math.sin(d*t):0]]},'把 +3 改为 −3。两次距离相同，点积为什么变号？'],
7:[2,'归一化到底消掉了哪些方向','稳定常数 ε','',0,2,.01,.1,'输入 (−1,0,1)，方差为 2/3，忽略可学习增益和偏置。比较三个方向上线性化后的长度倍率。','令 s = √(2/3+ε)。平移、中心化径向和切向倍率依次为 0、ε/s³、1/s。',e=>{let s=Math.sqrt(2/3+e);return [['全一方向',0],['中心化径向',e/s**3],['正交切向',1/s]]},'将 ε 设为 0，看看零空间维数何时改变。'],
8:[4,'均匀分配也可能超载','单个专家容量',' 个词元',1,16,1,6,'16 个词元，4 个专家，每次只选一个。比较独立均匀路由和 16 个词元共同选中同一位专家的情形。只观察指定专家。','独立时对 Bin(16,1/4) 的大于容量部分求和。完全相关时只可能收到 0 或 16 项。',k=>{let r=0;for(let i=k+1;i<=16;i++)r+=choose(16,i)*.25**i*.75**(16-i);return [['独立时超载率',r],['完全相关时超载率',k===16?0:.25]]},'两种方案下每个专家的平均负载都是 4，尾部概率还会相同吗？'],
9:[1,'梯度下降什么时候越过谷底','步长 η','',0,.65,.01,.15,'一维二次函数 f(x)=2x²，从 x₀=1 开始，梯度为 4x。','第 t 步坐标 xₜ=(1−4η)ᵗ，损失比为 (1−4η)²ᵗ。',a=>[['第一步坐标',1-4*a],['第二步坐标',(1-4*a)**2],['第四步损失比',(1-4*a)**8]],'依次试 0.25、0.4、0.5、0.6。区分振荡收敛、等幅振荡和发散。'],
10:[1,'同样的时间，两条谱方向学到多少','梯度流时间','',0,10,.1,1,'核矩阵固定，两个特征值分别为 0.2 和 2。梯度流满足残差导数等于负核矩阵乘残差。两个方向初始残差都是 1。','第 i 个方向的剩余比例为 exp(−λᵢ t)。',t=>[['慢方向残差',Math.exp(-.2*t)],['快方向残差',Math.exp(-2*t)],['剩余平方范数比',(Math.exp(-.4*t)+Math.exp(-4*t))/2]],'为什么训练误差很小时，某些小特征值方向仍可能没学好？'],
11:[1,'重叠窗口究竟提供了多少信息','窗口间的相同相关系数','',0,1,.01,.3,'10 篇独立文档，每篇给 20 个窗口。窗口方差为 1，同篇内任意两个不同窗口的相关系数为 ρ。','均值方差为 (1+19ρ)/200。按相同方差换算有效独立样本数。',r=>[['实际均值方差',(1+19*r)/200],['有效独立样本数',200/(1+19*r)],['相对独立时标准误倍数',Math.sqrt(1+19*r)]],'调到 ρ=1，观察 200 条记录还剩几个独立单位的精度。'],
12:[2,'稀有领域的权重会有多大','领域 A 的抽样比例','%',1,99,1,10,'目标分布对两个领域等权。A 的损失恒为 1，B 恒为 0。样本独立，使用未自归一化的重要性权重。','A 的权重为 1/(2p)。单样本加权损失的方差等于 1/(4p)−1/4。',x=>{let p=x/100;return [['A 的权重',.5/p],['期望损失',.5],['单样本方差',.25/p-.25]]},'抽样概率趋近零时仍可无偏，但会发生什么？'],
13:[2,'同一算力下，参数和数据怎样分','归一化参数量 N','',2,60,.5,20,'约束 ND=400，假定可约损失为 1/√N + 1/√D。这组数仅用于验证最优性条件。','代入 D=400/N。两项的乘积固定为 1/20，和在两项相等时最小。',n=>[['参数项',1/Math.sqrt(n)],['数据项',Math.sqrt(n)/20],['总可约损失',1/Math.sqrt(n)+Math.sqrt(n)/20]],'比较 N=10、20、40，解释两侧为什么给出相同或不同的损失。'],
14:[4,'一个位置最多能占多少权重','可见位置数','',2,500,1,100,'所有注意力打分都在 [−2,2]。让一个目标词取得 2，其余全部为 −2。','最大份额为 1/[1+(n−1) exp(−4)]。对照均匀权重 1/n。',n=>[['最大可得份额',1/(1+(n-1)*Math.exp(-4))],['均匀份额',1/n],['达到一半所需分差',Math.log(n-1)]],'现有分差最大为 4。第几个可见位置加入后，目标词再也拿不到一半？'],
15:[1,'看到多少次正面才该相信甲','四次投掷中的正面次数','',0,4,1,3,'甲、乙硬币的正面概率分别为 3/4、1/4。先验各半，抽定一枚后连续投掷。','四次中 k 次正面，甲对乙的似然比为 3^(2k−4)。下一次正面概率是两枚硬币按后验的加权平均。',k=>{let r=3**(2*k-4),p=r/(1+r);return [['甲的后验',p],['乙的后验',1-p],['下次正面概率',.25+.5*p]]},'两正两反时试着交换抛掷次序。为什么后验不变？'],
16:[3,'有限样本最优步长','独立示例数 n','',1,60,1,1,'一维无噪声模型 yᵢ=xᵢ，xᵢ 独立标准正态。从 0 出发，按平均半平方损失走一步，目标权重为 1。','样本二阶矩均值为 1，方差为 2/n。风险为 (η−1)²+2η²/n，最优 η=n/(n+2)。',n=>[['最佳步长',n/(n+2)],['最小均方误差',2/(n+2)],['直接取步长 1 的误差',2/n]],'只有一条示例时，走完整一步为什么可能比不走更差？'],
17:[3,'必要性与充分性可能相差多大','两条路径的交互系数','',-1,1,.05,.5,'两条路径开关 a,b 只取 0 或 1。固定读出 f(a,b)=0.2a+0.3b+γab，观察路径 a。','移除 a 造成的损失按关掉前减去关掉后计算，即 f(1,1)−f(0,1)。单独接通 a 的增益取 f(1,0)−f(0,0)。',g=>[['移除损失',.2+g],['单独加入增益',.2],['两者之差',g]],'当 γ 小于 −0.2 时，移除一条路径反而能提高读出。这和它单独有效矛盾吗？'],
18:[3,'秩约束能节省多少参数','秩 r','',1,64,1,8,'一个 64×64 的更新矩阵恰好为秩 r。比较两因子的存储与矩阵本身的自由度。','分解存 128r 个数。中间可逆换基带来 r² 个冗余自由度。',r=>[['两个因子参数量',128*r],['秩 r 自由度',128*r-r*r],['完整矩阵参数量',4096]],'当 r 超过 32，因子参数比完整矩阵还多。函数约束与存储约束有什么区别？'],
19:[2,'多数偏好何时反而难以估计','第一项相对第二项的分差','',-8,8,.1,1,'同一对候选比较一次，采用 Bradley–Terry 模型。负对数似然在分差方向的二阶导数与实际胜负无关。','若 p=1/(1+exp(−s))，曲率为 p(1−p)。',s=>{let p=sig(s);return [['第一项胜率',p],['单次曲率',p*(1-p)],['爆冷时损失',-Math.log(s>=0?1-p:p)]]},'比较分差 0 与 6。哪一种比较在当前参数附近提供更多局部信息？'],
20:[4,'把自己的奖励也算入基线','组内独立采样数 G','',2,32,1,4,'固定提示，从当前策略独立同分布抽样，假设真实梯度为 1，得分函数均值为 0。只减组均值，不除标准差，不截断。','包含自身时，期望被乘以 (G−1)/G。去掉自身的平均值只依赖独立的其他样本。',g=>[['含自身组均值',1-1/g],['留一基线',1],['两者期望差',1/g]],'当组大小是 2，原梯度有多大比例被自身项抵消？'],
21:[0,'奖励和参考策略的拉力','KL 惩罚系数 β','',.1,5,.1,1,'A、B 两个回答的参考概率为 0.2、0.8，奖励为 1、0。目标是期望奖励减 β 倍的 KL（待优化策略 ‖ 参考策略）。','最优 A 概率为 sigmoid(1/β−ln 4)。最优目标值为 β ln(0.2 exp(1/β)+0.8)。',b=>{let p=sig(1/b-Math.log(4)),v=b*Math.log(.2*Math.exp(1/b)+.8);return [['最优 A 概率',p],['KL 惩罚值',p-v],['最优目标值',v]]},'滑动到 A 的概率跨过一半，再解方程求恰好等于一半的 β。'],
22:[3,'草稿被接受的概率','草稿给 A 的概率','%',1,99,1,40,'目标分布给 A、B 的概率为 0.7、0.3。先抽草稿，按目标概率与草稿概率之比截到 1 决定是否接受。','两个词各自的接受质量为两分布对应概率的较小者。总拒绝率是全变差。',x=>{let q=x/100;return [['直接接受 A',Math.min(.7,q)],['直接接受 B',Math.min(.3,1-q)],['需要重新抽取',Math.abs(.7-q)]]},'令草稿先低估再高估 A。拒绝之后的剩余质量应分给哪一个词？'],
23:[2,'更多票一定更好吗','单次答对率','%',1,99,1,40,'同一道二元题独立抽三次。分别看正确答案出现过和最终被选中。','多数票成功率为 3p²(1−p)+p³。至少一次答对的概率为 1−(1−p)³。',x=>{let p=x/100;return [['单次答对',p],['三票多数答对',sq(p)*(3-2*p)],['至少一次答对',1-(1-p)**3]]},'为什么当 p 小于一半时，多抽两次对这两个目标的作用方向相反？'],
24:[2,'能不能把展厅和时间拼错','沿用原卡的概率 λ','%',0,100,1,80,'第一张卡等概率抽取，第二次以概率 λ 沿用原卡，否则重抽，仍可能抽回原卡。','东九与西十各占 (1+λ)/4，两种错误拼接各占 (1−λ)/4。',x=>{let l=x/100;return [['东九的概率',(1+l)/4],['东十的概率',(1-l)/4],['总拼错概率',(1-l)/2]]},'移动滑块时始终把前两项相加。只检查展厅出现频率能区分两种生成机制吗？'],
25:[0,'用十份答卷估计三次尝试','十次里的通过数 c','',0,10,1,2,'在同一道题上按相同规则独立生成十份，估计沿用该规则再独立生成三份时至少一份通过的概率。','组合估计为 1−C(10−c,3)/C(10,3)，代入法为 1−(1−c/10)³。',c=>[['组合估计',1-choose(10-c,3)/120],['代入法',1-(1-c/10)**3],['全错三元组比例',choose(10-c,3)/120]],'哪几个 c 使组合估计为 1？它代表未来必定通过吗？'],
26:[0,'按卡平均可能把方向弄反','乙卡有效词元数','',1,24,1,9,'甲卡有 1 个有效词元，梯度为 4。乙卡每个有效词元的梯度为 −1。','按有效词元平均为 (4−n)/(1+n)，两卡均值再平均为 (4−1)/2。',n=>[['词元等权梯度',(4-n)/(1+n)],['两卡均值的平均',1.5],['前者与后者之差',(4-n)/(1+n)-1.5]],'乙卡增加到多少个有效词元时，两个更新方向首次相反？'],
27:[0,'给分数整体加一千','公共平移量','',0,1000,10,0,'开篇三项分数一起加上 c。值仍为 2、5、8。先按前两项与最后一项切块，再把摘要移到共同最大值。','同一平移量在每个差中被约掉。直接取指数的中间值可能溢出。',c=>{let a=c+Math.log(2),b=c+Math.log(4),r=Math.exp(a-b);return [['合并后的指数和',1.5*r+1],['稳定输出',(6*r+8)/(1.5*r+1)],['直接计算',(2*Math.exp(c)+5*Math.exp(a)+8*Math.exp(b))/(Math.exp(c)+Math.exp(a)+Math.exp(b))]]},'向右移到 1000。检查无穷大除以无穷大时，为什么只能相信稳定公式。'],
28:[4,'补偿方向能减少多少损失','相关系数 ρ','',-.95,.95,.05,.9,'二次目标为 δ₁²+2ρδ₁δ₂+δ₂²，固定第一项改变量 δ₁=−0.49，暂时允许第二项连续取值。','配方得到 (δ₂+ρδ₁)²+(1−ρ²)δ₁²，所以最佳补偿是 0.49ρ。',r=>[['第二项改变量',.49*r],['直接固定的损失',.49**2],['最优补偿后的损失',(1-r*r)*.49**2]],'把相关系数从正改为负。为什么补偿的方向反过来，但节省的损失相同？']
};
function showLab(c){
 if(!labs[c.n])return;
 const [sec,title,desc,unit,lo,hi,step,val,example,rule,calc,prompt]=labs[c.n];
 let i=(c.starts[sec+1]||c.paper)-1,el=by('p'+i).querySelector('.text');
 const box=document.createElement('div');box.className='widget trial';box.id='tryMe';
 box.innerHTML='<h4>动手验算　·　'+title+'</h4><p>'+example+'</p><label>'+desc+'　<output id="number"></output><input id="slide" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+val+'"></label><div id="bars" aria-live="polite"></div><div class="legend">每行条长按该行可取的最大有限绝对值缩放。橙色表示负数，跨行比较请看数值。</div><p class="rule">'+rule+'</p><p><strong>想一想</strong>　'+prompt+'</p>';
 el.append(box);const slider=by('slide');let str=v=>!Number.isFinite(v)?'超出范围':v===0?'0':Math.abs(v)<1e-5?v.toExponential(2):String(+v.toFixed(5));
 const maxima=calc(val).map(()=>0);
 for(let i=0;i<=Math.round((hi-lo)/step);i++)calc(+(lo+step*i).toFixed(6)).forEach(([,a],j)=>{if(Number.isFinite(a))maxima[j]=Math.max(maxima[j],Math.abs(a))});
 function recalc(){
    let v=+slider.value,rows=calc(v);
    by('number').textContent=v+unit;
    by('bars').innerHTML=rows.map(([label,a],j)=>{
        const limit=maxima[j]||1;
        return '<div class="result '+(a<0?'negative':'')+'"><span>'+label+'</span><div><i style="width:'+(Number.isFinite(a)?100*Math.abs(a)/limit:0)+'%"></i></div><b>'+str(a)+'</b></div>'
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
function labPage(n){let c=C[n];return n<3?c.ps.findIndex(p=>p[4].includes('<div class="widget"'))+1:(c.starts[labs[n][0]+1]||c.paper)-1}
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
function gotoPiece(n,key,origin=false){
 let c=C[n];if(!c)return;
 if(key==='code'&&!c.topic[3])key='topic';
 if(key==='bridge'&&!c.bridge)return;
 const p=key==='lab'?labPage(n):key==='code'?c.topic[0]:c[key][0];
 navigate({n,p,mode:'all',focus:key},{replace:origin,origin})
}
function spotLabel(t){
 const c=C[t.n];let k=c.bridge&&c.bridge[0]===t.p?'bridge':c.topic[0]===t.p?'topic':null;
 if(t.slug==='lab')return '动手验算　'+(labs[t.n]?.[1]||pName(t));
 if(k&&t.slug===k)return '专题　'+c[k][1];
 return pName(t)
}
async function copyExample(btn){
 const code=btn.parentElement.nextElementSibling.querySelector('code');
 try{await navigator.clipboard.writeText(code.textContent);say('已复制代码')}
 catch{let r=document.createRange();r.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(r);say('已选中代码，请用系统的复制命令')}
}
function showFormula(box){
 let m=box.querySelector('math'),source=m?.querySelector('annotation')?.textContent;if(!source)return;
 modal('公式与 LaTeX','<div class="display fullEq"></div><div class="codebar"><b>LaTeX</b><button data-copy="1">复制公式</button></div><pre class="eqCode"><code></code></pre>');
 pane.querySelector('code').textContent=source;
 let frame=pane.querySelector('.fullEq'),node=m.cloneNode(true);frame.append(node);
 let factor=Math.min(1,frame.clientWidth/(node.getBoundingClientRect().width+2));
 if(factor<1)frame.style.fontSize=Math.max(14,Math.floor(21*factor))+'px'
}

function startFromHash(){
 let s=location.hash.slice(1),t=s.match(/^c(\d+)p(\d+)$/),l=last();
 const loc=new URLSearchParams(location.search).get('jump')?.match(/^(fav|log)([0-9]{1,4})$/);
 if(loc){
   const saved=store[loc[1]]?.[Number(loc[2])];
   if(saved&&(s==='c'+saved.n+'p'+saved.p||saved.slug&&s===saved.slug+saved.n)){
     navigate(saved,{replace:true,origin:true});return
   }
 }
 const sub=s.match(/^(topic|bridge|lab|code)(\d+)$/);
 if(sub&&C[+sub[2]]&&(sub[1]!=='bridge'||C[+sub[2]].bridge)){gotoPiece(+sub[2],sub[1],true);return}
 if(t&&valid(+t[1],+t[2])){
   let a={n:+t[1],p:+t[2]};let target=store.auto&&l&&addr(l)===addr(a)?l:a;
   navigate(target,{replace:true,origin:true})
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
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea'))return;
 if(e.key==='/'){e.preventDefault();search()}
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
 const h=a.getAttribute('href');let m=h.match(/^#(?:c(\d+))?p(\d+)$/);
 if((e.metaKey||e.ctrlKey||e.shiftKey)&&m&&m[1])return;
 e.preventDefault();
 if(/^#trail[0-3]$/.test(h)){by(h.slice(1))?.scrollIntoView();return}
 if(/^#part[1-7]$/.test(h)){toggleRail(false);if(active||homeKind!=='contents')home();by(h.slice(1))?.scrollIntoView();return}
 if(d.list!=null){navigate((d.kind==='marked'?store.fav:store.log)[+d.list]);return}
 if(d.resume){navigate(at(+d.resume));return}
 if(m){let n=+m[1]||active,p=+m[2];navigate({n,p,mode:n===active&&allowed(C[n],p,mode)?mode:'all'})}
});
window.addEventListener('popstate',e=>{
 if(!e.state&&location.hash.startsWith('#review-')){rvOpen(location.hash.slice(8),true);return}if(e.state?.rv){rvOpen(e.state.idx?'index':e.state.rv,true);return} if(!reviews.hidden)rvHide(false);
 if(e.state?.x)navigate(e.state.x,{pop:true});
 else if(e.state?.tab)home(e.state.tab,true,e.state.scroll||0);else startFromHash()
});
window.addEventListener('scroll',()=>{
 if(navLock)return;
 if(active&&!armed){armed=true;requestAnimationFrame(()=>{armed=false;if(active&&!navLock)cursor(+visible().dataset.p)})}
 clearTimeout(saveLater);saveLater=setTimeout(()=>flush(),230)
},{passive:true});
window.addEventListener('pagehide',()=>flush());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});
let viewWidth=innerWidth;
function preserveReadingPosition(){
 if(viewWidth===innerWidth)return;
 viewWidth=innerWidth;
 if(active&&!navLock&&session&&session.n===active&&session.mode===mode){
  clearTimeout(saveLater);
  place(session);
  keep(capture(),false)
 }
}
window.addEventListener('resize',()=>{if(innerWidth>930)toggleRail(false);preserveReadingPosition()});
function reviewCheck(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 const ok=x=>typeof x==='string'&&/^[ersq][a-z0-9-]{2,20}$/.test(x);
 const ids=x=>Array.isArray(x)?[...new Set(x.filter(ok))].slice(0,1000):[];
 return {last:ok(r.last)?r.last:'',kind:['e','r','s','q'].includes(r.kind)?r.kind:'e',seen:ids(r.seen),later:ids(r.later),hist:ids(r.hist).slice(0,180),size:[17,18,20,22].includes(r.size)?r.size:18,chapter:Number.isInteger(r.chapter)&&r.chapter>=1&&r.chapter<=28?r.chapter:0,show:r.show===true,scope:['all','new','hold','done','recent','limited'].includes(r.scope)?r.scope:'all',autoHide:!!r.autoHide}
}
const mobileEdition=false,reviews=by('review'),rvScroll=by('rvScroll'),rvDock=by('rvDock'),rvH=by('rvHead');
let rvTab=false,rvSearch='',rvPrev=[],rvSaved={},rvOnly='',rvOrigin=null,rvData,rvSavedTop=0,rvListPos=0;
const rvKinds={e:'例解',r:'论文',s:'小节',q:'习题'};
const rvModes={all:'全部',new:'未读',hold:'待复习',done:'已读',recent:'最近读过',limited:'部分核对'};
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
   let html='<div class="worked" role="note"><div class="egcap">'+(x.extra?'延伸例解':'本页例解')+'　·　'+clean(topic)+'</div><strong>'+clean(x.title)+'</strong>';
   if(line!==x.steps[0][2])html+='<div class="egsetup">'+clean(x.steps[0][2])+'</div>';
   html+='<p>'+clean(line)+'</p><button data-recap="'+x.id+'">看完整计算、方法对比与反例　→</button></div>';
   text.insertAdjacentHTML('beforeend',html)
  }
 }
}
function worked(v){
 const target=rvData.id['e'+v.ref.replace('.','-')];
 const go=(p)=>'data-rbook="'+v.n+'-'+p+'"'+(v.extra?' data-extra="'+v.extra+'"':'');
 return '<div class="rvtext egflow">'+v.steps.map(([p,key,text],ix)=>
  '<section class="egpart"><div class="egline"><span>'+pad(ix+1)+'</span><b>'+clean(key)+'</b><button '+go(p)+' aria-label="查看第 '+p+' 页对应推导">'+(v.extra?'专题':p+' 页')+' ↗</button></div><p>'+clean(text)+'</p></section>').join('')+
  '<section class="egcompare"><h2>换一种方法看</h2><p>'+clean(v.alt)+'</p></section><section class="eglimit"><h2>改变条件会怎样？</h2><p>'+clean(v.lim)+'</p></section></div><button class="egnext" data-recap="'+target.id+'"><small>接着看　·　第 '+target.n+' 章　'+clean(target.name)+'</small><span>'+clean(target.ask)+' →</span></button>'
}

function rvInit(){
 if(rvData)return;
 rvData={e:[],r:[],s:[],q:[],id:{}};
 for(const c of book){
  const n=c.n;
  rvData.e.push(...lessonRows(c));
  for(let x of c.papers)rvData.r.push({...x,type:'r'});
  c.starts.forEach((page,j)=>rvData.s.push({id:'s'+n+'-'+j,n,page,type:'s',ask:c.ps[page-1][0],title:c.labs[j][0]+'　'+c.labs[j][1],tag:c.labs[j][2]}));
  const split=(p,k)=>{
   const text=c.ps[p-1][4],blocks=[...text.matchAll(/<h4>(\d+)[　 ]+([^]*?)<\/h4>/g)];
   return blocks.map((m,i)=>({num:+m[1],name:m[2],html:text.slice(m.index+m[0].length,blocks[i+1]?.index).replace(/<a href="#p\d+">(?:解答[^<]*|返回[^<]*)<\/a>/g,'').replace(/<p>\s*<\/p>/g,''),intro:text.slice(0,blocks[0].index).replace(/<h2>.*?<\/h2>/,'')}))
  };
  const questions=[],solutions=[];
  for(let j=0;j<3;j++) questions.push(...split(c.q+j));
  for(let j=0;j<6;j++) solutions.push(...split(c.q+3+j));
  for(let j=0;j<12;j++){
   let x=questions[j],y=solutions[j]; if(!x||!y||x.num!==j+1||y.num!==j+1)throw Error('题号不匹配 '+n+'-'+j);
   rvData.q.push({id:'q'+n+'-'+j,n,type:'q',page:c.q+Math.floor(j/4),sol:c.q+3+Math.floor(j/2),ask:x.name,title:'习题 '+(j+1),question:x.intro+x.html,solution:'<h4>'+y.name+'</h4>'+y.html})
  }
 }
 for(const k of Object.keys(rvKinds))for(let v of rvData[k]){
  v.search=[v.n,v.terms,C[v.n].name,v.title,v.ask,v.author,v.loc,v.tag,v.scope,v.answer,v.question?.replace(/<[^>]+>/g,' ')].join(' ').toLowerCase();
  rvData.id[v.id]=v
 }
}
const revState=()=>store.review||(store.review=reviewCheck());
function rvMatch(kind,scope,chapter){
 const r=revState();let base=rvData[kind];
 if(scope==='recent')base=r.hist.map(x=>rvData.id[x]).filter(v=>v&&v.type===kind);
 return base.filter(v=>(!chapter||v.n===chapter)&&(scope==='all'||scope==='recent'||(scope==='hold'&&r.later.includes(v.id))||(scope==='new'&&!r.seen.includes(v.id))||(scope==='done'&&r.seen.includes(v.id))||(scope==='limited'&&v.status==='partial')))
}
function rvPool(){const r=revState();return rvMatch(r.kind,r.scope,r.chapter)}
function rvCurrent(){let r=revState();return rvData.id[r.last]||rvData[r.kind][0]}
function rvLink(v){return '#review-'+v.id}
function rvURL(){
 if(reviews.hidden||!rvData)return;
 let v=rvCurrent();
 try{history.replaceState({rv:v.id,idx:rvTab},'',rvTab?'#review-'+({e:'examples',s:'sections',r:'paperlist',q:'exercises'}[revState().kind]||'index'):rvLink(v))}catch(_){}
}
function rvPick(v,remember=true,stay=false){
 if(!v)return;
 let r=revState();
 if(r.last&&r.last!==v.id&&remember){rvPrev.push(r.last);if(rvPrev.length>150)rvPrev.shift()}
 if(v.id!==r.last){r.show=false;rvSavedTop=0}
 r.last=v.id;r.kind=v.type;
 if(!stay){rvOnly='';rvSearch='';rvListPos=0}
 r.hist=[v.id,...r.hist.filter(t=>t!==v.id)].slice(0,180);
 rvSaved[r.kind]=r.last;rvTab=false;save();rvDraw()
}
function rvOpen(to,entry=false){
 rvInit();
 if(dialog.open)dialog.close();
 if(reviews.hidden){
  rvOrigin=document.activeElement;
  if(!entry)flush();
  toggleRail(false);reviews.hidden=false;
  document.body.classList.add('onRev');by('rail').inert=true;$('main').inert=true;
  if(!entry)try{history.pushState({rv:true},'','#review')}catch(_){}
 }
 let r=revState();rvSearch='';rvOnly='';rvListPos=0;
 if(/^chap-\d+$/.test(to)&&C[Number(to.slice(5))]){
  r.kind='r';r.scope='all';r.chapter=Number(to.slice(5));let pool=rvPool();rvPick(pool.find(v=>!r.seen.includes(v.id))||pool[0])
 }else if(to==='index'||['paperlist','examples','exercises','sections'].includes(to)){
  rvTab=true;if(to!=='index'){r.kind=({examples:'e',exercises:'q',sections:'s',paperlist:'r'})[to];r.chapter=0;r.scope='all'}
  rvDraw()
 }else if(rvData.id[to]){
  let v=rvData.id[to];if(!entry||!rvPool().includes(v)){r.scope='all';r.chapter=0}rvPick(v)
 }else{
  let v=rvData.id[r.last];
  if(!v||v.type!==r.kind||!rvPool().includes(v))v=rvPool()[0];
  if(!v){r.scope='all';r.chapter=0;v=rvData[r.kind][0]}
  rvPick(v,false)
 }
}
function rvHide(restore=true){
 if(reviews.hidden)return;
 reviews.hidden=true;document.body.classList.remove('onRev');by('rail').inert=false;$('main').inert=false;
 if(restore)setHistory(active?capture():null,false);
 if(active&&by('reviewJump'))by('reviewJump').setAttribute('title','返回随身复习');
 document.title=active?chName(active)+' · 随身复习版':'大语言模型的数学原理 · 随身复习版';
 if(rvOrigin?.isConnected)rvOrigin.focus({preventScroll:true});
}
function rvGoBook(n,p){
 let r=revState();save();rvHide();if(n)navigate({n,p,mode:'all'});
}
function rvLines(n,p){
 const lines=C[n].papers.filter(x=>x.page===p);
 if(!lines.length)return '';
 return '<div class="sourceMap"><strong>原文与本章</strong>'+lines.map(x=>'<div class="sRow"><span class="sName">'+clean(x.author)+'　<a target="_blank" rel="noopener noreferrer" href="'+clean(x.url)+'">'+(x.status==='partial'?'部分核对':'原文定位')+' ↗</a></span>'+x.loc+'<br>'+x.scope+' <button data-recap="'+x.id+'">复习这条 →</button></div>').join('')+'</div>'
}
function rvStartPage(){
 const from=new URLSearchParams(location.search).get('from')||'';
 if(/^(routes|index|mine|questions|quiz|recent|bookmarks|route-[1-7]|chapter-([1-9]|1\d|2[0-8]))$/.test(from)){document.querySelectorAll('[data-map]').forEach(a=>{a.href='index.html#'+from;a.textContent=from==='routes'?'路线':'返回'})}
 let raw=location.hash.slice(1),on=raw.startsWith('review-')||raw==='review'||(mobileEdition&&!raw);
 if(on){
  const original=raw.slice(7);
  home('contents',true);
  rvOpen(original,true)
 }else if(raw==='backup'){home('contents',true);backup()}else startFromHash()
}
function rvTabs(){
 let r=revState();
 return '<div class="rvtabs" role="group" aria-label="选择复习内容">'+Object.entries(rvKinds).map(([k,name])=>'<button data-rvkind="'+k+'" aria-pressed="'+(r.kind===k)+'">'+name+'<small>'+rvData[k].length+'</small></button>').join('')+'</div>'
}
function rvDetail(v){
 let r=revState(),sub=v.n+' 章　'+C[v.n].name;
 let body='',title=clean(v.ask),more='';
 if(v.type==='r'){
  let secondary=v.other&&v.other.split('#')[0]!==v.url.split('#')[0];
  let label=v.id==='r02-05'?'阅读节选':v.status==='partial'?(v.id==='r01-08'?'查看原刊首页':'查看原刊条目'):'打开原文';
  let href='<a rel="noopener noreferrer" target="_blank" href="'+clean(v.url)+'">';
  body='<div class="rvtext">'+v.answer+'</div><div class="rvlens"><b>'+(v.status==='partial'?'核对范围':'原文与推导')+'</b><p>'+v.scope+'</p></div>';
  body+='<div class="rvsource"><div class="rvauthor">'+clean(v.author)+(v.v&&!v.loc.startsWith(v.v)&&!v.author.includes(v.v)?' · '+clean(v.v):'')+(v.status==='partial'?' <span class="partCheck">部分核对</span>':'')+'</div><a class="rvtitle" rel="noopener noreferrer" target="_blank" href="'+clean(v.url)+'">'+clean(v.title)+'</a><div class="rvloc">'+v.loc+'</div><div class="rvbuttons">'+href+label+' ↗</a>'+(v.support?'<a target="_blank" rel="noopener noreferrer" href="'+clean(v.support[1])+'">'+clean(v.support[0])+' ↗</a>':'')+(secondary?'<a target="_blank" rel="noopener noreferrer" href="'+clean(v.other)+'">'+(v.id==='r11-01'?'完整证明':v.other.includes('arxiv.org/abs/')?'版本记录':'来源页')+' ↗</a>':'')+'</div></div>';
 }else if(v.type==='e'){sub=clean(v.title);body=worked(v)
 }else if(v.type==='s'){
  sub=clean(v.title)+'　'+clean(v.tag);
  const companion=C[v.n].cases.find(x=>x.steps[0][0]===v.page);
  body='<button class="egnext" data-recap="'+companion.id+'"><small>本节例解</small>'+clean(companion.title)+' →</button><div class="text rvtext">'+C[v.n].ps[v.page-1][4].replace(/^<h2>[^]*?<\/h2>/,'')+'</div>'
 }else{
  sub='第 '+v.n+' 章　'+clean(v.title);
  body='<div class="text rvtext">'+v.question+'</div><button data-rc="solution" aria-expanded="'+r.show+'" class="rvshow '+(r.show?'rvshown':'')+'">'+(r.show?'收起详解':'查看推导与答案')+'</button><div id="rvSol" class="text rvtext" '+(r.show?'':'hidden')+'>'+v.solution+'</div>';
  if(r.show)more='<button class="rvmore" data-rbook="'+v.n+'-'+v.sol+'"><span>整页详解 · 第 '+v.sol+' 页</span>'+rvIcon('next',17)+'</button>'
 }
 return '<div class="rvbox"><div class="rvmeta"><span class="rvn">'+pad(v.n)+'</span><span class="rvlabel">'+(v.type==='r'?clean(C[v.n].name):sub)+'</span>'+(r.seen.includes(v.id)?'<button data-rc="unread" class="rvtick" aria-label="取消已读">'+rvIcon('check',15)+' 已读</button>':'')+'</div><h1 class="rvt">'+title+'</h1>'+body+'<button class="rvmore" data-rbook="'+v.n+'-'+v.page+'"'+(v.extra?' data-extra="'+v.extra+'"':'')+'>'+rvIcon('book',18)+'<span>'+(v.type==='q'?'查看原题与上下文':v.type==='s'?'接着读这一节':v.extra?'阅读完整专题':'回到教材推导')+' · 第 '+v.page+' 页</span>'+rvIcon('next',16)+'</button>'+more+'</div>'
}
function rvFilter(){
 let r=revState();
 return '<div class="rvfilter"><input type="search" autocomplete="off" aria-label="检索复习条目" id="rvFind" placeholder="'+(r.kind==='r'?'搜索论文、作者、定理或关键词':'搜索标题、章节或关键词')+'" value="'+clean(rvSearch)+'"><div class="rvflex"><select id="rvChapter" aria-label="选择章节"><option value="0">全书 · 28 章</option>'+book.map(c=>'<option value="'+c.n+'" '+(r.chapter===c.n?'selected':'')+'>'+pad(c.n)+'　'+clean(c.name)+'</option>').join('')+'</select><select id="rvMode" aria-label="选择复习进度">'+Object.entries(rvModes).filter(([k])=>k!=='limited'||r.kind==='r').map(([k,t])=>'<option value="'+k+'" '+(r.scope===k?'selected':'')+'>'+t+'</option>').join('')+'</select></div></div><div id="rvCount" aria-live="polite"></div><div id="rvList"></div>'
}
function rvResults(){
 let r=revState(),terms=rvSearch.toLowerCase().trim().split(/\s+/),pool=rvPool().filter(v=>terms.every(s=>v.search.includes(s)));
 by('rvCount').textContent=pool.length+' 条'+(r.kind==='r'?'　·　按教材章节收录，跨章引用分列':'');
 by('rvList').innerHTML=pool.map(v=>'<button class="rvrow" data-rid="'+v.id+'"><span><small>第 '+v.n+' 章　'+clean(v.author||v.title)+(r.later.includes(v.id)?'　待复习':'')+(r.seen.includes(v.id)?'　✓ 已读':'')+(v.status==='partial'?'<span class="partCheck">　部分核对</span>':'')+'</small><b>'+clean(v.ask)+'</b>'+(v.type==='e'?'<em>'+clean(v.steps.map(s=>s[1]).join(' · '))+'</em>':v.type==='r'?'<em>'+clean(v.title)+'</em><em>'+v.loc+'</em>':'')+'</span>'+rvIcon('next',16)+'</button>').join('')||'<div class="rvindex">没有符合条件的条目。<button data-rc="clear">查看全部</button></div>';
}
function rvDraw(top=0){
 let r=revState(),v=rvCurrent(),pool=rvPool(),index=pool.indexOf(v),seen=rvData[r.kind].filter(t=>r.seen.includes(t.id)).length;
 let isHold=r.later.includes(v.id);
 reviews.style.setProperty('--rSize',r.size+'px');
 document.title=(rvTab?'复习目录':v.ask)+' · 随身复习';
 rvH.innerHTML='<div class="rvbar"><a class="rvlogo" href="index.html" data-map>'+rvIcon('prev',18)+'学习路线</a><span class="rvspace"></span><button class="rvnav" data-rc="size" aria-label="调整字号">Aa</button><button class="rvnav" data-rc="index">'+(rvTab?'回到卡片':rvIcon('list',17)+'目录')+'</button><button class="rvnav rvbook" data-rc="book">'+rvIcon('book',18)+'教材</button></div><div class="rvprog"><i style="width:'+100*seen/rvData[r.kind].length+'%"></i></div>'+(readOnly||!by('warn').hidden?'<div class="rvbad">本地存储不可用，离开前请从教材的阅读记录中导出备份。</div>':'');
 let main='<div class="rvcanvas">'+rvTabs();
 if(rvTab)main+=rvFilter();
 else{
  let filter=(r.chapter?'第 '+r.chapter+' 章':r.scope==='all'?'全书':'')+(r.scope!=='all'?' '+rvModes[r.scope]:'');
  main+='<div class="rvtools"><button data-rc="index">'+rvIcon('list',17)+filter+' <span class="rvcounter">'+(index<0?'':(index+1)+' / '+pool.length)+'</span></button><button data-rc="random">'+rvIcon('shuffle',17)+'换一条</button></div>'+rvDetail(v)+'<div class="rvhint">已读 '+seen+' / '+rvData[r.kind].length+' '+(r.kind==='q'?'题':r.kind==='s'?'节':r.kind==='e'?'例':'条')+'　·　待复习 '+r.later.filter(id=>id[0]===r.kind).length+'　·　进度保存在本浏览器</div>'
 }
 rvScroll.innerHTML=main+'</div>';
 rvDock.hidden=rvTab;
 if(rvTab){
  rvResults();by('rvFind').oninput=e=>{rvSearch=e.target.value;rvResults();rvScroll.scrollTop=0};
  by('rvChapter').onchange=e=>{r.chapter=+e.target.value;save();rvResults();rvScroll.scrollTop=0};
  by('rvMode').onchange=e=>{r.scope=e.target.value;save();rvResults();rvScroll.scrollTop=0};
 }else{
  for(let el of rvScroll.querySelectorAll('.widget')){el.innerHTML='<button data-rbook="'+v.n+'-'+v.page+'">进入教材做互动验算 →</button>';el.removeAttribute('id')}
  for(let el of rvScroll.querySelectorAll('.text .display')){el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label','展开公式')}
  rvDock.innerHTML='<div class="rvfoot"><button class="rvprev" data-rc="prev" aria-label="上一条">'+rvIcon('prev')+'</button><button data-rc="hold" class="rvhold" aria-pressed="'+isHold+'">'+rvIcon(isHold?'marked':'mark',18)+(isHold?'已收藏':'待复习')+'</button><button data-rc="done" class="rvgo">'+(r.kind==='q'&&!r.show&&!r.seen.includes(v.id)?'查看答案':r.scope==='hold'?'掌握了':r.seen.includes(v.id)?'下一条':'读完，下一条')+rvIcon('next',17)+'</button></div>'
 }
 rvScroll.scrollTop=top;
 for(const a of rvH.querySelectorAll('[data-map]')){a.href=by('backToMap').href;if(by('backToMap').textContent==='返回')a.innerHTML=rvIcon('prev',18)+'返回导览'}rvURL()
}
function rvMove(action){
 const v=rvCurrent(),r=revState(),pool=rvPool(),i=pool.indexOf(v);
 if(action==='index'){
  if(!rvTab){rvSavedTop=rvScroll.scrollTop;rvTab=true;rvDraw(rvListPos)}
  else{
   rvListPos=rvScroll.scrollTop;
   if(pool.includes(v)){rvTab=false;rvDraw(rvSavedTop)}
   else if(pool.length)rvPick(pool[0]);
   else{r.kind=v.type;r.scope='all';r.chapter=0;rvPick(v)}
  }return
 }
 if(action==='book'){rvHide();return}
 if(action==='clear'){r.chapter=0;r.scope='all';rvSearch='';save();rvDraw();return}
 if(action==='size'){
  const steps=[17,18,20,22];r.size=steps[(steps.indexOf(r.size)+1)%steps.length];save();reviews.style.setProperty('--rSize',r.size+'px');say('复习字号 '+r.size+' px');return
 }
 if(action==='solution'||(action==='done'&&v.type==='q'&&!r.show&&!r.seen.includes(v.id))){
  const top=rvScroll.scrollTop;r.show=!r.show;save();rvDraw(top);
  if(r.show){const el=by('rvSol'),end=rvScroll.getBoundingClientRect().bottom;if(el.getBoundingClientRect().top>end-150)el.previousElementSibling.scrollIntoView({block:'start'})}
  return
 }
 if(action==='prev'){
  let prev;
  while(rvPrev.length&&!prev){let t=rvData.id[rvPrev.pop()];if(t&&t!==v)prev=t}
  if(prev){if(!pool.includes(prev)){r.chapter=0;r.scope='all'}rvPick(prev,false);return}
  rvPick(pool[(i+pool.length-1)%pool.length],false);return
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
  if(!r.seen.includes(v.id))r.seen.push(v.id);
  if(r.scope==='hold')r.later=r.later.filter(x=>x!==v.id);
 }else return;
 save();
 let now=rvPool();
 if(!now.length){rvTab=true;rvSearch='';rvDraw();return}
 let candidates=pool.slice(i+1).concat(pool.slice(0,i+1)).filter(t=>now.includes(t));
 let next=(r.scope==='all'?candidates.find(t=>!r.seen.includes(t.id)):null)||candidates[0]||now[0];
 rvPick(next);if(next===v)say('已读完当前范围，可在目录切换章节')
}
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-recap]');
 if(el){e.preventDefault();e.stopImmediatePropagation();rvOpen(el.dataset.recap);return}
 if(!reviews.contains(e.target))return;
 e.stopPropagation();
 let eq=e.target.closest('.display');if(eq&&!getSelection().toString()){showFormula(eq);return}
 let a=e.target.closest('button,a');if(!a)return;
 let d=a.dataset;
 if(d.rc){rvMove(d.rc);return}
 if(d.rvkind){
  let r=revState();r.kind=d.rvkind;rvSearch='';rvListPos=0;
  if(r.scope==='limited'&&r.kind!=='r')r.scope='all';
  if(rvTab){save();rvDraw();return}
  let pool=rvPool();
  if(!pool.length){rvTab=true;rvDraw();return}
  rvPick(pool.find(t=>t.id===rvSaved[r.kind])||pool.find(t=>!r.seen.includes(t.id))||pool[0]);return
 }
 if(d.rid){rvListPos=rvScroll.scrollTop;rvPick(rvData.id[d.rid],true,true);return}
 if(d.rbook&&d.extra){rvHide();gotoPiece(+d.rbook.split('-')[0],d.extra);return}
 if(d.rbook){rvGoBook(...d.rbook.split('-').map(Number));return}
 let m=a.getAttribute('href')?.match(/^#(?:c(\d+))?p(\d+)$/);
 if(m){e.preventDefault();rvGoBook(+m[1]||rvCurrent().n,+m[2])}
},true);
document.addEventListener('keydown',e=>{
 if(reviews.hidden||dialog.open)return;
 if(e.key==='Escape'){if(rvTab)rvMove('index');else rvHide();e.preventDefault()}
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('#review .display[role]')){e.preventDefault();showFormula(e.target)}
 if(e.key==='/'&&!e.target.closest('input')){e.preventDefault();if(!rvTab)rvMove('index');by('rvFind').focus()}
 e.stopImmediatePropagation()
},true);

if(book.length!==28||book.some((c,i)=>c.n!==i+1))throw Error('章节数据不完整');
rvStartPage();
by('opening').remove();
