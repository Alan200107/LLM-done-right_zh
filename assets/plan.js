'use strict';
// Chapter files register on demand exactly as in the full reader. Keep the
// 28 chapter scripts off the initial load path and retain offline support.
const book=[];
const Plan=(()=>{
  const esc=Study.esc;
  const steps=[
    ['diagnose',6,'入章诊断'],['read',32,'六节精讲与例解'],['proof',12,'核心推导'],['papers',10,'论文结论与边界'],
    ['math',15,'独立手推'],['applied',15,'代码与排错'],['others',10,'其余四题快练'],['project',30,'企业实战'],
    ['quiz',12,'课后题速查'],['exit',8,'闭卷复盘与面试']
  ];
  const deep=new Set([2,4,5,7,9,10,15,18,20,21,22,25]);
  const timeFor=(n,k)=>steps.find(s=>s[0]===k)[1]+(k==='proof'&&deep.has(n)?10:0);
  const units=compactBook.map(d=>({...d,minutes:steps.reduce((m,[k])=>m+timeFor(d.n,k),0)}));
  const index=units.flatMap(d=>[
    {n:d.n,type:'先修推导',title:d.bridgeTitle,dest:'unit-'+d.n+'-read',meta:d.bridge},
    ...d.sections.map((text,i)=>({n:d.n,type:'精编',title:catalog[d.n-1].labs[i][1],dest:'unit-'+d.n+'-read-'+(i+1),meta:text})),
    {n:d.n,type:'核心推导',title:d.proofTitle,dest:'unit-'+d.n+'-proof',meta:d.proof.join(' ')},
    {n:d.n,type:'精编实战',title:d.goal,dest:'unit-'+d.n+'-project',meta:d.project+' '+d.probe[0]},
    {n:d.n,type:'闭卷复盘',title:d.exit,dest:'unit-'+d.n+'-exit',meta:d.goal}
  ]);
  let log={},records={},volatile=false;
  function load(raw){
    if(!volatile)log=Study.planLog(raw.plan);
    records=Study.training(raw.training).items;
  }
  const get=(i,k)=>log[i+'-'+k]?.v;
  const done=i=>steps.filter(([k])=>get(i,k)).length;
  const complete=i=>done(i)===steps.length;
  function next(){
    const last=Object.entries(log).filter(([k])=>!k.startsWith('0-')).sort((a,b)=>b[1].t-a[1].t)[0];
    const start=last?Number(last[0].split('-')[0])-1:0;
    return [...units.slice(start),...units.slice(0,start)].find(d=>!complete(d.n));
  }
  const link=(s,t,c='')=>'<a class="'+c+'" href="#'+s+'">'+t+'</a>';
  const unitLink=(i,t,c='')=>link('unit-'+i,t,c);
  const duration=m=>m>=60?Math.floor(m/60)+' 小时'+(m%60?' '+(m%60)+' 分':''):m+' 分钟';
  const completed=ds=>ds.filter(d=>complete(d.n)).length;
  function spent(){
    const logged=units.map(d=>get(d.n,'minutes')).filter(v=>v!=null);
    const sum=logged.reduce((a,b)=>a+b,0);
    const estimate=units.reduce((m,d)=>m+(get(d.n,'minutes')??d.minutes),0);
    return logged.length?'已填 '+logged.length+' 章，共 '+duration(sum)+' · '+(estimate>4800?'预计超出 '+duration(estimate-4800):'预计余量 '+duration(4800-estimate)):'全书预算 80 小时';
  }
  function resumeUnit(d){
    const step=steps.find(([k])=>!get(d.n,k));
    return 'unit-'+d.n+(done(d.n)&&step?'-'+step[0]:'');
  }
  function banner(){
    const d=next();
    return '<div class="planBanner">'+link('plan','<strong>全书精编</strong>　80 小时以内 · 已完成 '+completed(units)+' / 28 章')+
      basicLink(0,'第 0 章 · 数学基础')+(d?link(resumeUnit(d),'继续第 '+d.n+' 章 →'):link('plan','查看进度 →'))+'</div>';
  }
  function home(fallback){
    const d=next();
    if(!d)return '<section class="focusPanel"><h2>28 章精编已完成</h2>'+link('plan','查看全书进度 →')+'　<a href="#drills" data-scope="1">回看错题 →</a></section>';
    if(Object.keys(log).every(k=>k.startsWith('0-'))&&Object.keys(records).length)return banner()+fallback;
    const [k,,title]=steps.find(([k])=>!get(d.n,k));
    return '<section class="focusPanel"><div class="eyebrow">全书精编　/　第 '+d.n+' 章　·　'+duration(d.minutes)+'</div>'+
      '<h2>'+esc(d.goal)+'</h2><p>下一项 · '+title+'（'+timeFor(d.n,k)+' 分钟）。28 章全部覆盖，按自己的节奏学习。</p>'+
      '<div class="workLinks">'+link(resumeUnit(d),done(d.n)?'继续学习 →':'开始本章 →','primary')+
      link('plan','精编全书 · '+completed(units)+' / 28 章')+basicLink(0,'第 0 章 · 数学基础')+link('work-'+d.n+'-0','原版训练')+'</div></section>';
  }
  function chapter(n){
    const d=units[n-1];
    return unitLink(n,'全书精编 · '+duration(d.minutes)+'　'+esc(d.goal)+' →','planJump');
  }
  function back(n,k){
    const d=units[n-1];
    const step=k===0?'diagnose':k===d.math?'math':k===d.applied?'applied':k===7?'project':k===8?'exit':'others';
    return link('unit-'+n+'-'+step,'← 第 '+n+' 章精编　·　'+timeFor(n,step)+' 分钟'+(k===7?'精简任务':step==='math'||step==='applied'?'，重点做主问题':''),'planJump');
  }
  const intro=()=>'<details class="planGuide"><summary>时间如何估算，学到什么程度算完成？</summary>'+
    '<p>按具备微积分、线性代数和概率基础估算。16 章各 150 分钟，另 12 章给核心证明多留 10 分钟，共 4,320 分钟。余下 480 分钟用于难题、复习和休息，可自行分配。</p>'+
    '<p>每章要能解释六节的关键条件，独立重写一条推导，完成手推和排错各一题，交一份模拟业务判断。例解看计算与反例，论文看结论与范围，其他题先说思路再核对。算不完就记下卡住的那一步，用余量补。</p>'+
    '<p>总时长按精编正文和本页练习计。原版逐页精读、每道题都写完整证明、通读论文和完整工程复现需要额外时间。各章勾选和笔记独立于原书的已读标记及自评。填过实际用时的章节按记录计算，其余按建议用时估算。</p></details>';
  function overview(){
    const d=next();
    return '<div class="planOverview">'+heading('大语言模型的数学原理　/　28 章 · 168 节','全书精编',
      '按原书顺序连续学完七篇，含原来的 8 章选读。精编内容约 72 小时，另外预留 8 小时。')+
      '<section class="planNow"><div><small>'+completed(units)+' / 28 章已完成　·　'+spent()+'</small><h2>'+
      (d?'第 '+d.n+' 章　'+esc(d.goal):'已完成全书精编')+'</h2></div>'+
      (d?link(resumeUnit(d),done(d.n)?'接着学 →':'开始学习 →','primary'):'<a href="#drills" data-scope="1">回看错题 →</a>')+'</section>'+
      '<a class="planJump" href="'+(typeof root==='string'?root:'')+'projects/fast.html">选学 · 数学研究者快速路线　约 12 小时，实操二选一 →</a>'+
      intro()+prep()+groups.map(([lo,hi,name],i)=>{
        const ds=units.slice(lo-1,hi);
        return '<section class="planPart"><div class="eyebrow">第 '+(i+1)+' 篇　·　'+completed(ds)+' / '+ds.length+' 章　·　'+duration(ds.reduce((v,d)=>v+d.minutes,0))+'</div><h2>'+esc(name)+'</h2>'+
          ds.map(({n,goal,minutes})=>unitLink(n,'<span>第 '+n+' 章</span><div><b>'+esc(C[n].name)+'</b><small>'+esc(goal)+'</small></div>'+
          '<small>'+(complete(n)?'✓ 完成 · ':done(n)?done(n)+' / '+steps.length+' 项 · ':'')+minutes+' 分钟　→</small>','unitPlanRow'+(n===d?.n?' upcoming':''))).join('')+'</section>';
      }).join('')+'<p class="planTip">用时按手动填写统计。'+readTo('backup','备份进度与笔记 →')+'</p></div>';
  }
  const details=(label,body,cls='planAnswer')=>'<details class="'+cls+'"><summary>'+esc(label)+'</summary>'+body+'</details>';
  const disclose=(label,content)=>details(label,'<p>'+esc(content)+'</p>');
  const format=s=>s.split('```').map((t,i)=>i%2?'<pre><code>'+esc(t.trim())+'</code></pre>':esc(t.trim())).join('');
  const source=(n,k,dest,label,cls='')=>readTo(dest,label,cls,'','unit-'+n+'-'+k);
  function work(d,k){
    const id='work-'+d.n+'-'+k,r=records[id]||{},label=k?problems[d.n-1].tasks[k-1][0]:'开始本章诊断';
    const status=k?(r.log?.length?'已自评':r.draft?'有草稿':''):r.pending?'待提交':r.answers?.length===3?'已提交':'';
    return link(id,esc(label)+(status?'　·　'+status:'')+' ↗','planTask')+
      '<p class="planTip">'+(k?'先独立做主问题，最后 5 分钟看解析，口述变式会改变哪一步。':'限时答 3 道题，用错项确定精读重点。')+'</p>';
  }
  const draft=(id,field,label,placeholder)=>'<label class="planDraft">'+label+'<textarea rows="3" maxlength="3000" data-log="'+field+'" id="plan-'+field+'" placeholder="'+placeholder+'">'+esc(get(id,field)||'')+'</textarea></label>';
  // Keep original math markup in questions. Rewrite reader-only page links for the guide.
  const books=new Map();
  function exercise(raw,n,i){
    const q=raw.q+Math.floor(i/4),a=raw.q+3+Math.floor(i/2);
    const part=(p,j)=>{
      const bits=raw.ps[p-1][4].split(/<h4\b[^>]*>\d+[　 ][^]*?<\/h4>/g);
      return (bits[0].replace(/<h2>.*?<\/h2>/,'')+bits[j+1])
        .replace(/<a href="#p\d+">(?:解答[^<]*|返回[^<]*)<\/a>/g,'')
        .replace(/<a href="#(?:c(\d+))?p(\d+)">([^]*?)<\/a>/g,(_,c,p,t)=>source(n,'quiz','c'+(c||n)+'p'+p,t));
    };
    return '<div class="shortQuestion">'+part(q,i%4)+'</div>'+
      (raw.hints?disclose('看提示',raw.hints[i]):'')+
      details('核对解法','<div class="shortQuestion">'+part(a,i%2)+'</div>')+
      source(n,'quiz','review-q'+n+'-'+i,'用复习卡再练 ↗','planTask');
  }
  function expand(raw,n,kind,i){
    if(kind==='quiz')return exercise(raw,n,i);
    if(kind==='case'){
      const x=raw.cases[i];
      return '<ol>'+x.steps.map(([,k,t])=>'<li><b>'+esc(k)+'</b>　'+esc(t)+'</li>').join('')+'</ol>'+
        '<p>换种方法　'+esc(x.alt)+'</p><p>适用边界　'+esc(x.lim)+'</p>'+source(n,i<6?'read-'+(i+1):'read','review-'+x.id,'在复习卡中打开 ↗','planTask');
    }
    const p=raw.papers[i];
    return '<p>'+esc(p.answer)+'</p><p>'+esc(p.scope)+'</p><small>'+esc(p.author)+'　·　'+esc(p.loc)+(p.status==='partial'?'　·　部分核对':'')+'</small><br>'+
      source(n,'papers','review-'+p.id,'论文定位卡 ↗','planTask')+'　<a href="'+esc(p.url)+'" target="_blank" rel="noopener">原文 ↗</a>';
  }
  async function reveal(el,n){
    if(!el.open||el.dataset.ready)return;
    const out=el.lastElementChild;
    out.textContent='载入中…';
    try{
      const file='chapters/'+String(n).padStart(2,'0')+'.js';
      if(!books.has(n)){
        await Study.script(file,()=>book.some(c=>c.n===n));
        books.set(n,book.find(c=>c.n===n));
      }
      if(!el.isConnected||el.dataset.ready)return;
      out.innerHTML=expand(books.get(n),n,el.dataset.kind,+el.dataset.i);
      el.dataset.ready='true';
    }catch{
      out.textContent='载入失败。收起后重新展开即可重试。';
    }
  }
  const entry=(kind,i,t)=>'<details class="planItem" data-kind="'+kind+'" data-i="'+i+'"><summary>'+esc(t)+'</summary><div></div></details>';
  function quickTask(d,t,i){
    const [title,s,question,h1,h2,steps,trap,variant,solution]=t;
    const [number,topic]=C[d.n].labs[s-1];
    return details(title,'<div class="planPrompt">'+format(question)+'</div>'+
      disclose('提示 1　从哪里入手',h1)+disclose('提示 2　关键步骤',h2)+
      disclose('回看精讲 · '+number+'　'+topic,d.sections[s-1])+
      details('核对分步解析与误区','<ol>'+steps.map(x=>'<li>'+format(x)+'</li>').join('')+'</ol><p><b>容易出错的地方</b>　'+format(trap)+'</p>')+
      details('换一个条件试试','<div class="planPrompt">'+format(variant)+'</div>'+details('核对变式答案','<div class="planPrompt">'+format(solution)+'</div>'))+
      link('work-'+d.n+'-'+(i+1),'写草稿与安排复习 ↗','planTask'),'planItem');
  }
  function content(d,k){
    const {n}=d,c=C[n],lesson=problems[n-1];
    switch(k){
      case 'read':return '<p class="planLead">'+esc(d.primer)+'</p>'+
        '<div class="mathBridge"><b>'+esc(d.bridgeTitle)+'</b><p>'+esc(d.bridge)+'</p></div>'+
        d.sections.map((x,i)=>
        '<div class="unitLesson" id="step-read-'+(i+1)+'" tabindex="-1"><h4>'+esc(c.labs[i][0])+'　'+esc(c.labs[i][1])+'</h4><p>'+esc(x)+'</p>'+
        source(n,'read-'+(i+1),'c'+n+'p'+c.starts[i],'原书第 '+c.starts[i]+'–'+((c.starts[i+1]||c.paper)-1)+' 页 · 完整讲解 ↗','fullLesson')+
        entry('case',i,'例解 · '+c.eg[i][1])+'</div>').join('')+
        c.eg.slice(6).map((e,i)=>entry('case',i+6,'延伸例解 · '+e[1])).join('');
      case 'diagnose':return work(d,0);
      case 'proof':return '<p><b>'+esc(d.proofTitle)+'</b></p><p class="planTip">先读条件并尝试推导，再逐步核对。</p>'+
        '<ol class="planProof"><li>'+esc(d.proof[0])+'</li></ol>'+
        details('展开余下三步','<ol class="planProof" start="2">'+d.proof.slice(1).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>')+
        details('原书推导与互动验算','<div class="planPages">'+d.pages.map(p=>source(n,k,'c'+n+'p'+p,'<b>第 '+p+' 页</b> '+esc(c.pages[p-1]))).join('')+source(n,k,'lab'+n,'动手验算 ↗')+'</div>');
      case 'papers':return '<p class="planTip">逐条看论文结论，指出一项适用条件。原文可按需追溯。</p>'+
        c.ref.map(([,ask,,author],i)=>entry('paper',i,author+' · '+ask)).join('');
      case 'math':case 'applied':return work(d,d[k]);
      case 'others':return '<p class="planTip">先口述第一步，卡住时逐级看提示。核对解析后，先预测变式的结果，再看答案。</p>'+
        lesson.tasks.map((t,i)=>[d.math,d.applied].includes(i+1)?'':quickTask(d,t,i)).join('');
      case 'project':return '<p>'+esc(d.project)+'</p><p class="planTip">模拟数据。5 分钟预判，15 分钟手算或请 Codex 复算，10 分钟核对验收条件，选一道追问口述。写明还缺哪项证据。</p>'+
        disclose('提示 · 怎样列验收表',d.projectHint)+
        '<button type="button" id="copyPlan">复制精简任务给 Codex</button> <small role="status" id="copyNote"></small>'+
        draft(n,'report','我的验收记录','预判与实测、未验证项、放行或退回的依据、下一项检查')+
        disclose('核对计算与验收依据',d.check)+
        details('再测一个边界条件','<p>'+esc(d.probe[0])+'</p>'+disclose('核对结果与排查方法',d.probe[1]))+
        details('评审追问','<p>'+esc(lesson.project.review[0])+'</p>'+disclose('提示',lesson.project.review[1])+disclose('核对思路',lesson.project.review[2]))+
        link('work-'+n+'-7','完整企业实战与报告导出 ↗','fullProject');
      case 'quiz':return '<p class="planTip">每题约一分钟，读题后口述第一步和所需条件。遇到陌生题型，展开解法并标记复习。全套书面证明另计时间。</p>'+
        c.tests.map((title,i)=>entry('quiz',i,(i+1)+'　'+title)).join('');
      case 'exit':return '<p>'+esc(d.exit)+'</p>'+draft(n,'note','我的解法与待复查的一步','先独立作答，再核对下方答案')+
        disclose('卡住时看提示',d.exitHint)+disclose('核对闭卷题',d.answer)+
        '<p class="planTip">再用每题约一分钟，口述下面三个面试问题。</p>'+
        lesson.interview.map(([t,a])=>disclose(t,a)).join('')+link('work-'+n+'-8','进入模拟面试 ↗','fullProject');
    }
  }
  const summary=d=>done(d.n)+' / '+steps.length+' 项已练　·　'+spent();
  function chapterPage(d){
    const {n,minutes}=d;
    return '<div class="planChapter"><div class="breadcrumb">'+link('plan','← 全书精编')+' / 第 '+n+' 章 / '+duration(minutes)+'</div>'+
      '<h1>'+esc(C[n].name)+'</h1><p>'+esc(d.goal)+'　·　'+link('chapter-'+n,'原书目录')+'</p>'+
      prereqs(n)+'<div class="planMeter"><span id="unitCount">'+summary(d)+'</span><progress id="unitProgress" max="'+steps.length+'" value="'+done(n)+'" aria-label="本章完成项"></progress></div>'+
      '<nav class="stepMenu" aria-label="跳到本章任务">'+steps.map(([k,,t],i)=>link('unit-'+n+'-'+k,'<span>'+t+'</span><b>'+['诊断','精讲','推导','论文','手推','排错','快练','实战','速查','面试'][i]+'</b>')).join('')+'</nav>'+
      '<p class="planTip">按分钟数控制节奏，练过后勾选。没弄懂的记入复盘，优先用全书的 8 小时余量补。</p>'+
      steps.map(([k,,title])=>'<section class="planStep" id="step-'+k+'" tabindex="-1"><div class="stepBar">'+
        '<span>'+timeFor(n,k)+' 分钟</span><h3>'+title+'</h3><label><input type="checkbox" id="tick-'+k+'" data-log="'+k+'" '+(get(n,k)?'checked':'')+'> 已练</label></div>'+
        '<div class="stepBody">'+content(d,k)+'</div></section>').join('')+
      '<div class="planActual"><label>本章实际用时 <input type="number" id="plan-minutes" min="0" max="1440" step="1" inputmode="numeric" placeholder="选填" data-log="minutes" value="'+(get(n,'minutes')??'')+'"> 分钟</label><span id="unitBudget"></span></div>'+
      '<p class="planTip" id="unitSummary">'+summary(d)+'</p><div class="move">'+(n>1?unitLink(n-1,'← 第 '+(n-1)+' 章'):link('plan','全书总览'))+
      (n<28?unitLink(n+1,'第 '+(n+1)+' 章 →','primary'):link('plan','查看全书进度 →','primary'))+'</div>'+
      '<div class="unitBar"><button type="button" id="topOfUnit">本章目录 ↑</button>'+saveStatus()+'</div></div>';
  }
  // The optional chapter has its own section cursor and completion checks.
  const basicLink=(id,t,cls)=>link('chapter-0'+(id?'-'+id:''),t,cls);
  const hasRead=b=>!!get('0-'+b.id,'read');
  const basicsCount=()=>foundations.filter(hasRead).length+' / '+foundations.length+' 节已读';
  const prep=()=>basicLink(0,'第 0 章 · 数学基础　｜　'+basicsCount()+'，按需查阅，不计入全书用时 →','planJump');
  function prereqs(n){
    const ids=units[n-1].basics;
    const items=xs=>'<div class="planPages">'+xs.map(b=>basicLink(b.id,'0.'+b.id+'　'+esc(b.title)+(hasRead(b)?'　✓':''))).join('')+'</div>';
    const other=foundations.filter(b=>b.links.includes(n)&&!ids.includes(b.id));
    return details('本章用到的数学基础','<p>优先查这几节，已掌握可以直接继续。</p>'+
      items(ids.map(i=>foundations[i-1]))+
      (other.length?details('其他相关基础（'+other.length+' 节）',items(other)):'')+
      basicLink(0,'查看第 0 章全部小节 →','fullLesson'),'planGuide');
  }
  const activeUnit=()=>Study.basicRoute(view)?{n:'0-'+view.split('-')[2]}:units[Number(view.split('-')[1])-1];
  const saveStatus=()=>'<span id="planStatus" role="status">'+(volatile?'保存失败，请先复制笔记。':'进度与笔记保存在本机')+'</span>';
  function basicMenu(){
    const recent=Object.entries(log).filter(([k])=>k.startsWith('0-')).sort((a,b)=>b[1].t-a[1].t)[0];
    const start=recent?+recent[0].split('-')[1]-1:0;
    const b=[...foundations.slice(start),...foundations.slice(0,start)].find(x=>!hasRead(x));
    return '<div class="planOverview basics">'+heading('第 0 章　/　独立预备章','数学基础',
      '从一个具体问题开始。能说清条件并做出自测，就可以回到正在读的章节。这里不设时限，进度单独记录。')+
      '<section class="planNow"><div><small>'+basicsCount()+'</small><h2>'+(b?'0.'+b.id+'　'+esc(b.title):'数学基础已读完')+'</h2></div>'+
      (b?basicLink(b.id,recent?'接着读 →':'开始阅读 →','primary'):link('plan','全书精编 →','primary'))+'</section>'+
      '<div class="baseShortcuts">'+link('plan','返回全书精编')+unitLink(1,'直接读第 1 章 →')+'</div>'+
      ['数学语言与概率','随机变量与线性代数','微积分、优化与统计','概率极限、误差界与信息量','对称性、矩阵分析与高斯模型'].map((name,j)=>
        '<section class="planPart"><h2>'+name+'</h2>'+foundations.slice(4*j,4*j+4).map(x=>
          basicLink(x.id,'<span>0.'+x.id+'</span><div><b>'+esc(x.title)+'</b><small>'+esc(x.ask.replaceAll('$',''))+'</small></div><small>'+(hasRead(x)?'✓ 已读':get('0-'+x.id,'note')?'有草稿':'阅读 →')+'</small>','unitPlanRow'+(x===b?' upcoming':''))).join('')+'</section>').join('')+
      '<p class="planTip">'+readTo('backup','备份进度与笔记 →')+'</p></div>';
  }
  // Keep TeX readable even when opening an incomplete offline copy.
  const tex=s=>s.split('$').map((t,i)=>i%2?'<span class="baseMath">'+esc(t)+'</span>':esc(t)).join('');
  function basicPage(b){
    const {id}=b;
    return '<article class="basics planChapter"><div class="breadcrumb">'+basicLink(0,'← 第 0 章 · 数学基础')+' / 0.'+id+'</div>'+
      '<h1>'+esc(b.title)+'</h1><p class="planLead">'+tex(b.ask)+'</p><div id="mathStatus" role="status"></div>'+
      '<h2>先看定义</h2>'+b.defs.map((t,i)=>'<p id="def-'+id+'-'+(i+1)+'">'+tex(t)+'</p>').join('')+
      '<h2 id="base-proof-'+id+'">'+esc(b.proofTitle)+'</h2><ol class="planProof">'+b.proof.map(t=>'<li>'+tex(t)+'</li>').join('')+'</ol>'+
      '<h2 id="base-case-'+id+'">回到开头的问题</h2><p>'+tex(b.example)+'</p><p class="baseLimit"><b>容易忽略的条件</b>　'+tex(b.pitfall)+'</p>'+
      '<h2 id="base-quiz-'+id+'">自己试一试</h2><p>'+tex(b.quiz)+'</p>'+draft('0-'+id,'note','我的解法','写下条件、推导和还没想明白的地方')+
      details('看提示','<p>'+tex(b.hint)+'</p>')+details('核对答案与推导','<p>'+tex(b.answer)+'</p>')+
      '<label class="baseCheck"><input type="checkbox" data-log="read" id="baseRead" '+(hasRead(b)?'checked':'')+'> 标记本节已读</label>'+
      '<h2>在模型中用到它的地方</h2><div class="planPages">'+b.links.map(n=>link(resumeUnit(units[n-1]),'第 '+n+' 章　'+esc(units[n-1].goal)+(done(n)&&!complete(n)?'　· 继续学习':''))).join('')+'</div>'+
      '<div class="move">'+(id>1?basicLink(id-1,'← 上一节 0.'+(id-1)):basicLink(0,'基础目录'))+
      (id<foundations.length?basicLink(id+1,'下一节 0.'+(id+1)+' →','primary'):link('plan','全书精编 →','primary'))+'</div>'+
      '<div class="unitBar">'+basicLink(0,'基础目录 · <span id="baseCount">'+basicsCount()+'</span>')+saveStatus()+'</div></article>';
  }
  async function typeset(page){
    const status=page.querySelector('#mathStatus');
    try{
      await Study.script('assets/basics.js',()=>typeof foundationMath!=='undefined');
      if(!page.isConnected)return;
      for(const eq of page.querySelectorAll('.baseMath'))eq.innerHTML=foundationMath[eq.textContent];
      status.textContent='';
    }catch{
      status.innerHTML='公式暂以 LaTeX 显示。<button type="button">重试加载</button>';
      status.querySelector('button').onclick=()=>typeset(page);
    }
    // A map deep link targets the typeset paragraph. Preserve the lesson
    // hash used for navigation and notes. Ignore stale, unrelated targets.
    if(!page.isConnected||!location.search)return;
    const key=new URLSearchParams(location.search).get('focus');
    const target=key&&document.getElementById(key);
    if(target&&page.contains(target)&&/^(def-|base-(proof|case|quiz)-)/.test(key)){
      target.classList.add('fromMap');
      target.scrollIntoView({block:'start'});
    }
  }

  function write(id,v,el,replace=false){
    const apply=data=>{
      data[id]={v,t:Math.max(Date.now(),(data[id]?.t||0)+1)};
      log=data;
    };
    try{
      if(volatile)throw Error('storage');
      const raw=localStorage.getItem(key);
      const profile=raw===null?{format:'math-llm-study-2',last:0,at:{},finish:{},seen:{},fav:[],log:[],review:{}}:JSON.parse(raw);
      if(profile?.format!=='math-llm-study-2'||!Array.isArray(profile.fav)||!profile.at)throw Error('profile');
      profile.plan=Study.planLog(profile.plan);
      if(!replace&&el.type!=='checkbox'&&profile.plan[id]?.v!==log[id]?.v&&profile.plan[id]?.v!==v){
        log=profile.plan;conflict(el);return;
      }
      apply(profile.plan);
      localStorage.setItem(key,JSON.stringify(profile));
      $('planStatus').textContent='已保存到本机';
    }catch{
      volatile=true;apply(log);
      $('planStatus').textContent='本次修改未能保存，离开前请复制笔记。';
    }
  }
  function conflict(el){
    if(el.dataset.conflict)return;
    el.dataset.conflict='true';
    const box=document.createElement('div');
    box.className='planConflict';box.setAttribute('role','alert');
    box.innerHTML='另一页改过这一栏。本页内容尚未保存，切换前请选择。 <button type="button">载入另一页</button> <button type="button">保留本页</button>';
    el.closest('label').after(box);
    const d=activeUnit(),id=d.n+'-'+el.dataset.log;
    box.onclick=e=>{
      if(e.target.tagName!=='BUTTON')return;
      if(e.target===box.firstElementChild)el.value=log[id]?.v??'';
      else{
        if(!el.reportValidity())return;
        write(id,valueOf(el),el,true);
      }
      delete el.dataset.conflict;box.remove();update(d);
    };
  }
  const valueOf=el=>el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''?null:+el.value):el.value;
  function update(d){
    if(Study.basicRoute(view)){$('baseCount').textContent=basicsCount();return}
    $('unitProgress').value=done(d.n);
    $('unitCount').textContent=$('unitSummary').textContent=summary(d);
    const m=get(d.n,'minutes');
    $('unitBudget').textContent=m==null?'本章建议 '+d.minutes+' 分钟':m>d.minutes?'比计划多用 '+(m-d.minutes)+' 分钟':m===d.minutes?'用时符合计划':'比计划少用 '+(d.minutes-m)+' 分钟';
  }
  function refresh(profile){
    const before=log;load(profile);
    const d=activeUnit();
    for(const el of reading.querySelectorAll('[data-log]')){
      const k=el.dataset.log;
      if(el.type==='checkbox')el.checked=!!get(d.n,k);
      else if(el.dataset.conflict)continue;
      else if(el!==document.activeElement)el.value=get(d.n,k)??'';
      else if(before[d.n+'-'+k]?.v!==get(d.n,k)&&valueOf(el)!==get(d.n,k))conflict(el);
    }
    if(Study.basicRoute(view)){update(d);return}
    for(const [k,index] of [['diagnose',0],['math',d.math],['applied',d.applied]]){
      $('step-'+k).querySelector('.stepBody').innerHTML=work(d,index);
    }
    update(d);
  }
  function mount(){
    if(view==='plan'||view==='chapter-0')return;
    const d=activeUnit(),page=reading.querySelector('.planChapter');
    page.oninput=e=>{
      const el=e.target,k=el.dataset.log;
      if(!k||el.dataset.conflict)return;
      if(k==='minutes'&&!el.validity.valid){
        $('unitBudget').textContent='请输入 0 到 1440 之间的整数';return;
      }
      write(d.n+'-'+k,valueOf(el),el);update(d);
    };
    if(Study.basicRoute(view)){typeset(page);return}
    update(d);
    $('topOfUnit').onclick=()=>{
      const nav=reading.querySelector('.stepMenu');
      nav.scrollIntoView({block:'start'});nav.firstElementChild.focus({preventScroll:true});
    };
    $('copyPlan').onclick=async()=>{
      const target=$('copyNote'),prompt=['第 '+d.n+' 章　'+d.goal,d.project,
        '只完成上述模拟任务。用可在 CPU 运行的最小 Python 示例复算，给出运行命令和一个能发现错误实现的边界测试。逐项列出指标、计算值、门槛与结论。区分题设数据、实际运行结果和缺失证据，不虚构实测。最后写明是否放行及下一项验证。'].join('\n\n');
      try{await navigator.clipboard.writeText(prompt);target.textContent='已复制题面，不含参考答案'}
      catch{
        const box=document.createElement('textarea');
        box.readOnly=true;box.value=prompt;box.setAttribute('aria-label','手动复制精简任务');
        target.textContent='请手动复制';target.append(box);box.focus();box.select();
      }
    };
    for(const el of page.querySelectorAll('[data-kind]'))el.ontoggle=()=>reveal(el,d.n);
    page.onclick=e=>{
      const a=e.target.closest('a');
      if(a?.closest('.stepMenu')&&a.hash===location.hash){focus();return}
      const step=a?.closest('.unitLesson,.planStep');
      if(!step||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
      // Back returns to the exercise that was opened, even after a previous direct link.
      try{history.replaceState(history.state,'','#unit-'+d.n+'-'+step.id.slice(5))}catch{}
    };
  }
  function focus(){
    if(Study.basicRoute(view))return;
    const k=view.split('-').slice(2).join('-');
    if(!k)return;
    const el=$('step-'+k);
    el.focus({preventScroll:true});el.scrollIntoView({block:'start'});
  }
  const render=route=>route==='chapter-0'?basicMenu():Study.basicRoute(route)?basicPage(foundations[+route.split('-')[2]-1]):route==='plan'?overview():chapterPage(units[+route.split('-')[1]-1]);
  return {load,refresh,banner,home,chapter,back,render,mount,focus,index,prep,prereqs};
})();
