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
const readTo=(dest,title,cls='',jump='',from=view)=>'<a class="'+cls+'" href="'+root+'read.html?from='+encodeURIComponent(from)+(root?'&amp;entry=learn':'')+(jump?'&amp;jump='+jump:'')+'#'+dest+'">'+title+'</a>';
const arrow='<span class="arrow" aria-hidden="true">→</span>';
const link=(r,label,cls)=>readTo(r.dest,label||escapeHTML(r.text),cls,r.jump);
for(const c of catalog){
 const add=(type,text,dest,words='',id='')=>{const r={n:c.n,type,text,dest,id,lookup:[type,c.name,text,words].join(' ').toLowerCase()};rows.push(r);if(id)byID.set(id,r);return r};
 add('章节',c.name,'c'+c.n+'p1',c.question);
 c.eg.forEach(([id,t,name,keywords,p])=>{const r=add('例解',t,'review-'+id,[name,...keywords].join(' '),id);r.tags=keywords;r.name=name});
 c.labs.forEach(([no,name,l],i)=>add('小节',name,'review-s'+c.n+'-'+i,no+' '+l,'s'+c.n+'-'+i));
 c.pages.forEach((t,i)=>add('教材',t,'c'+c.n+'p'+(i+1)));
 c.tests.forEach((t,i)=>add('自测',t,'review-q'+c.n+'-'+i,'','q'+c.n+'-'+i));
 c.ref.forEach(([id,t,name,author])=>add('论文',t,'review-'+id,name+' '+author,id));
}
function loadState(){
 try{state=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{state={}}
 if(typeof state!=='object')state={};
 for(const k of ['fav','log'])if(!Array.isArray(state[k]))state[k]=[];
 state.fav=Study.bookmarks(state.fav.filter(p=>Number.isInteger(p?.n)&&C[p.n]&&Number.isInteger(p.p)&&C[p.n].pages[p.p-1]));
 review=state.review&&typeof state.review==='object'?state.review:{};
 for(const k of ['seen','hist','later'])review[k]=Array.isArray(review[k])?[...new Set(review[k].filter(id=>byID.has(id)))]:[];
 review.plans=Object.fromEntries(Object.entries(review.plans||{}).filter(([id,t])=>
   byID.has(id)&&/^[eq]/.test(id)&&Number.isSafeInteger(t?.at)&&t.at>0&&t.at<=8640000000000000));
}
const done=n=>!!state.finish?.[n], seen=r=>review.seen?.includes(r.id);
const chapters=i=>catalog.filter(c=>c.n>=groups[i][0]&&c.n<=groups[i][1]);
const chGroup=n=>groups.findIndex(([a,b])=>a<=n&&b>=n);
const progress=(x,y)=>'<div class="track" role="progressbar" aria-label="已读章节" aria-valuenow="'+x+'" aria-valuemax="'+y+'"><i style="width:'+100*x/y+'%"></i></div>';
function side(){
 const n=+view.split('-')[1], idx=Study.isWork(view)||view.startsWith('chapter-')?chGroup(n):view.startsWith('route-')?n-1:chGroup(+state.last||1);
 const section=view.match(/^unit-(\d+)-read-([1-6])$/);
 const unit=view.match(/^unit-\d+-(proof|papers|quiz|project|diagnose|exit)$/);
 const unitMap={proof:'proof',papers:'papers',quiz:'quiz',project:'mini',diagnose:'work',exit:'exit'};
 const branch=view==='chapter-0'?'#foundation':Study.basicRoute(view)?'#basic-'+view.slice(10):
  section?'#sec-'+n+'-'+section[2]:unit?'#'+unitMap[unit[1]]+'-'+n:Study.isWork(view)?'#'+view:
  /^(unit|chapter)-/.test(view)?'#ch-'+n:view.startsWith('route-')?'#part-'+n:'';
 $('mindmapLink')?.setAttribute('href',root+'mindmap.html'+branch);
 $('chapterlist').innerHTML=Course.sideLinks()+'<a class="all" href="#routes">数学教材</a><a class="all" href="#questions">概念例解</a><a class="all" href="#quiz">自测题</a>'+groups.map(([a,b,name],i)=>
 '<details '+(idx===i?'open':'')+'><summary><small>'+num(i+1)+'</small>'+name+'</summary>'+chapters(i).map(c=>'<a class="chlink" href="#chapter-'+c.n+'"><small>'+num(c.n)+'</small><span>'+escapeHTML(c.name)+'</span>'+(done(c.n)?'✓':'')+'</a>').join('')+'</details>').join('')+
 '<a class="all" href="#index">全部章节</a><a class="all" href="#symbols">符号与记号</a>'+readTo('star','首轮重点','all')+readTo('topics','研究专题','all')+readTo('review-paperlist','论文索引','all');
 const count=catalog.filter(c=>done(c.n)).length;
 $('progress').innerHTML='<span>全书已读 <b>'+count+' / '+catalog.length+'</b></span>'+progress(count,catalog.length)+readTo('backup','阅读记录与备份 ↗');
 for(const a of document.querySelectorAll('.top a,.sidetabs a,#chapterlist a'))a.classList.toggle('active',a.getAttribute('href')==='#'+(Study.basicRoute(view)?'chapter-0':Study.planRoute(view)?'plan':view));
}
function pageRef(p,i,kind){
 const c=C[p?.n];if(!Number.isInteger(p?.n)||!c||!Number.isInteger(p.p)||!c.pages[p.p-1])return;
 const {title}=Study.spot(c,p);
 const quote=kind==='fav'&&typeof p.quote==='string'?p.quote.slice(0,90):'';
 return {n:p.n,type:'教材',jump:kind?kind+i:'at'+p.n,dest:Study.savedDest(c,p),
   text:title+(quote?'　·　'+quote:''),page:p.p};
}
function resumeChapter(n,label){
 const saved=pageRef(state.at?.[n]);
 return saved?.n===n?link(saved,label,'primary'):readTo('c'+n+'p1',label,'primary');
}
function resume(){
 const a=byID.get(review.last),b=pageRef(state.at?.[state.last]),r=state.lastView==='review'?a||b:b||a;
 return r?link(r,'<small>继续上次阅读　·　第 '+r.n+' 章</small><b>'+escapeHTML(r.text)+'</b>'+arrow,'continue'):'';
}
const heading=(a,t,intro)=>'<div class="kicker">'+a+'</div><h1>'+t+'</h1>'+(intro?'<p class="lead">'+intro+'</p>':'');
const head=(t,lnk='',word='查看全部')=>'<div class="heading"><h2>'+t+'</h2>'+(lnk?'<a href="#'+lnk+'">'+word+' →</a>':'')+'</div>';
function list(rr){
 if(!rr.length)return '<p class="empty">这里还没有记录。</p>';
 return '<div class="lines">'+rr.map(r=>link(r,'<small>'+r.type+' · '+num(r.n)+(r.page?' 章 · 第 '+r.page+' 页':'')+'</small><div><b>'+escapeHTML(r.text)+'</b>'+(r.tags?'<em>'+escapeHTML(r.tags.join(' · '))+'</em>':'')+'</div><span class="arrow">'+(seen(r)?'✓':'→')+'</span>','line')).join('')+'</div>'
}
const station=c=>'<a class="station" href="#chapter-'+c.n+'"><small>'+num(c.n)+'</small>'+escapeHTML(c.name)+(done(c.n)?'　✓':'')+'</a>';
function tile([name,ns],i){
 const cs=ns.map(n=>C[n]),part=Study.optional(ns[0])?'选读':'主线';
 const ffn=ns.includes(7)?'<p>先看第 7 章的 '+readTo('c7p21','FFN 与 SwiGLU 算例')+'，再进入第 9 章。</p>':'';
 return '<section class="route"><div class="chaptercap"><small>'+part+' '+num(i+1)+'</small><span>已读 '+ns.filter(done).length+' / '+cs.length+' 章</span></div><h3>'+name+'</h3><div class="stations">'+cs.map(station).join('')+'</div>'+ffn+'</section>';
}
function experiment(){
 return '<section class="experiment"><div><span class="kicker">动手算一遍　/　对数损失</span><h2>十次补全，八次是“水”</h2><p>每次都预测“水”或“茶”。调一调报给“水”的概率，看看准确率相同时，哪一次损失更小。</p>'+readTo('review-e2-1','查看完整计算与反例 →','accent')+'</div><div class="lab"><label for="guess">报给“水”的概率 <strong id="pred"></strong></label><input id="guess" type="range" min="51" max="99" value="90"><div class="metrics"><span>准确率 <b>80%</b></span><span>平均损失 <b id="loss"></b> nat</span></div><output id="feedback" for="guess"></output></div></section>'
}
function home(){
 return heading('大语言模型的数学原理','学习路线','算法岗主线已读 '+Study.core.filter(done).length+' / '+Study.core.length+' 章。按原章号跳读，选读章节可随时补。')+resume()+Plan.banner()+
 '<div class="choices"><a href="#chapter-1"><b>从第一章读起'+arrow+'</b><span>概率与生成</span></a><a href="#questions"><b>看例解'+arrow+'</b><span>198 组例解与反例</span></a><a href="#index"><b>完整目录'+arrow+'</b><span>7 篇，28 章</span></a></div>'+
 '<div class="routes">'+Study.main.map(tile).join('')+'</div>'+
 '<details class="compact electives"><summary>选读 · 模型原理与系统优化（'+(catalog.length-Study.core.length)+' 章）</summary><div class="routes">'+Study.extra.map(tile).join('')+'</div></details>'+
 head('先修关系','symbols','查符号')+dependencyMap()+experiment();
}
function route(i){
 const cs=chapters(i),[t,d,goal]=paths[i],first=cs.find(c=>!done(c.n))||cs[0];
 return heading('<a href="#index">完整目录</a>　/　第 '+num(i+1)+' 篇　'+groups[i][2],t,d)+
 '<div class="goal"><b>读完试一试</b>　'+goal+'</div>'+resumeChapter(first.n,'从第 '+first.n+' 章开始阅读　→')+
 head('本篇章节')+cs.map(c=>chapterLine(c,true)).join('')+(i<6?head('下一篇','route-'+(i+2),paths[i+1][0]):head('全书自测','quiz','挑一道题'));
}
const pathLabel=n=>Study.optional(n)?'选读':'主线';
function chapterLine(c,long=false){
 return '<div class="chapterEntry"><div><a href="#chapter-'+c.n+'"><small>'+num(c.n)+' '+pathLabel(c.n)+'</small><b>'+escapeHTML(c.name)+'</b>'+(done(c.n)?'　✓':'')+arrow+'</a>'+(long?'<p>'+escapeHTML(c.question)+'</p>':'')+'</div><div class="actions"><a href="#work-'+c.n+'-0">实战训练</a>'+readTo('c'+c.n+'p1','读正文')+readTo('review-e'+c.n+'-1','看例子')+readTo('review-q'+c.n+'-0','自测')+'</div></div>'
}
function chapter(n){
 const c=C[n],i=chGroup(n),saved=state.at?.[n]?.p,m=Study.following(n);
 return heading('<a href="#route-'+(i+1)+'">'+groups[i][2]+'</a>　/　'+pathLabel(n)+' · 第 '+num(n)+' 章',escapeHTML(c.name),escapeHTML(c.question))+
 Plan.chapter(n)+Plan.prereqs(n)+Course.banner(n)+Study.needs(c,(m,t)=>'<a href="#chapter-'+m+'" title="'+escapeHTML(C[m].name)+'">'+t+'</a>')+
 '<div class="actions big">'+resumeChapter(n,saved?'续读第 '+saved+' 页　→':'开始精读　→')+readTo('lab'+n,'动手验算')+readTo('c'+n+'p'+c.paper,'论文导读')+readTo('c'+n+'p'+c.q,'课后习题')+'</div>'+
 '<div class="goal">'+escapeHTML(c.focus)+'</div>'+head('本章小节')+c.labs.map(([id,name,tag],j)=>'<section class="lesson"><div>'+readTo('c'+n+'p'+c.starts[j],'<small>'+id+'</small>　'+escapeHTML(name))+'<em>'+tag+'</em></div>'+readTo('review-e'+n+'-'+(j+1),'例解　'+escapeHTML(c.eg[j][1])+' →')+'</section>').join('')+
 head('专题与实验')+list(c.eg.slice(6).map(x=>byID.get(x[0])))+readTo('topic'+n,'读专题证明　·　'+escapeHTML(c.topic[1])+' →','accent')+
 '<details class="compact"><summary>本章自测 · '+c.tests.length+' 题</summary>'+list(c.tests.map((_,i)=>byID.get('q'+n+'-'+i)))+'</details>'+
 '<div class="heading"><a href="#routes">← 学习路线</a>'+(m?'<a href="#chapter-'+m+'">'+pathLabel(m)+'第 '+m+' 章　'+escapeHTML(C[m].name)+' →</a>':'<a href="#index">完整目录 →</a>')+'</div>';
}
function personal(){
 const fav=(state.fav||[]).map((p,i)=>pageRef(p,i,'fav')).filter(Boolean), recent=(state.log||[]).map((p,i)=>pageRef(p,i,'log')).filter(Boolean), use=xs=>(xs||[]).map(x=>byID.get(x)).filter(Boolean);
 const held=use(review.later),history=use(review.hist);
 const planned=use(Object.keys(review.plans||{})).filter(r=>review.plans[r.id].at).sort((a,b)=>review.plans[a.id].at-review.plans[b.id].at);
 const due=planned.filter(r=>Study.due(review,r.id)).map(r=>({...r,jump:'due'}));
 const later=planned.filter(r=>!Study.due(review,r.id)).map(r=>({...r,text:new Date(review.plans[r.id].at).toLocaleDateString('zh-CN')+'　'+r.text}));
 const saved=Course.mine()+head('到期复习 · '+due.length)+(due.length?list(due):'<p>今天没有到期的卡片。在例解或自测下方可安排下次复习。</p>')+
 (later.length?head('接下来的复习')+list(later):'')+head('待复习 · '+held.length)+list(held)+head('教材书签 · '+fav.length)+list(fav);
 const last=head('最近复习')+list(history)+head('最近阅读')+list(recent);
 if(view==='recent')return heading('我的阅读','最近读过','')+last;
 if(view==='bookmarks')return heading('我的阅读','收藏','在复习卡下方点“待复习”，或在教材顶栏点“书签”。')+saved;
 return heading('本机记录','我的阅读','读完一章后，在教材顶栏点“标为已读”。复习卡单独记录进度。')+resume()+
 '<div class="goal">已读 '+catalog.filter(c=>done(c.n)).length+' 章　·　复习 '+use(review.seen).length+' 条　·　待复习 '+held.length+' 条　·　到期 '+due.length+' 条</div><div class="actions big"><a href="#recent">最近读过</a><a href="#bookmarks">全部收藏</a>'+readTo('backup','导入与导出')+readTo('complete','已读章节')+'</div>'+saved;
}
function selection(){
 const test=view==='quiz',name=test?'自测':'例解';
 return heading('全书　/　'+(test?'336 道习题':'198 组例解'),test?'自测题':'从一个问题开始',test?'全部 336 题都可单独展开提示。先自己试算，再打开详解核对。':'每组从一个具体情境开始，算清关键步骤，再比较其他方法，最后改变条件检验结论。')+
 '<div class="filters"><select aria-label="按章节筛选" id="chapterfilter">'+Study.chapterOptions()+'</select><input id="filter" type="search" aria-label="搜索当前列表" placeholder="'+(test?'搜索自测题':'搜索概念或问题')+'"></div><div id="matches" aria-live="polite"></div><div id="selection"></div>';
}
function updateSelection(){
 const rr=rows.filter(r=>r.type===(view==='quiz'?'自测':'例解')&&Study.chapterMatch(r.n,filter)&&match(r,term));
 $('matches').textContent=rr.length+' 条　·　已读 '+rr.filter(seen).length+' 条';
 $('selection').innerHTML=rr.length?list(rr.map(r=>({...r,jump:'range'+filter}))):'<p class="empty">没有找到对应条目。试试换个词或选择全部章节。</p>'
}
function match(r,q){return q.toLowerCase().trim().split(/\s+/).every(w=>r.lookup.includes(w))}
function search(){
 Study.search($('query'),$('hits'),$('results'),(dest,label)=>Study.isWork(dest)||Study.planRoute(dest)?'<a href="#'+dest+'" class="found">'+label+'</a>':readTo(dest,label,'found'),Course.index.concat(Plan.index));
}
function dependencyMap(){
 const current=C[+state.last]?.n||7;
 return '<section class="map"><label>想学哪一章？ <select id="chooseChapter">'+catalog.map(c=>'<option value="'+c.n+'" '+(c.n===current?'selected':'')+'>'+num(c.n)+'　'+escapeHTML(c.name)+'</option>').join('')+'</select></label><div id="depend" aria-live="polite"></div></section>';
}
function dependencies(){
 const n=+$('chooseChapter').value,c=C[n],next=catalog.filter(t=>t.prereq.includes(n));
 const links=arr=>arr.map(k=>'<a href="#chapter-'+k+'"><small>'+num(k)+'</small> '+escapeHTML(C[k].name)+(done(k)?'　✓':'')+'</a>').join('');
 const col=(label,body)=>'<div><b>'+label+'</b>'+body+'</div>';
 $('depend').innerHTML=col('先修',links(c.prereq)+(c.math?'<span>'+escapeHTML(c.math)+'</span>':''))+
  '<i aria-hidden="true">→</i>'+col('当前章节',links([n]))+'<i aria-hidden="true">→</i>'+col('直接用到本章',links(next.map(t=>t.n))||'<span>暂无后续依赖</span>');
}
function symbols(){
 const lines=[
 ['概率与信息',[
  ['P，Q 与 p，q','分布及其质量函数或密度。先标清哪个描述数据，哪个负责预测。把事件概率与条件概率分开。',1,3],
  ['EOS，T','EOS 是终止符。计算长度的期望前，先看 T 是否把最后一次停笔算在内。',1,6],
  ['H，KL','交叉熵按前一分布取平均。KL(P ‖ Q) 在 Q 漏掉 P 的正质量时为无穷大。自然对数的单位为 nat。',2,3],
  ['G，F','度量张量和 Fisher 信息矩阵。只有可逆时才能直接写逆，冗余参数会产生零方向。',2,27],
  ['BPB','每字节比特数。把整段负对数概率换算成 bit，再除以原始字节数。',3,21]]],
 ['结构与优化',[
  ['Q，K，V','查询、键、值。分数由查询和键计算，值参与加权求和。这里的 K 和核矩阵含义不同。',5,3],
  ['Δ，θ','相对位置与旋转频率。先约定键的位置减查询的位置，交换次序会改变正弦项符号。',6,16],
  ['ε','归一化分母中的稳定常数。先看它放在根号里还是外面，再求导。',7,12],
  ['η，λ','η 常记学习率，λ 在不同式中可能指正则化系数或特征值。先看它乘的对象。',9,8],
  ['K，r','冻结核的残差满足 dr/dt = −Kr。第 10 章第 19 页的 r 是残差，对读的参数化论文中 r 表示尺度指数。',10,19],
  ['b，r','本章分带示例用 b 条带，每带 r 行。对读论文把两个字母反过来。记住一带内全相同、至少一带命中。',12,8],
  ['N，D，C','参数量、训练词元量和计算量。C ≈ κND 的系数取决于哪些计算被计入。',13,12],
  ['r','低秩适配中的秩上限。两个因子的列或行数为 r，乘积的实际秩可能更小。',18,17]]],
 ['偏好、采样与推理',[
  ['σ，s','σ(s)=1/(1+exp(−s))。两两比较的 s 是分数差，给两个候选同时加常数不改变胜率。',19,3],
  ['π，πref，β','策略、参考策略与 KL 惩罚系数。奖励固定且 β 为正时，指数倾斜中的奖励要除以 β。',21,3],
  ['p，q，TV','投机采样先辨认目标分布与草稿分布。单步按最大耦合接受时，拒绝概率等于两者的全变差距离。',22,16],
  ['n，c，k','pass@k 的组合估计中，n 次生成里有 c 次通过。从这批结果选 k 个，取 k ≤ n。',25,3],
  ['m，ℓ','分块 softmax 的行最大值与平移后的指数和。合并分块前先把两个和换到同一个最大值。',27,3]]]
 ];
 return heading('全书　/　速查','符号与记号','同一个字母可以有不同的含义。点击符号回到相应推导，以该页定义为准。')+
  lines.map(([title,items])=>head(title)+'<dl class="symbols">'+items.map(([k,d,n,p])=>'<div><dt>'+readTo('c'+n+'p'+p,k+' ↗')+'<small>第 '+n+' 章</small></dt><dd>'+d+'</dd></div>').join('')+'</dl>').join('');
}
function menu(open){
 drawer.classList.toggle('open',open);$('shade').hidden=!open;document.querySelector('.menu').setAttribute('aria-expanded',String(open));document.body.classList.toggle('menu-open',open)
}
let drawnDay,drawn=false;
function draw(top=true){
 drawnDay=new Date().toDateString();
 loadState();if(top)menu(false);
 view=location.hash.slice(1)||'today';
 Course.load(state);
 if(!Study.trainRoute(view)&&!/^(routes|index|mine|questions|quiz|recent|bookmarks|symbols|route-[1-7]|chapter-([1-9]|1\d|2[0-8]))$/.test(view))view='routes';
 side();
 const i=Number(view.split('-')[1]);
 reading.innerHTML=(Study.trainRoute(view)?Course.render(view):view==='routes'?home():view==='symbols'?symbols():view==='index'?heading('7 篇　/　28 章','全部章节','选章名查看小节导览，或直接读正文、看例解、做自测。')+Plan.prep()+groups.map(([a,b,t],i)=>head(num(i+1)+'　'+t,'route-'+(i+1),'阅读路线')+chapters(i).map(c=>chapterLine(c)).join('')).join(''):['quiz','questions'].includes(view)?selection():view.startsWith('chapter-')?chapter(i):view.startsWith('route-')?route(i-1):personal())+
 '<footer><a href="#routes">大语言模型的数学原理</a><a href="https://github.com/Alan200107/LLM-done-right_zh">GitHub ↗</a></footer>';
 if(Study.trainRoute(view))Course.mount();
 document.title=reading.querySelector('h1').textContent+' · 大语言模型的数学原理';
 if($('chooseChapter')){$('chooseChapter').onchange=dependencies;dependencies()}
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
 if(Study.planRoute(view)&&(top||!drawn))Plan.focus();
 drawn=true;
}
$('find').onclick=()=>{menu(false);$('lookup').showModal();$('query').focus();search()};
$('query').oninput=search;$('close').onclick=()=>$('lookup').close();
$('lookup').onclick=e=>{if(e.target===$('lookup')||e.target.closest('a'))$('lookup').close()};
$('shade').onclick=()=>menu(false);document.querySelector('.menu').onclick=()=>menu(!drawer.classList.contains('open'));
drawer.onclick=e=>{if(e.target.closest('a'))menu(false)};
addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(!$('lookup').open&&Study.shortcut(e)){e.preventDefault();$('find').click()}
});
// Keep the list cursor on this history entry only. A fresh visit via a
// different link should still open at the top and use the requested filters.
const listControls=()=>['scope','pickChapter','kw'].map($);
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button>0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const a=e.target.closest?.('a');
 if(!a)return;
 if(a.matches('.skip')){
  e.preventDefault();menu(false);window.scrollTo(0,0);reading.focus({preventScroll:true});return;
 }
 if(!a.matches('#entries .problemLink'))return;
 const cursor={view,hash:a.hash,top:a.getBoundingClientRect().top,
  index:Array.from(reading.querySelectorAll('#entries .problemLink')).indexOf(a),
  filters:listControls().map(el=>el.value)};
 try{history.replaceState({...history.state,workList:cursor},'')}catch{}
});
addEventListener('hashchange',()=>{
 draw();
 const cursor=history.state?.workList;
 if(!cursor||cursor.view!==view||!$('entries'))return;
 const controls=listControls();
 if(controls.some((el,i)=>el.value!==cursor.filters[i])){
  controls.forEach((el,i)=>el.value=cursor.filters[i]);
  controls[0].dispatchEvent(new Event('input'));
 }
 const links=Array.from(reading.querySelectorAll('#entries .problemLink'));
 // Completed reviews can disappear or move when sorted by due date.
 const target=links.find(a=>a.hash===cursor.hash)||links[Math.min(cursor.index,links.length-1)];
 if(!target){controls[0].focus();return}
 target.focus({preventScroll:true});
 const top=Math.max(document.querySelector('.top').offsetHeight+4,Math.min(cursor.top,window.innerHeight-target.offsetHeight-4));
 window.scrollTo(0,window.scrollY+target.getBoundingClientRect().top-top);
});
let stale=false;
// A background save can change the resume link or move a bookmark. Keep focus
// on the same control, including repeated chapter links in separate sections.
function rememberPanel(panel){
 // A saved draft or a new rating can insert a disclosure before a solution.
 // Never transfer its state by position, or reopen a newly hidden old draft.
 const work=panel===reading&&Study.isWork(view);
 const details=()=>panel.querySelectorAll(work?'details.reveal:not(.previous)':'details');
 const label=summary=>[summary.closest('.round')?.id,summary.textContent].join(':');
 const id=(el,i)=>work?label(el.querySelector('summary')):i;
 const open=new Map(Array.from(details(),(el,i)=>[id(el,i),el.open]));
 const active=document.activeElement,scroll=panel.scrollTop;
 const inside=panel.contains(active);
 const peers=()=>Array.from(panel.querySelectorAll('a,summary')).filter(el=>
   el.tagName===active.tagName&&el.className===active.className&&
   (!work||el.tagName!=='SUMMARY'||label(el)===label(active))&&
   (el.matches('.primary,.continue')||el.hash===active.hash));
 const idx=inside&&!active.id?peers().indexOf(active):-1;
 return ()=>{
   details().forEach((el,i)=>{const k=id(el,i);if(open.has(k))el.open=open.get(k)});
   panel.scrollTop=scroll;
   if(!inside||active.isConnected)return;
   const target=active.id?$(active.id):peers()[idx];
   target?.focus({preventScroll:true});
 };
}
function refreshRecords(){
 const today=new Date().toDateString(),newDay=drawnDay!==today;
 if((!stale&&!newDay)||document.hidden||$('lookup').open)return;
 drawnDay=today;
 if(newDay&&Study.isWork(view)){
  loadState();
  const at=state.training?.items?.[view]?.at;
  if(at>0&&at<=Date.now()){
   // An overnight review starts with the solution and old work hidden.
   stale=false;draw(false);return;
  }
  if(!stale)return;
 }
 stale=false;
 const restore=[$('chapterlist'),$('progress'),reading].map(rememberPanel);
 const guess=$('guess')?.value,choice=$('chooseChapter')?.value;
 if(view.startsWith('unit-')||view.startsWith('chapter-0-')){loadState();Plan.refresh(state);side()}
 else if(Study.isWork(view)){loadState();Course.remote(state);side()}
 else if($('entries')){
   // Keep the filter controls mounted, including any in-progress IME composition.
   const old=state;
   loadState();
   if(old.last!==state.last||JSON.stringify(old.finish)!==JSON.stringify(state.finish))side();
   Course.refreshDirectory(state,newDay);
 }
 else if(view==='quiz'||view==='questions'){loadState();side();updateSelection()}
 else{
   draw(false);
   if(guess&&$('guess')){$('guess').value=guess;$('guess').oninput()}
   if(choice&&$('chooseChapter')){$('chooseChapter').value=choice;dependencies()}
 }
 for(const apply of restore)apply();
}
addEventListener('storage',e=>{if(e.key===key||e.key===null){stale=true;refreshRecords()}});
addEventListener('pageshow',e=>{if(e.persisted)stale=true;refreshRecords()});
addEventListener('focus',refreshRecords);
document.addEventListener('visibilitychange',refreshRecords);
$('lookup').addEventListener('close',refreshRecords);
Study.atMidnight(refreshRecords);
draw(false);
