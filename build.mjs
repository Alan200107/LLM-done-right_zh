import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
import {compileCards} from './scripts/map-cards.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=f=>readFileSync(f,'utf8');
const check=process.argv.includes('--check');
const out=new Map();
const groups=[[1,4,"概率、信息与表示"],[5,8,"Transformer 的数学结构"],[9,13,"预训练、泛化与规模律"],[14,17,"表达能力与上下文学习"],[18,21,"微调、偏好与策略优化"],[22,25,"生成、推理与统计评估"],[26,28,"训练与推理系统"]];
const pad=n=>String(n).padStart(2,'0');
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const chapters=Array.from({length:28},(_,i)=>{
  const file='chapters/'+pad(i+1)+'.js',src=read(file).trim();
  assert(src.startsWith('book.push(')&&src.endsWith(');'),file);
  const c=JSON.parse(src.slice(10,-2));
  assert.equal(c.n,i+1,file);
  return c;
});
const text=s=>s.replace(/<math\b[^]*?<annotation\b[^>]*>([^]*?)<\/annotation>[^]*?<\/math>/gi,' $1 ')
  .replace(/<[^>]+>/g,' ').replace(/&(amp|lt|gt|quot|nbsp|#39);/g,(_,name)=>({amp:'&',lt:'<',gt:'>',quot:'"',nbsp:' ','#39':"'"}[name]))
  .replace(/\s+/g,' ').trim();
const valid=(n,p)=>Number.isInteger(p)&&p>0&&p<=chapters[n-1]?.ps.length;
const all=new Set(),targets=new Set(),links=new Set();
function unique(ids,id,label){
  assert(id&&!ids.has(id),label+' 重复或空 ID '+id);
  ids.add(id);
}
function external(url,label){
  assert(typeof url==='string'&&/^https:\/\/[^/\s]/i.test(url)&&!/[\s\\<>"\u0000-\u001f]|v\d+v\d+|%(?![0-9a-f]{2})/i.test(url),label+' 外链格式 '+url);
  const u=new URL(url);
  assert(u.hostname&&!u.username&&!u.password,label+' URL '+url);
  if(u.hostname==='arxiv.org'&&u.pathname.startsWith('/pdf/')){
    assert(!u.hash||/^#page=[1-9]\d*$/.test(u.hash),url);
  }
  links.add(url);
}
function needOf(c){
  const prereq=[];
  const math=c.need.replace(/^第\s*([\d、–-]+)\s*章、?/,(_,list)=>{
    for(const part of list.split('、')){
      const [a,b=a]=part.split(/[-–]/).map(Number);
      assert(a>0&&a<=b&&b<c.n,'前置关系 '+c.n);
      for(let n=a;n<=b;n++)prereq.push(n);
    }
    return '';
  });
  assert(!math.startsWith('第')&&new Set(prereq).size===prereq.length,c.need);
  return {prereq,math};
}
const trials=new Script(read('assets/labs.js')+'\n;labs').runInNewContext();
const stats={pages:0,sections:0,cases:0,tests:0,references:0,partial:0,math:0};
const template=read('templates/read.html'),baseIds=new Set();
for(const m of template.matchAll(/\sid="([^"]+)"/g))unique(baseIds,m[1],'模板');
const shards=groups.map(()=>({}));
const compactBook=JSON.parse(read('compact-book.json'));
assert.equal(compactBook.length,28);
const catalog=chapters.map(c=>{
  const {n,name,need,question,starts,labs,q,paper,topic,bridge,focus,story}=c;
  const pages=c.ps.map(p=>p[0]),ids=new Set(baseIds);
  const page=p=>assert(valid(n,p),'第 '+n+' 章页码越界 '+p);
  // The fourth field marks pages added during expansion. xref maps original page numbers.
  assert(c.ps.every(p=>typeof p[3]==='boolean'),'扩写页标记 '+n);
  assert.deepEqual(c.xref,[0,...c.ps.flatMap((p,i)=>p[3]?[]:[i+1])],'旧版页码映射 '+n);
  assert.equal(starts.length,6);assert.equal(labs.length,starts.length);
  assert(starts.every((p,i)=>!i||p>starts[i-1]));
  assert(new Set(story).size===story.length,'story '+n);
  [...starts,...story,q,q+8,paper,topic[0],...(bridge?[bridge[0]]:[])].forEach(page);
  for(let j=1;j<=pages.length;j++)unique(ids,'p'+j,n);
  const index={body:[],cards:{}},widgets=n<3?[]:undefined;
  shards[groups.findIndex(([a,b])=>a<=n&&n<=b)][n]=index;
  for(const [i,[t,m,k,_,b]] of c.ps.entries()){
    const where=n+'/'+(i+1);
    assert(t&&m&&b,where);
    for(const tag of b.matchAll(/<([\w:-]+)\b[^>]*?\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)){
      if(!(tag[2]??tag[3]??tag[4]).split(/\s+/).includes('widget'))continue;
      assert.equal(tag[1].toLowerCase(),'div',where+' 验算容器必须使用 div.widget');
      assert(widgets&&widgets.at(-1)?.[0]!==i+1,where+' 验算入口重复或与动态实验冲突');
      widgets.push([i+1,t]);
    }
    const pids=new Set();
    for(const attr of b.matchAll(/\sdata-pid\b(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gi)){
      const pid=attr[1]??attr[2]??attr[3]??'';
      assert(/^[\w.-]{1,100}$/.test(pid),where+' 无效的 data-pid '+pid);
      unique(pids,pid,where+' data-pid');
    }
    for(const x of b.matchAll(/\sid\s*=\s*(["'])(.*?)\1/gi))unique(ids,x[2],where);
    for(const x of b.matchAll(/\s(?:href|src)\s*=\s*(["'])([^]*?)\1/gi)){
      const url=x[2],h=url.match(/^#(?:c(\d+))?p(\d+)(?:~([\w.-]{1,100}))?$/);
      if(h){
        const to=h[1]?+h[1]:n;
        assert(valid(to,+h[2]),where+' 内链 '+url);
        if(h[3]){
          const target=chapters[to-1].ps[h[2]-1][4];
          assert(h[1]&&target.includes('data-pid="'+h[3]+'"'),where+' 缺少段落 '+url);
        }
      }
      else external(url,where);
    }
    for(const x of b.matchAll(/\bdata-recap="([^"]+)"/g))targets.add(x[1]);
    const math=(b.match(/<math\b/g)||[]).length;
    assert.equal(math,(b.match(/<annotation\b/g)||[]).length,where+' 公式源码');
    stats.math+=math;
    index.body.push([k,c.labs.find(l=>l[0]===k)?.[1],topic[0]===i+1?topic[1]:'',bridge?.[0]===i+1?bridge[1]:'',text(b)].filter(Boolean).join(' '));
  }
  const eg=c.cases.map(({id,title,name,steps,ref,lab,alt,lim,anchors})=>{
    unique(all,id,n);
    targets.add('e'+ref.replace('.','-'));
    for(const [p,k,t] of steps){page(p);assert(k&&t,id)}
    // Only edited inline cases need an explicit ID to retain existing bookmarks.
    for(const [p,pid] of Object.entries(anchors??{})){
      assert(steps.some(([page])=>String(page)===p)&&/^b[a-z0-9]+$/.test(pid),id+' 例解定位');
      assert(!c.ps[p-1][4].includes('data-pid="'+pid+'"'),id+' 段落锚点重复');
    }
    index.cards[id]=[...steps.flatMap(([,k,s])=>[k,s]),alt,lim].join(' ');
    return [id,title,name,steps.map(s=>s[1]),steps[0][0],lab];
  });
  assert.equal(eg.length,bridge?8:7);
  starts.forEach((p,i)=>{
    assert.equal(eg[i][4],p,'小节例解 '+n);
    unique(all,'s'+n+'-'+i,n);
  });
  const tests=[];
  assert(Array.isArray(c.hints)&&c.hints.length===12&&c.hints.every(x=>typeof x==='string'&&x.trim()),n+' 习题提示');
  assert.equal(new Set(c.hints).size,12,n+' 习题提示重复');
  for(let j=0;j<9;j++){
    const b=c.ps[q-1+j][4];
    const questions=j<3,blocks=[...b.matchAll(/<h4\b[^>]*>(\d+)[　 ]+([^]*?)<\/h4>/g)];
    assert.equal(blocks.length,questions?4:2,'题数 '+n+'/'+j);
    blocks.forEach((m,i)=>{
      const k=questions?4*j+i:2*(j-3)+i;
      assert.equal(+m[1],k+1,'题号 '+n+'/'+j);
      const id='q'+n+'-'+k;
      const body=b.slice(m.index+m[0].length,blocks[i+1]?.index);
      if(questions){
        unique(all,id,n);tests.push(text(m[2]));index.cards[id]='';
        const dest=q+3+Math.floor(k/2);
        assert.deepEqual([...body.matchAll(/<a href="#p(\d+)">解答/g)].map(m=>+m[1]),[dest],id+' 对应解答');
      }
      index.cards[id]+=' '+text(body);
      if(questions&&c.hints)index.cards[id]+=' '+c.hints[k];
    });
  }
  for(const [p,pid] of Object.entries(c.paperAnchors??{})){
    assert(c.papers.some(item=>String(item.page)===p)&&/^b[a-z0-9]+$/.test(pid),n+' 论文定位');
    assert(!c.ps[p-1][4].includes('data-pid="'+pid+'"')&&!c.cases.some(x=>x.anchors?.[p]===pid),n+' 论文锚点重复');
  }
  const ref=c.papers.map(p=>{
    unique(all,p.id,n);
    assert.equal(p.n,n);
    page(p.page);p.cite.forEach(page);
    assert.equal(new Set(p.cite).size,p.cite.length,p.id+' 引用页码重复');
    for(const key of ['label','otherLabel'])if(key in p)assert(typeof p[key]==='string'&&p[key].trim(),p.id+' '+key);
    assert(['partial','full'].includes(p.status)&&p.loc&&p.answer&&p.scope,p.id);
    for(const href of [p.url,...(p.other?[p.other]:[]),...(p.support?[p.support[1]]:[])])external(href,p.id);
    if(p.status==='partial')stats.partial++;
    index.cards[p.id]=p.scope+' '+p.answer;
    return [p.id,p.ask,p.title,p.author,p.page,p.loc,p.status];
  });
  stats.pages+=pages.length;stats.sections+=labs.length;stats.cases+=eg.length;
  stats.tests+=tests.length;stats.references+=ref.length;
  const widget=widgets?.[0]?.[0];
  if(n<3)page(widget);
  let practice;
  if(n>=3){
    const [section,t,desc,,,,,initial,example,rule,calc,prompt]=trials[n];
    const p=(starts[section+1]||paper)-1;
    page(p);
    practice=[t,p,[desc,example,rule,...calc(initial).map(x=>x[0]),prompt].join(' ')];
  }
  const unit=compactBook[n-1];
  return {n,name,question,need,...needOf(c),starts,labs,q,paper,topic,bridge,story,focus,pages,eg,tests,ref,widget,widgets,practice,planPages:unit.pages};
});
for(const id of targets)assert(all.has(id),'缺少目标 '+id);
function slip(p){
  const a=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+' ↗</a>';
  const alt=p.other&&p.other.split('#')[0]!==p.url.split('#')[0];
  return '<article class="slip" id="lite-'+p.id+'"><h3>'+esc(p.ask)+'</h3><p>'+esc(p.answer)+'</p><small>'+
    (p.status==='partial'?'部分核对　':'')+esc(p.scope)+'</small>'+a(p.url,p.author+' · '+p.title+(p.label?'（'+p.label+'）':''))+
    '<small>'+esc(p.loc)+'</small>'+(p.support?a(p.support[1],p.support[0])+'　':'')+
    (alt?a(p.other,p.otherLabel||'其他来源')+'　':'')+
    '<a class="minilink" href="#lite">回到目录 ↑</a></article>';
}
const lite='<div class="paperLite" id="lite"><h1>大语言模型的数学原理</h1><strong>随身复习 · 论文选读</strong><small>当前为静态阅读模式。选择章节即可阅读论文卡。完整教材、搜索和进度保存需要 JavaScript。</small><div class="ix">'+
  chapters.map(c=>'<a href="#lite-'+c.n+'">'+pad(c.n)+'</a>').join('')+'</div>\n'+
  chapters.map(c=>'<h2 id="lite-'+c.n+'">第 '+c.n+' 章　'+esc(c.name)+'</h2>\n'+c.papers.map(slip).join('\n')).join('\n')+'</div>';
assert.equal(template.split('<!--PAPERS-->').length,2);
// Keep chapter zero outside the numbered volumes and their persistent IDs.
const foundations=JSON.parse(read('foundations.json'));
const formulas=new Set(),covered=new Set();
assert.equal(foundations.length,20);
for(const [i,b] of foundations.entries()){
  const where='基础 0.'+(i+1);
  assert.equal(b.id,i+1,where);
  assert(b.defs.length>=3&&b.proof.length>=3&&b.links.length>0,where);
  for(const n of b.links){assert(Number.isInteger(n)&&n>=1&&n<=28,where);covered.add(n)}
  for(const text of [b.title,b.ask,...b.defs,b.proofTitle,...b.proof,b.example,b.pitfall,b.quiz,b.hint,b.answer]){
    assert(typeof text==='string'&&text.trim(),where);
    const parts=text.split('$');
    assert.equal(parts.length%2,1,where+' 未闭合的公式');
    for(let j=1;j<parts.length;j+=2){assert(parts[j].trim(),where);formulas.add(parts[j])}
  }
}
assert.equal(covered.size,28,'缺少基础回链');
// Store only distinct equations in a lazy script. Reuse checked-in MathML so
// that ordinary builds and CI need no additional software or network access.
const mathFile='assets/basics.js',prefix='const foundationMath=';
const cache=existsSync(mathFile)?JSON.parse(read(mathFile).trim().slice(prefix.length,-1)):{};
const missing=[...formulas].filter(t=>!Object.hasOwn(cache,t));
if(missing.length){
  assert(!check,'新增公式请用 node build.mjs 生成 MathML');
  const p=spawnSync('pandoc',['-f','markdown','-t','html','--mathml','--wrap=none'],{
    input:missing.map(t=>'$'+t+'$').join('\n\n'),encoding:'utf8',maxBuffer:4*1024*1024});
  if(p.error)throw p.error;
  assert(p.status===0&&!p.stderr,p.stderr);
  const results=p.stdout.match(/<math\b[^]*?<\/math>/g)||[];
  assert.equal(results.length,missing.length,'公式转换不完整');
  missing.forEach((t,i)=>{cache[t]=results[i]});
}
for(const t of formulas){
  const m=cache[t].match(/^<math\b[^]*?<annotation encoding="application\/x-tex">([^]*?)<\/annotation><\/semantics><\/math>$/);
  assert(m&&m[1].replaceAll('&#39;',"'").replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')===t,'公式不匹配 '+t);
}
out.set(mathFile,prefix+json(Object.fromEntries([...formulas].map(t=>[t,cache[t]])))+';\n');
out.set('assets/catalog.js','const groups='+json(groups)+',catalog='+json(catalog)+';\nconst foundations='+json(foundations)+';\n');
shards.forEach((data,i)=>out.set('assets/search/'+(i+1)+'.js','Study.addIndex('+(i+1)+','+json(data)+');\n'));
// Invalidate the loader and its lazy chapters/indexes together after an update.
const revision=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
const lazy=revision(json(chapters)+[...out.values()].join(''));
const versioned=(html,version=lazy)=>html.replace(/((?:href|src)=")(assets\/[\w.-]+\.(?:js|css)|projects\/fast-data\.js)(?:\?v=[\da-f]+)?"/g,(_,prefix,file)=>{
  const content=out.get(file)??read(file);
  return prefix+file+'?v='+revision(content+(file==='assets/common.js'?version:''))+'"';
});
// The guide loads the exercises as a classic script so the offline site works too.
const lessons=chapters.map(({n})=>{
  const file='practice/'+pad(n)+'.json', c=JSON.parse(read(file));
  const words=(...xs)=>xs.forEach(x=>assert(typeof x==='string'&&x.trim(),file+' 缺少文字'));
  const range=(i,start,end)=>assert(Number.isInteger(i)&&i>=start&&i<=end,file+' 序号越界 '+i);
  words(c.title,c.brief);
  assert.equal(c.quiz.length,3,file);
  for(const [t,options,answer,why,k] of c.quiz){
    words(t,why,...options);assert.equal(new Set(options).size,options.length,file);
    range(options.length,3,5);range(answer,0,options.length-1);range(k,1,6);
  }
  assert.equal(c.tasks.length,6,file);
  for(const [i,[title,section,task,h1,h2,steps,trap,variant,solution]] of c.tasks.entries()){
    range(section,1,6);words(title,task,h1,h2,trap,variant,solution,...steps);
    assert(steps.length>=3&&h1!==h2,file+' 分步提示与解析 '+i);
    if(i===4)assert(task.includes('```'),file+' 缺代码');
    for(const part of [task,...steps])assert.equal(part.split('```').length%2,1,file+' 代码块未闭合');
  }
  const p=c.project;
  assert(Array.isArray(p.review)&&p.review.length===3,file+' 评审追问、提示与解析');
  words(p.brief,p.prompt,...p.steps,...p.checks,...p.solution,...p.review);
  assert(p.steps.length>=3&&p.checks.length===4&&p.solution.length>=3,file+' 验收项');
  assert.equal(c.interview.length,3,file);
  for(const [t,a] of c.interview)words(t,a);
  return c;
});
for(const [i,d] of compactBook.entries()){
  const label='全书精编第 '+(i+1)+' 章';
  assert.equal(d.n,i+1,label);
  assert.equal(d.sections.length,catalog[i].labs.length,label+' 精讲');
  assert.equal(d.proof.length,4,label+' 推导');
  assert([2,3].includes(d.basics.length)&&new Set(d.basics).size===d.basics.length&&
    d.basics.every(id=>Number.isInteger(id)&&foundations[id-1]?.links.includes(d.n)),label+' 基础导读');
  for(const s of [...d.sections,...d.proof])assert(typeof s==='string'&&s.trim(),label);
  for(const k of ['goal','primer','bridgeTitle','bridge','proofTitle','project','projectHint','check','exit','exitHint','answer']){
    assert(typeof d[k]==='string'&&d[k].trim(),label+' 缺少 '+k);
  }
  assert(Array.isArray(d.probe)&&d.probe.length===2&&d.probe.every(t=>typeof t==='string'&&t.trim()),label+' 缺少补测问题或解析');
  assert.notEqual(d.probe[0],d.probe[1],label+' 补测问题与解析重复');
  assert.notEqual(d.projectHint,d.check,label+' 实战提示与答案重复');
  assert.notEqual(d.exitHint,d.answer,label+' 复盘提示与答案重复');
  assert([1,2,3,4].includes(d.math)&&[5,6].includes(d.applied),label+' 训练题');
  assert([3,4].includes(d.pages.length)&&d.pages.every((p,j)=>valid(d.n,p)&&
    p>(d.pages[j-1]||0)&&p<catalog[d.n-1].paper),label+' 精读页');
}
// Check the map's short labels against the source, then bundle them offline.
const mapBasics=JSON.parse(read('map/00.json'));
const paths=JSON.parse(read('map/paths.json'));
const captions=a=>a.every(t=>typeof t==='string'&&t.trim().length>0&&!/[<>$`]/.test(t));
assert.deepEqual(mapBasics.groups.flatMap(([,ids])=>ids).sort((a,b)=>a-b),foundations.map(b=>b.id));
assert.equal(mapBasics.lessons.length,foundations.length);
mapBasics.lessons.forEach(({id,defs,proof,example,quiz},i)=>{
  assert.equal(id,i+1);
  assert.equal(defs.length,foundations[i].defs.length,'基础定义 0.'+id);
  assert(captions([...defs,proof,example,quiz]),'基础标题 0.'+id);
});
assert.equal(paths.length,chapters.length);
const mapChapters=chapters.map(c=>{
  const data=JSON.parse(read('map/'+pad(c.n)+'.json'));
  const {n,topics,sections,pages,aliases={}}=data;
  assert.equal(n,c.n);
  // practice/ also defines the original math-search weak labels. Apply
  // teaching links only to the browser data used by both the map and guide.
  for(const [k,[title,section]] of Object.entries(data.studySections||{})){
    const task=lessons[n-1].tasks[Number(k)-1];
    assert.equal(task?.[0],title,'训练题回链 '+n+'-'+k);
    assert(Number.isInteger(section)&&section>=1&&section<=sections.length);
    task[1]=section;
  }
  delete data.studySections;
  assert.equal(topics.length,c.sec.length);
  assert.equal(sections.length,c.labs.length);
  assert(captions([...topics,...sections,...Object.values(pages)]),'导图标题 '+n);
  const expected=c.ps.slice(2,c.paper-1).map((_,i)=>i+3);
  assert.deepEqual(Object.keys(pages).map(Number),expected,'导图页码 '+n);
  for(const [p,a] of Object.entries(aliases))assert(pages[p]&&Array.isArray(a)&&captions(a),'导图关键词 '+n+'/'+p);
  const review=[];
  for(const p of expected){
    const [,mode,tag]=c.ps[p-1];
    if(!tag){assert.equal(mode,'test');review.push(p);continue}
    const k=c.starts.filter(start=>start<=p).length-1;
    assert.equal(tag,c.labs[k][0],'导图页归属 '+n+'/'+p);
    assert(tag.startsWith(c.sec[Math.floor(k/2)][0]+'.'),'导图主题 '+tag);
  }
  return {...data,review,originalTopics:c.sec,path:paths[n-1]};
});
out.set('assets/map-concepts.js','const mapConcepts='+json([mapBasics,...mapChapters])+';\n');
const cardVersions=[];
for(const [n,chapter] of [mapBasics,...mapChapters].entries()){
  const keys=n?Object.keys(chapter.pages).filter(k=>!chapter.review.includes(+k)):
    chapter.lessons.flatMap(b=>b.defs.map((_,i)=>b.id+'-'+(i+1)));
  const [file,bundle]=compileCards(pad(n),keys,check);
  out.set(file,bundle);
  cardVersions.push(revision(bundle));
}
out.set('assets/problems.js','const problems='+json(lessons)+';\nconst compactBook='+json(compactBook)+';\n');
const index=versioned(read('index.html'));
out.set('index.html',index);
out.set('mindmap.html',versioned(read('mindmap.html'),lazy+cardVersions.join('')));
out.set('read.html',versioned(template).replace('<!--PAPERS-->',()=>lite));
out.set('learn/index.zh.html',index.replaceAll('href="assets/','href="../assets/').replaceAll('src="assets/','src="../assets/').replaceAll('href="read.html','href="../read.html?entry=learn').replaceAll('href="mindmap.html','href="../mindmap.html'));
for(const [f,s] of out){
  if(f.endsWith('.js'))new Script(s,{filename:f});
  if(check)assert(read(f)===s,'生成文件未更新 '+f+'，请运行 node build.mjs');
  else {mkdirSync(f.slice(0,f.lastIndexOf('/')+1)||'.',{recursive:true});writeFileSync(f,s)}
}
for(const f of ['index.html','read.html','learn/index.zh.html','mindmap.html']){
  const html=out.get(f)||read(f);
  for(const m of html.matchAll(/(?:href|src)="(?:\.\.\/)?(assets\/[^"]+|projects\/fast-data\.js(?:\?v=[\da-f]+)?)"/g)){
    const path=m[1].split('?')[0];
    if(path.endsWith('.js'))new Script(read(path),{filename:path});
    else assert(read(path).length>0,path);
  }
}
console.log(check?'校验通过':'已重新生成',stats,'外链格式',links.size);
