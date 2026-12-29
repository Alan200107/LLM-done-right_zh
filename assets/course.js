'use strict';
// The same IDs are used in the URL, recommendation queue, answers and backup.
const Course=(()=>{
  const esc=Study.esc;
  const tabs={today:'今日学习',bank:'算法题库',jobs:'企业实战',mock:'模拟面试',drills:'我的复习'};
  const stages=['入章诊断','概念辨析','手算预测','数学推导','比较与反例','代码审查','实验排错','企业实战','模拟面试'];
  const ratings=['未自评','还不会','看提示会','独立完成','能举一反三'];
  const intervals=[0,1,3,7,30];
  const portfolios=[
    ['训练一个小型语言模型','交付可复现的训练、解码和性能对照报告。',[1,2,3,4,5,6,7,8,9,10,13,14,22,26,27,28]],
    ['评估知识库问答的可信度','交付证据替换实验、错误归因和版本评审。',[11,12,15,16,17,23,24,25]],
    ['微调并对齐领域模型','交付数据规范、训练配置和偏好评测报告。',[18,19,20,21]]
  ];
  const idFor=(n,k)=>'work-'+n+'-'+k;
  const lesson=n=>problems[n-1];
  const title=(n,k)=>k===0?lesson(n).title:k<7?lesson(n).tasks[k-1][0]:k===7?lesson(n).title:lesson(n).interview[0][0];
  const rows=problems.flatMap((c,i)=>stages.map((type,k)=>{
    const detail=k===0?c.quiz.map(x=>x[0]):k===7?[c.project.brief,c.project.review[0]]:k===8?c.interview.map(x=>x[0]):[c.tasks[k-1][2]];
    const n=i+1,t=title(n,k);
    return {id:idFor(n,k),n,k,t,search:[t,type,catalog[i].name,c.title,...detail].join(' ').toLowerCase()};
  }));
  const map=new Map(rows.map(r=>[r.id,r]));
  const index=rows.map(r=>({n:r.n,type:stages[r.k],title:r.t,dest:r.id,meta:r.search}));
  let records={items:{}},volatile=false;
  const rec=id=>records.items[id]||{};
  const rank=id=>rec(id).log?.at(-1)?.[1]||0;
  const due=id=>rec(id).at>0&&rec(id).at<=Date.now();
  // A future plan must not bring last week's hidden answers back into the new attempt.
  const cycle=t=>Math.max(t.cycle||0,t.at>0&&t.at<=Date.now()?t.at:0);
  const latest=(t,k)=>(t[k+'At']||0)>=cycle(t)?t[k]:undefined;
  const hasDraft=t=>t.pending?.some(x=>x>=0)||t.draft||t.more||t.note;
  const checked=id=>!!rank(id)||(map.get(id)?.k===0&&rec(id).answers?.length===3);
  const date=t=>new Date(t).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});
  const current=()=>map.get(view);
  const tags=(r)=>[rec(r.id).star?'★':'',due(r.id)?'到期':view==='drills'&&rec(r.id).at?date(rec(r.id).at):'',rec(r.id).pending?'待提交':rank(r.id)?ratings[rank(r.id)]:checked(r.id)?'已诊断':hasDraft(rec(r.id))?'有草稿':''].filter(Boolean).join(' · ');
  function codeBlock(source){
    // Keep real newlines for copying. Wrapped continuations share their source line's number.
    const lines=source.trim().split('\n').map(line=>'<span class="codeLine">'+esc(line)+'</span>').join('\n');
    return '<div class="codeView"><button type="button" data-act="wrap">按原行显示</button><pre tabindex="0"><code>'+lines+'</code></pre></div>';
  }
  const fmt=s=>s.split('```').map((x,i)=>i%2?codeBlock(x):'<span class="written">'+esc(x.trim())+'</span>').join('');
  const steps=a=>'<ol class="steps">'+a.map(t=>'<li>'+fmt(t)+'</li>').join('')+'</ol>';
  const route=(id,label,cls='')=>'<a class="'+cls+'" href="#'+id+'">'+label+'</a>';
  const jump=(n,k,...a)=>route(idFor(n,k),...a);
  const box=(title,body,cls='')=>'<section class="box '+cls+'"><h2>'+title+'</h2>'+body+'</section>';
  const control=(action,t,cls='outline')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+t+'</button>';
  const links=()=>Object.entries(tabs).map(([k,t])=>route(k,t,'all')).join('');
  function load(raw){if(!volatile)records=Study.training(raw.training)}
  function status(s){
    const el=$('training-status');
    if(el)el.textContent=volatile?'未能写入本机。请先复制草稿，离开页面会丢失本轮改动。':s;
  }
  // Only change the edited practice fields on a fresh snapshot, never the book cursor.
  function save(patch={},visit=false){
    const id=view;
    if(!current())return;
    const apply=old=>({...old,...(typeof patch==='function'?patch(old||{}):patch),time:Date.now()});
    try{
      if(volatile)throw Error('storage');
      const raw=localStorage.getItem(key);
      const profile=raw===null?{format:'math-llm-study-2',last:0,at:{},finish:{},seen:{},fav:[],log:[],review:{}}:JSON.parse(raw);
      if(profile?.format!=='math-llm-study-2'||!Array.isArray(profile.fav)||!profile.at)throw Error('profile');
      const next=Study.training(profile.training);
      next.last=id;
      if(!visit)next.items[id]=apply(next.items[id]);
      profile.training=next;
      if(!visit||records.last!==id||raw===null)localStorage.setItem(key,JSON.stringify(profile));
      records=next;
    }catch{
      volatile=true;records.last=id;
      if(!visit)records.items[id]=apply(rec(id));
    }
    const t=rec(id);
    status(visit?(t.pending?'已恢复未提交的选择':due(id)?'本次已到期，旧作答已折叠。':hasDraft(t)?'已恢复本机记录':''):'已保存在本机');
  }
  function remote(raw){
    if(volatile)return;
    const before=rec(view);
    load(raw);
    if(JSON.stringify(before)===JSON.stringify(rec(view)))return;
    const active=document.activeElement;
    if(reading.contains(active)&&active.matches('textarea[data-field]')){
      // Don't interrupt an IME composition, selection, or the phone's on-screen keyboard.
      const item=rec(view),star=reading.querySelector('.star');
      star.setAttribute('aria-pressed',String(!!item.star));star.textContent=item.star?'★ 已收藏':'☆ 收藏';
      for(const el of reading.querySelectorAll('textarea[data-field]')){
        const field=el.dataset.field;
        if(el!==active&&latest(before,field)!==latest(item,field)){
          el.value=latest(item,field)||'';
          el.previousElementSibling.textContent='已同步另一标签页';
        }
      }
      syncChecks();updateGrade();
      reading.querySelector('.sheet .kicker').textContent=stages[current().k]+(due(view)?'　·　已到期':'');
      if(latest(before,active.dataset.field)!==latest(item,active.dataset.field)){
        status('另一标签页修改了此栏。请先复制当前内容，刷新后核对。');
        active.previousElementSibling.textContent='此栏在另一页有新版本';
      }
      return;
    }
    draw(false);
  }
  const problemLink=r=>route(r.id,'<small>'+num(r.n)+' · '+stages[r.k]+'</small><b>'+esc(r.t)+'</b><span>'+tags(r)+' ↗</span>','problemLink');
  function list(items,empty='没有符合条件的题目。'){
    return items.length?'<div class="problemList">'+items.map(problemLink).join('')+'</div>':'<p class="empty">'+empty+'</p>';
  }
  const byTime=(a,b)=>rec(b.id).time-rec(a.id).time;
  const overdue=()=>rows.filter(r=>due(r.id)).sort((a,b)=>rec(a.id).at-rec(b.id).at);
  function banner(n){
    return jump(n,0,'<small>算法实战　·　先做 3 道诊断题</small><b>'+esc(lesson(n).title)+'</b>'+arrow,'continue');
  }
  const drillLink=(scope,label)=>'<a href="#drills" data-scope="'+scope+'">'+label+'</a>';
  let drillScope;
  // An explicit shortcut takes priority over filters left from browsing the list.
  if(document.addEventListener)document.addEventListener('click',e=>{
    const link=e.target.closest?.('a[data-scope]');
    if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)drillScope=link.dataset.scope;
  });
  function mine(){
    return head('算法训练','drills','我的复习')+'<p>已自评 '+rows.filter(r=>rank(r.id)).length+' 项，'+
      drillLink(2,'训练收藏 '+rows.filter(r=>rec(r.id).star).length+' 项')+'，'+drillLink(0,'已到期 '+overdue().length+' 项')+'。'+route('today','继续训练 →')+'</p>';
  }
  function nextStep(){
    const last=map.get(records.last);
    if(!last)return rows[0];
    if(!checked(last.id)||rec(last.id).pending)return last;
    if(last.k===0){
      const k=weak(last.n).find(k=>!rank(idFor(last.n,k)));
      if(k)return map.get(idFor(last.n,k));
    }
    return rows.find(r=>r.n===last.n&&!checked(r.id))||rows.find(r=>r.n>last.n&&!checked(r.id))||rows.find(r=>!checked(r.id))||last;
  }
  function weak(n){
    const picks=rec(idFor(n,0)).answers;
    return picks?[...new Set(lesson(n).quiz.filter((q,i)=>q[2]!==picks[i]).map(q=>q[4]))]:[];
  }
  function overview(){
    const dueNow=overdue(),next=dueNow[0]||nextStep(),{n,k}=next;
    const last=map.get(records.last),c=lesson(n);
    return '<div class="dash"><div>'+heading('大语言模型的数学原理　/　算法岗位训练','今日学习','')+'</div>'+
      '<div class="tally">'+[['已练习',rows.filter(r=>rank(r.id)).length],['已自评项目',rows.filter(r=>r.k===7&&rank(r.id)).length],['今日到期',dueNow.length]].map(([l,v])=>'<div><b>'+v+'</b><small>'+l+'</small></div>').join('')+'</div></div>'+
      '<section class="focusPanel"><div class="eyebrow">'+(dueNow.length?'到期复习':'下一步')+'　/　第 '+num(n)+' 章　·　'+stages[k]+'</div><h2>'+esc(next.t)+'</h2><p>'+esc(k>0&&k<7?catalog[n-1].name+'。先预测结果，按需打开提示，再核对推导。':c.brief)+'</p><div class="workLinks">'+route(next.id,(k===0?'开始 3 题诊断':dueNow.length?'开始复习':'继续练习')+'　→','primary')+jump(n,7,'查看企业任务')+route('chapter-'+n,'原数学教材')+'</div></section>'+
      (last&&last!==next?route(last.id,'<small>上次打开 · '+num(last.n)+' '+stages[last.k]+'</small>　'+esc(last.t)+' ↗','lastTask'):'')+
      resume()+
      '<nav class="fast">'+[['bank','算法题库','168 组主问题与变式'],['jobs','企业实战','28 项任务 · 3 个项目'],['mock','模拟面试','逐轮追问与反馈'],['drills','我的复习','错题、收藏与计划']].map(([id,t,d])=>route(id,'<b>'+t+' ↗</b><small>'+d+'</small>')).join('')+'</nav>'+
      (dueNow.length?'<div class="heading"><h2>到期复习</h2>'+drillLink(0,'查看全部 →')+'</div>'+list(dueNow.slice(0,3)):'')+
      head('按章训练','routes','数学教材与先修关系')+
      '<p class="subline">先独立判断，再用 Codex 实现与验证。训练和原教材分别记录进度。</p>'+
      groups.map(([a,b,t],i)=>'<h3 class="partTitle">'+num(i+1)+'　'+t+'</h3>'+
        problems.slice(a-1,b).map((l,j)=>{const m=a+j;
          const count=stages.filter((_,k)=>checked(idFor(m,k))).length;
          return '<div class="unitRow">'+jump(m,0,'<small>'+num(m)+'</small><span><b>'+esc(l.title)+'</b><small>'+esc(C[m].name)+'</small></span>')+'<small>'+count+' / 9</small>'+jump(m,7,'实战 ↗')+'</div>';
        }).join('')).join('')+
      head('阅读与备份')+readTo('backup','导出或合并阅读、练习与复习记录 →');
  }
  const notes={
    bank:'每题都可以分两次取提示，核对分步解析后再挑战变式。也可以继续做原教材的 336 道自测。',
    jobs:'选一条项目路线，先预判，再让 Codex 实现。亲自核对结果、回答评审追问，最后导出报告。案例与业务指标均为教学模拟。',
    mock:'每章三轮。先口述判断依据，再展开回答要点。记录容易被追问的假设。',
    drills:'按本机日历复习。自评后安排下一轮，重做时先隐藏旧答案。'
  };
  function skills(){
    return stages.slice(1).map((label,i)=>{
      const pool=rows.filter(r=>r.k===i+1),good=pool.filter(r=>rank(r.id)>=3),low=pool.filter(r=>rank(r.id)>0&&rank(r.id)<3);
      const rest=pool.length-good.length-low.length;
      const target=low[0]||pool.find(r=>!rank(r.id));
      return '<div class="skill"><b>'+label+'</b><progress aria-label="'+label+'可独立完成的章数" max="28" value="'+good.length+'"></progress>'+
        '<small>独立 '+good.length+'　再练 '+low.length+'　未评 '+rest+'</small>'+
        (target?route(target.id,(low.length?'重练':'试做')+'第 '+target.n+' 章 →'):'')+'</div>';
    }).join('');
  }
  function directory(){
    const bank=view==='bank',review=view==='drills';
    const pools=bank?['全部题型',...stages.slice(1,7)]:review?['到期','需要再练','收藏','已计划','有草稿','全部记录']:['全部项目',...portfolios.map(p=>p[0])];
    return heading('算法岗位训练　/　'+route('today','今日学习'),tabs[view],notes[view])+
      (view==='jobs'?'<div class="portfolio">'+portfolios.map(([t,d,ns],i)=>'<button data-pick="'+(i+1)+'"><small>项目 '+num(i+1)+' · '+ns.length+' 章</small><b>'+t+'</b><span>'+d+'</span></button>').join('')+'</div>':'')+
      (review?'<div class="workLinks">'+route('bookmarks','原教材收藏与到期复习 ↗')+readTo('backup','导入与导出')+'</div>'+
        reveal('分项自评 · 哪类题还需要练？','<p>只统计最近一次自评。进度条显示各类训练中能独立完成或举一反三的章数，未自评单列。</p><div id="skills">'+skills()+'</div>'):
        bank?'<div class="workLinks">'+route('quiz','原教材自测 →')+route('questions','概念例解 →')+'</div>':'')+
      '<div class="selectors"><select id="scope" aria-label="筛选练习">'+pools.map((p,i)=>'<option value="'+i+'">'+p+'</option>').join('')+'</select>'+
      '<select id="pickChapter" aria-label="按章节筛选"><option value="0">全部章节</option>'+catalog.map(c=>'<option value="'+c.n+'">'+num(c.n)+' '+esc(c.name)+'</option>').join('')+'</select><input type="search" id="kw" aria-label="搜索训练" placeholder="搜索题目或章节…"></div>'+
      '<div role="status" id="matchCount"></div><div id="entries"></div>';
  }
  // Retain explicit choices even when the browser blocks sessionStorage.
  const selectedFilters=new Map();
  function showMatches(){
    const s=Number($('scope').value),n=Number($('pickChapter').value),terms=$('kw').value.trim().toLowerCase().split(/\s+/);
    const items=rows.filter(r=>{
      if(n&&n!==r.n||!terms.every(t=>r.search.includes(t)))return false;
      if(view==='bank')return s?s===r.k:r.k>=1&&r.k<=6;
      if(view==='drills'){
        const t=rec(r.id),v=rank(r.id);
        const wrong=r.k===0&&weak(r.n).some(k=>rank(idFor(r.n,k))<3);
        return [due(r.id),wrong||v>0&&v<3,t.star,t.at,hasDraft(t),t.time][s];
      }
      return (view==='jobs'?r.k===7:r.k===8)&&(!s||portfolios[s-1]?.[2].includes(r.n));
    });
    if(view==='drills')items.sort(s===0||s===3?(a,b)=>rec(a.id).at-rec(b.id).at:byTime);
    const count=items.length+' 项　·　'+items.filter(r=>checked(r.id)).length+' 项已提交或自评';
    const html=list(items,view==='drills'?'当前筛选没有记录。做题后可以收藏，或在解析末尾自评并安排复习。':'试试切换章节或清除搜索。');
    if($('matchCount').textContent!==count)$('matchCount').textContent=count;
    if($('entries').innerHTML!==html)$('entries').innerHTML=html;
  }
  function refreshDirectory(raw,newDay){
    const before=records.items;
    load(raw);
    if(!newDay&&JSON.stringify(before)===JSON.stringify(records.items))return;
    if(view==='drills'){
      if(!selectedFilters.has(view))$('scope').value=overdue().length?'0':'5';
      const html=skills();
      if($('skills').innerHTML!==html)$('skills').innerHTML=html;
    }
    showMatches();
  }
  function filters(){
    const storeKey=key+'.train.'+view,controls=['scope','pickChapter','kw'].map($);
    if(!selectedFilters.has(view))try{
      const prev=JSON.parse(sessionStorage.getItem(storeKey));
      if(Array.isArray(prev)&&prev.length===3)selectedFilters.set(view,prev);
    }catch{}
    const shortcut=view==='drills'&&drillScope!==undefined;
    if(shortcut){
      controls[0].value=drillScope;controls[1].value='0';controls[2].value='';drillScope=undefined;
    }else if(selectedFilters.has(view)){
      controls.forEach((el,i)=>el.value=selectedFilters.get(view)[i]);
    }else if(view==='drills'&&!overdue().length)$('scope').value='5';
    function show(){
      const values=controls.map(x=>x.value);
      selectedFilters.set(view,values);
      try{sessionStorage.setItem(storeKey,JSON.stringify(values))}catch{}
      // A previous jump is meaningful only for the list it was made from.
      const cursor=history.state?.workList;
      if(cursor?.view===view&&values.some((v,i)=>v!==cursor.filters[i])){
        try{history.replaceState({...history.state,workList:null},'')}catch{}
      }
      showMatches();
    }
    controls.forEach(el=>el.oninput=()=>show());
    for(const b of reading.querySelectorAll('[data-pick]'))b.onclick=()=>{controls[0].value=b.dataset.pick;controls[1].value='0';controls[2].value='';show()};
    if(shortcut)show();else showMatches();
  }
  // A textarea may print only its visible rows. Mirror the current attempt as
  // plain text for pagination, never old fields that are hidden during review.
  document.defaultView?.addEventListener('beforeprint',()=>{
    for(const field of document.querySelectorAll('.sheet .draft textarea')){
      const copy=field.parentElement.querySelector('.printDraft')||document.createElement('span');
      copy.className='printDraft';
      copy.textContent=field.value;
      field.after(copy);
    }
  });
  document.defaultView?.addEventListener('afterprint',()=>{
    for(const copy of document.querySelectorAll('.sheet .printDraft'))copy.remove();
  });
  function draft(label,placeholder,k='draft'){
    const t=rec(view),value=latest(t,k),old=value===undefined&&t[k];
    return '<label class="draft">'+label+'<small class="saveHint"></small><textarea maxlength="6000" data-field="'+k+'" placeholder="'+esc(placeholder)+'">'+esc(value||'')+'</textarea></label>'+
      (old?reveal('上次作答 · '+label,'<p class="written">'+esc(old)+'</p>','previous'):'');
  }
  function reveal(label,body,cls=''){
    return '<details class="reveal '+cls+'"><summary>'+label+'</summary><div>'+body+'</div></details>';
  }
  function quizFeedback(n){
    const q=lesson(n).quiz,picks=rec(idFor(n,0)).answers;
    if(!picks?.length)return '';
    const score=q.filter((v,i)=>v[2]===picks[i]).length,ks=weak(n);
    return '<h2>答对 '+score+' / 3</h2><p>'+(ks.length?'根据错题，建议先练以下几项。':'基础判断已通过。可以直接试代码审查，或从概念开始。')+'</p>'+
      '<div class="workLinks">'+(ks.length?ks:[5,1]).map((k,i)=>jump(n,k,stages[k]+' →',i?'':'primary')).join('')+'</div>'+
      q.map((v,i)=>'<div class="explanation"><b>'+num(i+1)+'　'+(v[2]===picks[i]?'答对了':'再想一想')+'</b><p>'+esc(v[0])+'</p><p>你选了「'+esc(v[1][picks[i]]||'未作答')+'」　正确选项为「'+esc(v[1][v[2]])+'」</p><p>'+esc(v[3])+'</p>'+jump(n,v[4],'去练习 · '+esc(title(n,v[4]))+' →')+'</div>').join('');
  }
  function quiz(n,c){
    const pending=rec(view).pending;
    return '<p class="scenario">'+esc(c.brief)+'</p><form id="diagnose">'+c.quiz.map(([t,options],i)=>
      '<fieldset><legend><small>'+num(i+1)+'</small>'+esc(t)+'</legend>'+options.map((x,j)=>
        '<label><input type="radio" name="q'+i+'" value="'+j+'" '+(pending?.[i]===j?'checked ':'')+'required><span>'+esc(x)+'</span></label>').join('')+'</fieldset>').join('')+
      '<small id="pendingCount" role="status"></small><button class="primary">提交诊断并查看解析</button></form><div id="feedbackBox" tabindex="-1">'+
      (rec(view).answers?reveal('上次诊断与推荐练习',quizFeedback(n)):'')+'</div>'+
      head('本章训练','chapter-'+n,'原数学教材')+list(rows.filter(r=>r.n===n&&r.k>0));
  }
  function references(n,section){
    const c=C[n],i=section-1;
    return '<div class="workLinks sources">'+readTo('c'+n+'p'+c.starts[i],esc(c.labs[i][0])+' '+esc(c.labs[i][1])+' ↗')+
      readTo('review-'+c.eg[i][0],'看例解')+readTo('lab'+n,'动手验算')+'</div>';
  }
  function exercise(n,k,c){
    const [,section,q,h1,h2,solution,trap,alt,extra]=c.tasks[k-1];
    return '<div class="questionBody">'+fmt(q)+'</div>'+draft('我的作答','先写判断、关键计算和一个能推翻它的测试。也可以先在纸上推导。')+
      reveal('提示 1　从哪里入手',fmt(h1))+reveal('提示 2　关键步骤',fmt(h2))+
      references(n,section)+
      reveal('查看分步解析',steps(solution)+'<div class="pitfall"><b>误区与适用边界</b>'+fmt(trap)+'</div>','answer')+
      box('换一个条件',fmt(alt)+draft('我的预测','哪些量会变？原结论还成立吗？','more')+
      reveal('核对变式答案',fmt(extra),'answer'),'variant')+
      reveal('让 Codex 做一次独立验证',fmt('把题面和自己的预期结果分别保存。可以先让 Codex 构造一个最小样例，再比较你的预测。')+control('copy','复制验证任务'))+
      grading();
  }
  function project(p){
    const checks=latest(rec(view),'checks')||[];
    return '<small class="sim">教学模拟 · 请把实际测量和题设数据分开</small><div class="questionBody">'+fmt(p.brief)+'</div>'+
      box('需要交付什么',steps(p.steps))+
      draft('运行前的预判','哪些结果会支持你的判断？什么情况下一定不能发布？')+
      box('委托 Codex 实现','<p>复制题面、交付要求和下方指令到编程环境。验收清单和参考答案留给你独立核对。本站不执行代码。</p><div class="promptText">'+esc(p.prompt)+'</div>'+control('copy','复制完整任务','primary'))+
      draft('实验记录','环境和复现命令、对照组、实际指标、失败样本和原因。未测量请写明。','more')+
      reveal('展开验收清单 · 含预期结果','<div id="checks">'+p.checks.map((s,i)=>'<label><input type="checkbox" data-check="'+i+'" '+(checks[i]?'checked':'')+'><span>'+esc(s)+'</span></label>').join('')+'</div><small id="countChecks"></small>')+
      reveal('评审追问 · 做完原任务再展开',fmt(p.review[0])+
        reveal('提示 · 从哪里查起',fmt(p.review[1]))+reveal('核对评审思路',fmt(p.review[2]),'answer'))+
      draft('决策与边界','先说明原任务的决策，再回答追问。哪些证据会让你改变决定？','note')+
      control('download','导出我的实战报告 .md')+
      reveal('对照参考报告与决策理由',steps(p.solution),'answer')+grading();
  }
  function interview(c){
    const fields=['draft','more','note'],t=rec(view);
    const round=Math.max(latest(t,'round')||0,fields.findLastIndex(k=>latest(t,k)));
    return '<p class="scenario">先用一分钟口述，再记录要点。后两轮会追问你的假设和证据。</p>'+
      c.interview.map(([q,a],i)=>'<section class="round" '+(i>round?'hidden':'')+' id="round'+i+'"><small>第 '+(i+1)+' 轮 / 3</small><h2>'+esc(q)+'</h2>'+
        draft('我的回答','结论、理由、例子和边界条件',fields[i])+reveal('查看回答要点',fmt(a),'answer')+
        (i<2?(i<round?'':control('round'+(i+1),'继续追问 →','primary')):grading())+'</section>').join('');
  }
  function grading(){
    return '<section class="grade"><h2>这次能独立完成吗？</h2><p>对照解析后自评。选择后，按本机日期安排下一次复习。</p><div class="ratings">'+
      ratings.slice(1).map((t,i)=>control('rate'+(i+1),t+'<small>'+intervals[i+1]+' 天后</small>')).join('')+
      '</div><div id="grading" aria-live="polite"></div></section>';
  }
  function updateGrade(){
    if(!$('grading'))return;
    const {log=[],at}=rec(view);
    for(const b of reading.querySelectorAll('.ratings [data-act]')){
      b.setAttribute('aria-pressed',String(!!at&&!due(view)&&b.dataset.act==='rate'+rank(view)));
    }
    $('grading').innerHTML=(at?'<p>'+(due(view)?'本次已到期':'下次复习 · '+date(at))+'　'+control('cancel','取消计划','plain')+'</p>':'')+
      (log.length?reveal('自评记录 · 最近 '+log.length+' 次',log.slice().reverse().map(([t,g])=>'<p>'+new Date(t).toLocaleString('zh-CN')+'　'+ratings[g]+'</p>').join('')):'');
  }
  function work({id,n,k}){
    const c=lesson(n),r=rec(id),b=C[n];
    const label=k===0||k===7?c.title:k===8?'面试 · '+b.name:c.tasks[k-1][0];
    const back=k===7?'jobs':k===8?'mock':k===0?'today':'bank';
    const next=k<8?jump(n,k+1,stages[k+1]+' →','primary'):n<28?jump(n+1,0,'下一章诊断 →','primary'):route('today','回到今日学习','primary');
    return '<div class="breadcrumb">'+route(back,tabs[back])+' / '+route('chapter-'+n,'第 '+num(n)+' 章　'+esc(b.name))+
      '<button data-act="star" class="star" aria-pressed="'+!!r.star+'">'+(r.star?'★ 已收藏':'☆ 收藏')+'</button></div>'+
      '<nav class="stageNav" aria-label="本章训练步骤">'+stages.map((t,i)=>jump(n,i,(checked(idFor(n,i))?'✓ ':i>0&&i<7?'ABCDEF'[i-1]+' ':'')+t,i===k?'current':'')).join('')+'</nav>'+
      '<div class="sheet"><div class="kicker">'+stages[k]+(due(id)?'　·　已到期':'')+'</div><h1>'+esc(label)+'</h1>'+
      '<small id="training-status" role="status"></small>'+
      (k===0?quiz(n,c):k===7?project(c.project):k===8?interview(c):exercise(n,k,c))+
      '<div class="move">'+(k>0?jump(n,k-1,'← '+stages[k-1]):route('today','返回今日学习'))+next+'</div>'+
      '<div class="workLinks">'+route('chapter-'+n,'本章目录')+readTo('c'+n+'p1','完整推导')+readTo('c'+n+'p'+b.q,'原有 12 道习题')+route('drills','复习与收藏')+'</div>'+
      reveal('读原论文 · 找到依据',b.ref.map(([pid,ask,,,p,loc])=>'<div class="source">'+readTo('review-'+pid,esc(ask)+' ↗')+'<small>'+esc(loc)+'</small></div>').join(''))+'</div>';
  }
  function render(v){
    return '<div class="course">'+(Study.isWork(v)?work(map.get(v)):v==='today'?overview():directory())+'</div>';
  }
  function promptFor({n,k}){
    const c=lesson(n);
    return k===7?['模拟任务',c.project.brief,...c.project.steps,c.project.prompt,
      '请独立推导预期或构造参考实现，记录复现命令、边界测试和失败样例。区分题设、计算结果、实测与待验证项，只使用题设或合成数据。'].join('\n\n'):
      ['请独立验证下面的问题。先写出前提、手算预期和可证伪条件，再用最小可运行示例、边界输入与反例交叉核对。避免仅用同一实现做期望值。报告复现命令和实际运行结果，未执行的明确标注。',c.tasks[k-1][2],c.tasks[k-1][7]].join('\n\n');
  }
  function report(n){
    const c=lesson(n),p=c.project,t=rec(idFor(n,7));
    const r=Object.fromEntries(['draft','more','note','checks'].map(k=>[k,latest(t,k)]));
    const md=['# 第 '+n+' 章 · '+c.title,'## 模拟任务',p.brief,'## 预判',r.draft||'未填写','## 实验记录',r.more||'未测量','## 逐项验收',
      '以下含题设参考值，勾选仅表示已自行核对。实测数据见实验记录。',
      p.checks.map((x,i)=>'- ['+(r.checks?.[i]?'x':' ')+'] '+x).join('\n'),'## 评审追问',p.review[0],'## 决策与边界',r.note||'未填写'].join('\n\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown;charset=utf-8'}));
    a.download='LLM-实战报告-'+num(n)+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  function countPicks(){
    const el=$('pendingCount');
    if(!el)return;
    const count=rec(view).pending?.filter(x=>x>=0).length||0;
    el.textContent=count?'已选 '+count+' / 3　·　'+(volatile?'仅在本页暂存':'已保存，待提交'):'';
  }
  function syncChecks(){
    const checks=latest(rec(view),'checks')||[];
    for(const el of reading.querySelectorAll('[data-check]'))el.checked=!!checks[Number(el.dataset.check)];
    countChecks();
  }
  function countChecks(){
    if($('countChecks'))$('countChecks').textContent='已核验 '+reading.querySelectorAll('[data-check]:checked').length+' / 4';
  }
  async function handleClick(e){
    const b=e.target.closest('[data-act]'),r=current();if(!b||!r)return;
    const act=b.dataset.act,t=rec(r.id);
    if(act==='wrap'){
      const linear=b.parentElement.classList.toggle('linear');
      b.textContent=linear?'恢复自动换行':'按原行显示';
    }else if(act==='star'){
      b.setAttribute('aria-pressed',String(!t.star));b.textContent=t.star?'☆ 收藏':'★ 已收藏';save({star:!t.star});
    }else if(act==='download')report(r.n);
    else if(act==='copy'){
      const s=promptFor(r);
      try{await navigator.clipboard.writeText(s);b.textContent='已复制任务 ✓'}
      catch{
        const el=document.createElement('textarea');
        el.value=s;el.readOnly=true;el.setAttribute('aria-label','复制任务文本');
        b.replaceWith(el);el.focus();el.select();status('请手动复制选中的文字。');
      }
    }else if(act.startsWith('round')){
      save(t=>({round:Math.max(+act.slice(-1),latest(t,'round')||0),roundAt:Date.now(),cycle:cycle(t)}));
      $(act).hidden=false;$(act).scrollIntoView({block:'start'});$(act).querySelector('textarea').focus({preventScroll:true});b.hidden=true;
    }else if(act==='cancel'){
      const expired=due(r.id);
      // On an untouched due task, at may still be the only record of this round.
      save(item=>({at:0,cycle:cycle(item)}));
      if(expired)draw(false);
      else updateGrade();
      status('已取消复习计划，自评记录已保留。');
    }else if(act.startsWith('rate')){
      const g=+act.slice(-1),now=Date.now(),d=new Date(now);
      d.setDate(d.getDate()+intervals[g]);d.setHours(0,0,0,0);
      save(item=>{
        const log=[...item.log||[]];
        // Only replace a rating made on this page in the same session and calendar day.
        const last=log.at(-1)?.[0];
        if(last&&last===Number(b.parentElement.dataset.rated)&&new Date(last).toDateString()===new Date(now).toDateString())log.pop();
        log.push([now,g]);
        return {cycle:cycle(item),log:log.slice(-30),at:d.getTime()};
      });
      b.parentElement.dataset.rated=String(now);
      updateGrade();
      const tab=reading.querySelector('.stageNav .current');tab.textContent='✓ '+stages[r.k];
      reading.querySelector('.sheet .kicker').textContent=stages[r.k];
    }
  }
  function mount(){
    if($('scope')){filters();return}
    if(!current())return;
    const {n,k}=current(),shell=reading.querySelector('.course');
    save({},true);countChecks();countPicks();updateGrade();
    shell.onclick=handleClick;
    shell.oninput=e=>{
      const el=e.target;
      if(el.dataset.field){
        save(t=>({[el.dataset.field]:el.value,[el.dataset.field+'At']:Date.now(),cycle:cycle(t)}));
        const hint=el.parentElement?.querySelector('.saveHint');
        if(hint)hint.textContent=volatile?'保存失败，请先复制':'已保存在本机';
      }else if(el.hasAttribute('data-check')){
        save(t=>{
          const checks=Array.from({length:4},(_,i)=>!!latest(t,'checks')?.[i]);
          checks[Number(el.dataset.check)]=el.checked;
          return {checks,checksAt:Date.now(),cycle:cycle(t)};
        });
        syncChecks();
      }else if(k===0&&el.type==='radio'){
        save(t=>{
          const pending=t.pending?[...t.pending]:[0,1,2].map(i=>Number(el.form.elements['q'+i].value||-1));
          pending[Number(el.name.slice(1))]=Number(el.value);
          return {pending,pendingAt:Date.now()};
        });
        countPicks();
        if(rec(view).answers)$('feedbackBox').innerHTML=reveal('上次诊断与推荐练习',quizFeedback(n));
      }
    };
    if(k===0)$('diagnose').onsubmit=e=>{
      e.preventDefault();
      const data=new FormData(e.target);
      save({answers:[0,1,2].map(i=>Number(data.get('q'+i))),pending:undefined,pendingAt:undefined});
      countPicks();
      $('feedbackBox').innerHTML=quizFeedback(n);$('feedbackBox').focus();$('feedbackBox').scrollIntoView({block:'start'});
      reading.querySelector('.stageNav .current').textContent='✓ 入章诊断';
    };
    const nav=reading.querySelector('.stageNav'),active=nav.querySelector('.current');
    nav.scrollLeft=active.offsetLeft-(nav.clientWidth-active.offsetWidth)/2;
    // Also handles taps in WebKit where the summary may not receive focus.
    shell.addEventListener?.('click',e=>{
      const title=e.target.closest('details.reveal > summary');
      if(!title||typeof requestAnimationFrame!=='function')return;
      requestAnimationFrame(()=>{
        if(!title.isConnected||!title.parentElement.open)return;
        const top=title.getBoundingClientRect().top;
        if(top>innerHeight*.58||top<document.querySelector('.top').offsetHeight)title.scrollIntoView({block:'start'});
      });
    });
  }
  return {sideLinks:links,banner,mine,load,remote,refreshDirectory,render,mount,index};
})();
