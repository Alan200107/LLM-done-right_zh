'use strict';
const $=id=>document.getElementById(id), num=n=>String(n).padStart(2,'0'), C=[null,...catalog];
const root=location.pathname.endsWith('/learn/index.zh.html')?'../':'';
const escapeHTML=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const paths=[
 ['模型如何给一句话分配概率？','从“红茶”到“红茶馆”，把前缀、停笔、损失和词向量放在同一条预测链上。','能区分下一词猜对和整句概率高，能解释同一段文字为什么要算多条分词路径。'],
 ['Transformer 怎样读出上下文？','沿一次前向计算，检查注意力读了什么、位置如何进入计算、哪些内容能穿过深层网络。','能手算一个头的输出，再指出两个看起来相同的热图为什么可能承担不同功能。'],
 ['训练时，怎样知道钱花对了？','从一次梯度更新出发，追踪模型宽度、重复语料与计算预算分别带来什么。','能解释裁剪带来的偏差，辨认有效样本，算出一个简化规模律下的预算分配。'],
 ['提示里的例子怎样改变模型？','让贝叶斯预测、梯度下降与注意力在同一道回归题上作答，再设计区分它们的实验。','能提出一个让两种机制给出不同答案的输入，并说明单一行为证据的局限。'],
 ['示范和反馈怎样变成训练信号？','从只训练回答部分开始，比较低秩更新、成对胜率、策略梯度和直接偏好优化。','能从两条回答算出赔率，说明一种偏好数据不能确定的策略变化。'],
 ['怎样生成答案，怎样验证它？','先检查解码如何改分布，再处理多步推理、检索证据和评估时的选择偏差。','能分开衡量生成正确候选、选对答案和判断它正确的能力。'],
 ['怎样把模型装进有限的显存？','从两张卡上的梯度合并，到一次解码的缓存读写，再到量化后的输出误差。','能算出一轮训练和一次请求的内存代价，定位带宽瓶颈并检验近似误差。']
];
const key='llm-done-right.zh.2', reading=$('content'), drawer=$('side'), rows=[], byID=new Map();
let state={},review={},view='routes',filter=0,term='';
const readTo=(dest,title,cls='',jump='')=>'<a class="'+cls+'" href="'+root+'read.html?from='+encodeURIComponent(view)+(jump?'&amp;jump='+jump:'')+'#'+dest+'">'+title+'</a>';
const arrow='<span class="arrow" aria-hidden="true">→</span>';
const link=(r,label,cls)=>readTo(r.dest,label||escapeHTML(r.text),cls,r.jump);
for(const c of catalog){
 const add=(type,text,dest,words='',id='')=>{const r={n:c.n,type,text,dest,id,lookup:[type,c.name,text,words].join(' ').toLowerCase()};rows.push(r);if(id)byID.set(id,r);return r};
 add('章节',c.name,'c'+c.n+'p1',c.question);
 c.eg.forEach(([id,t,name,keywords,p])=>{const r=add('例解',t,'review-'+id,[name,...keywords].join(' '),id);r.tags=keywords;r.name=name});
 c.labs.forEach(([no,name,l],i)=>add('小节',name,'c'+c.n+'p'+c.starts[i],no+' '+l,'s'+c.n+'-'+i));
 c.pages.forEach((t,i)=>add('教材',t,'c'+c.n+'p'+(i+1)));
 c.tests.forEach((t,i)=>add('自测',t,'review-q'+c.n+'-'+i,'','q'+c.n+'-'+i));
 c.ref.forEach(([id,t,name,author])=>add('论文',t,'review-'+id,name+' '+author,id));
}
function loadState(){
 try{state=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{state={}}
 review=state.review||{};
}
const done=n=>!!state.finish?.[n], seen=r=>review.seen?.includes(r.id);
const chapters=i=>catalog.filter(c=>c.n>=groups[i][0]&&c.n<=groups[i][1]);
const chGroup=n=>groups.findIndex(([a,b])=>a<=n&&b>=n);
const progress=(x,y)=>'<div class="track" role="progressbar" aria-label="已读章节" aria-valuenow="'+x+'" aria-valuemax="'+y+'"><i style="width:'+100*x/y+'%"></i></div>';
function side(){
 const n=+view.split('-')[1], idx=view.startsWith('chapter-')?chGroup(n):view.startsWith('route-')?n-1:chGroup(+state.last||1);
 $('chapterlist').innerHTML='<a class="all" href="#routes">学习路线</a><a class="all smallScreen" href="#questions">概念例解</a><a class="all smallScreen" href="#quiz">自测题</a>'+groups.map(([a,b,name],i)=>
 '<details '+(idx===i?'open':'')+'><summary><small>'+num(i+1)+'</small>'+name+'</summary>'+chapters(i).map(c=>'<a class="chlink" href="#chapter-'+c.n+'"><small>'+num(c.n)+'</small><span>'+escapeHTML(c.name)+'</span>'+(done(c.n)?'✓':'')+'</a>').join('')+'</details>').join('')+
 '<a class="all" href="#index">全部章节</a>'+readTo('star','首轮重点','all')+readTo('topics','研究专题','all')+readTo('review-paperlist','论文索引','all');
 const count=catalog.filter(c=>done(c.n)).length;
 $('progress').innerHTML='<span>已读章节 <b>'+count+' / 28</b></span>'+progress(count,28)+readTo('backup','阅读记录与备份 ↗');
 for(const a of document.querySelectorAll('.top a,.sidetabs a,#chapterlist a'))a.classList.toggle('active',a.getAttribute('href')==='#'+view);
}
function pageRef(p,i,kind){
 const c=C[p?.n];if(!Number.isInteger(p?.n)||!c||!Number.isInteger(p.p)||!c.pages[p.p-1])return;
 const extra=['topic','bridge','lab'].includes(p.slug)?p.slug:'';
 return {n:p.n,type:'教材',jump:kind?kind+i:'',dest:extra?extra+p.n:'c'+p.n+'p'+p.p,text:extra==='topic'?c.topic[1]:c.pages[p.p-1]};
}
function resume(){
 const a=byID.get(review.last),b=pageRef(state.at?.[state.last]),r=state.lastView==='review'?a||b:b||a;
 return r?link(r,'<small>继续上次阅读　·　第 '+r.n+' 章</small><b>'+escapeHTML(r.text)+'</b>'+arrow,'continue'):'';
}
const heading=(a,t,intro)=>'<div class="kicker">'+a+'</div><h1>'+t+'</h1>'+(intro?'<p class="lead">'+intro+'</p>':'');
const head=(t,lnk='',word='查看全部')=>'<div class="heading"><h2>'+t+'</h2>'+(lnk?'<a href="#'+lnk+'">'+word+' →</a>':'')+'</div>';
function list(rr){
 if(!rr.length)return '<p class="empty">这里还没有记录。</p>';
 return '<div class="lines">'+rr.map(r=>link(r,'<small>'+r.type+' · '+num(r.n)+'</small><div><b>'+escapeHTML(r.text)+'</b>'+(r.tags?'<em>'+escapeHTML(r.tags.join(' · '))+'</em>':'')+'</div><span class="arrow">'+(seen(r)?'✓':'→')+'</span>','line')).join('')+'</div>'
}
const station=c=>'<a class="station" href="#chapter-'+c.n+'"><small>'+num(c.n)+'</small>'+escapeHTML(c.name)+(done(c.n)?'　✓':'')+'</a>';
function tile(i){
 const cs=chapters(i),[t,d]=paths[i],j=cs.filter(x=>done(x.n)).length;
 return '<section class="route"><a href="#route-'+(i+1)+'"><div class="chaptercap"><small>路线 '+num(i+1)+'</small><span>'+j+' / '+cs.length+' 章</span></div><h3>'+t+arrow+'</h3><p>'+d+'</p></a><div class="stations">'+cs.map(station).join('')+'</div></section>'
}
function experiment(){
 return '<section class="experiment"><div><span class="kicker">动手算一遍　/　对数损失</span><h2>十次补全，八次是“水”</h2><p>每次都预测“水”或“茶”。调一调报给“水”的概率，看看准确率相同时，哪一次损失更小。</p>'+readTo('review-e2-1','查看完整计算与反例 →','accent')+'</div><div class="lab"><label for="guess">报给“水”的概率 <strong id="pred"></strong></label><input id="guess" type="range" min="51" max="99" value="90"><div class="metrics"><span>准确率 <b>80%</b></span><span>平均损失 <b id="loss"></b> nat</span></div><output id="feedback" for="guess"></output></div></section>'
}
function home(){
 return heading('大语言模型的数学原理　 /　 中文教材','学习路线','从下一词的概率出发，一直推到模型的训练、评估与部署。')+resume()+
 '<div class="choices"><a href="#route-1"><b>从第一章读起'+arrow+'</b><span>7 条路线，28 章教材</span></a><a href="#questions"><b>从问题切入'+arrow+'</b><span>198 组例解与反例</span></a><a href="#index"><b>按章节查找'+arrow+'</b><span>168 小节，336 道自测</span></a></div>'+
 head('按顺序学习','index','完整目录')+'<div class="routes">'+paths.slice(0,2).map((_,i)=>tile(i)).join('')+'</div>'+experiment()+'<div class="routes">'+paths.slice(2).map((_,i)=>tile(i+2)).join('')+'</div>'+
 head('带着问题读','questions')+list(['e1-1','e5-6','e9-6','e15-6','e18-5','e22-5','e28-5'].map(k=>byID.get(k)))+
 head('全部章节','index','展开目录')+groups.map(([a,b,t],i)=>'<details class="compact"><summary>'+num(i+1)+'　'+t+'</summary>'+chapters(i).map(station).join('')+'</details>').join('')+
 head('阅读与备份')+'<p>书签、历史、已读和待复习保存在当前浏览器。换设备前可在'+readTo('backup','阅读记录与备份')+'导出 JSON，再到另一台设备导入。</p>';
}
function route(i){
 const cs=chapters(i),[t,d,goal]=paths[i],first=cs.find(c=>!done(c.n))||cs[0];
 return heading('<a href="#routes">学习路线</a>　/　'+num(i+1)+'　'+groups[i][2],t,d)+
 '<div class="goal"><b>读完试一试</b>　'+goal+'</div>'+readTo('c'+first.n+'p'+(state.at?.[first.n]?.p||1),'从第 '+first.n+' 章开始阅读　→','primary')+
 head('学习顺序')+cs.map(c=>chapterLine(c,true)).join('')+(i<6?head('下一条路线','route-'+(i+2),paths[i+1][0]):head('全书自测','quiz','挑一道题'));
}
function chapterLine(c,long=false){
 return '<div class="chapterEntry"><div><a href="#chapter-'+c.n+'"><small>'+num(c.n)+'</small><b>'+escapeHTML(c.name)+'</b>'+(done(c.n)?'　✓':'')+arrow+'</a>'+(long?'<p>'+escapeHTML(c.question)+'</p>':'')+'</div><div class="actions">'+readTo('c'+c.n+'p1','读正文')+readTo('review-e'+c.n+'-1','看例子')+readTo('review-q'+c.n+'-0','自测')+'</div></div>'
}
function chapter(n){
 const c=C[n],i=chGroup(n),saved=state.at?.[n]?.p;
 return heading('<a href="#route-'+(i+1)+'">'+groups[i][2]+'</a>　/　第 '+num(n)+' 章',escapeHTML(c.name),escapeHTML(c.question))+
 '<div class="actions big">'+readTo('c'+n+'p'+(saved||1),saved?'续读第 '+saved+' 页　→':'开始精读　→','primary')+readTo('lab'+n,'动手验算')+readTo('c'+n+'p'+c.paper,'论文导读')+readTo('c'+n+'p'+c.q,'课后习题')+'</div>'+
 '<div class="goal">'+escapeHTML(c.focus)+'</div>'+head('本章小节')+c.labs.map(([id,name,tag],j)=>'<section class="lesson"><div>'+readTo('c'+n+'p'+c.starts[j],'<small>'+id+'</small>　'+escapeHTML(name))+'<em>'+tag+'</em></div>'+readTo('review-e'+n+'-'+(j+1),'例解　'+escapeHTML(c.eg[j][1])+' →')+'</section>').join('')+
 head('专题与实验')+list(c.eg.slice(6).map(x=>byID.get(x[0])))+readTo('topic'+n,'读专题证明　·　'+escapeHTML(c.topic[1])+' →','accent')+
 head('本章自测')+list(c.tests.map((_,i)=>byID.get('q'+n+'-'+i)))+
 '<div class="heading">'+(n>1?'<a href="#chapter-'+(n-1)+'">← 上一章</a>':'')+'<a href="#route-'+(i+1)+'">回到路线</a>'+(n<28?'<a href="#chapter-'+(n+1)+'">下一章 →</a>':'')+'</div>';
}
function personal(){
 const fav=(state.fav||[]).map((p,i)=>pageRef(p,i,'fav')).filter(Boolean), recent=(state.log||[]).map((p,i)=>pageRef(p,i,'log')).filter(Boolean), use=xs=>(xs||[]).map(x=>byID.get(x)).filter(Boolean);
 const held=use(review.later),history=use(review.hist);
 const saved=head('待复习 · '+held.length)+list(held)+head('教材书签 · '+fav.length)+list(fav);
 const last=head('最近复习')+list(history)+head('最近阅读')+list(recent);
 if(view==='recent')return heading('我的阅读','最近读过','')+last;
 if(view==='bookmarks')return heading('我的阅读','收藏','在复习卡下方点“待复习”，或在教材顶栏点“书签”。')+saved;
 return heading('本机记录','我的阅读','读完一章后，在教材顶栏点“标为已读”。复习卡单独记录进度。')+resume()+
 '<div class="goal">已读 '+catalog.filter(c=>done(c.n)).length+' 章　·　复习 '+use(review.seen).length+' 条　·　待复习 '+held.length+' 条</div><div class="actions big"><a href="#recent">最近读过</a><a href="#bookmarks">全部收藏</a>'+readTo('backup','导入与导出')+readTo('complete','已读章节')+'</div>'+saved;
}
function selection(){
 const test=view==='quiz',name=test?'自测':'例解';
 return heading('全书　/　'+(test?'336 道习题':'198 组例解'),test?'自测题':'从一个问题开始',test?'先尝试推导，再打开详解。答案页可以跳回对应章节。':'每组从一个具体情境开始，算清关键步骤，再比较其他方法，最后改变条件检验结论。')+
 '<div class="filters"><select aria-label="按章节筛选" id="chapterfilter"><option value="0">全部 28 章</option>'+catalog.map(c=>'<option value="'+c.n+'">'+num(c.n)+' '+c.name+'</option>').join('')+'</select><input id="filter" type="search" aria-label="搜索当前列表" placeholder="'+(test?'搜索自测题':'搜索概念或问题')+'"></div><div id="matches" aria-live="polite"></div><div id="selection"></div>';
}
function updateSelection(){
 const rr=rows.filter(r=>r.type===(view==='quiz'?'自测':'例解')&&(!filter||r.n===filter)&&match(r,term));
 $('matches').textContent=rr.length+' 条　·　已读 '+rr.filter(seen).length+' 条';
 $('selection').innerHTML=rr.length?list(rr):'<p class="empty">没有找到对应条目。试试换个词或选择全部章节。</p>'
}
function match(r,q){return q.toLowerCase().trim().split(/\s+/).every(w=>r.lookup.includes(w))}
function search(){
 const q=$('query').value.trim(),hits=q?rows.filter(r=>match(r,q)):['e2-1','e5-1','e9-3','e18-3','e21-3','e27-1'].map(id=>byID.get(id));
 $('hits').textContent=q?'找到 '+hits.length+' 条'+(hits.length>80?'，显示前 80 条，输入多个词可缩小范围':''):'可以从这几个例子开始';
 $('results').innerHTML=hits.length?list(hits.slice(0,80)):'<p class="empty">没有匹配项。试试换一个关键词。</p>';
}
function menu(open){
 drawer.classList.toggle('open',open);$('shade').hidden=!open;document.querySelector('.menu').setAttribute('aria-expanded',String(open));document.body.classList.toggle('menu-open',open)
}
function draw(top=true){
 loadState();menu(false);
 view=location.hash.slice(1)||'routes';
 if(!/^(routes|index|mine|questions|quiz|recent|bookmarks|route-[1-7]|chapter-([1-9]|1\d|2[0-8]))$/.test(view))view='routes';
 side();
 const i=Number(view.split('-')[1]);
 reading.innerHTML=(view==='routes'?home():view==='index'?heading('7 篇　/　28 章','全部章节','选章名查看小节导览，或直接读正文、看例解、做自测。')+groups.map(([a,b,t],i)=>head(num(i+1)+'　'+t,'route-'+(i+1),'阅读路线')+chapters(i).map(c=>chapterLine(c)).join('')).join(''):['quiz','questions'].includes(view)?selection():view.startsWith('chapter-')?chapter(i):view.startsWith('route-')?route(i-1):personal())+
 '<footer><a href="#routes">大语言模型的数学原理</a><a href="https://github.com/Alan200107/LLM-done-right_zh">GitHub ↗</a></footer>';
 document.title=reading.querySelector('h1').textContent+' · 大语言模型的数学原理';
 if($('filter')){
  try{[filter,term]=JSON.parse(sessionStorage.getItem(key+'.'+view)||'[0,""]')}catch{filter=0;term=''}
  $('filter').value=term;$('chapterfilter').value=filter;
  const change=()=>{filter=+$('chapterfilter').value;term=$('filter').value;try{sessionStorage.setItem(key+'.'+view,JSON.stringify([filter,term]))}catch{}updateSelection()};
  $('filter').oninput=$('chapterfilter').onchange=change;updateSelection()
 }
 if($('guess')){
  const refresh=()=>{const p=+$('guess').value/100,L=-.8*Math.log(p)-.2*Math.log(1-p);$('pred').textContent=Math.round(p*100)+'%';$('loss').textContent=L.toFixed(3);$('feedback').textContent=p===.8?'恰好等于观察频率，样本损失最低。':'比报 80% 每次多付 '+(L+.8*Math.log(.8)+.2*Math.log(.2)).toFixed(4)+' nat。'};
  $('guess').oninput=refresh;refresh();
 }
 if(top){window.scrollTo(0,0);reading.focus({preventScroll:true})}
}
$('find').onclick=()=>{menu(false);$('lookup').showModal();$('query').focus();search()};
$('query').oninput=search;$('close').onclick=()=>$('lookup').close();
$('lookup').onclick=e=>{if(e.target===$('lookup'))$('lookup').close()};
$('shade').onclick=()=>menu(false);document.querySelector('.menu').onclick=()=>menu(!drawer.classList.contains('open'));
drawer.onclick=e=>{if(e.target.closest('a'))menu(false)};
addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!e.target.matches('input,select'))){e.preventDefault();$('find').click()}
});
addEventListener('hashchange',()=>draw());addEventListener('pageshow',e=>{if(e.persisted)draw(false)});
addEventListener('storage',e=>{if(e.key===key&&!document.hidden)draw(false)});
draw(false);
