'use strict';
// Keep links stable across edits to chapter names, questions and examples.
// The catalog and the two course datasets also work on file:// without fetch.
const mindTree=(()=>{
  const guide=id=>'index.html#'+id;
  const read=id=>'read.html#'+id;
  const card=id=>'read.html?jump=map#review-'+id;
  const fast=id=>'projects/fast.html#'+id;
  const project=id=>'projects/index.html#'+id;
  const sequence=(start,end,make)=>Array.from({length:end-start},(_,i)=>make(i+start));
  const intro=text=>text.match(/[^。？！]+[。？！]?/g).slice(0,2).join('');
  // The parent opens the complete card. Its three leaves link to individual
  // sections of that card. Full text and MathML are loaded per chapter.
  function review(n,key){
    const id=(n?'page-'+n+'-':'def-')+key;
    return {id,deck:String(n).padStart(2,'0'),cardKey:String(key),
      children:[['formula','核心公式'],['idea','直观理解'],['demo','应用例子']].map(([part,title])=>({
        id:part+'-'+id,part,title
      }))};
  }
  function basic(id){
    const b=foundations[id-1], names=mapConcepts[0].lessons[id-1];
    const href=guide('chapter-0-'+id);
    const focus=key=>'index.html?focus='+key+'#chapter-0-'+id;
    return {
      id:'basic-'+id,tag:'0.'+id,title:b.title,note:b.ask,href,
      children:[
        ...names.defs.map((title,j)=>({
          ...review(0,id+'-'+(j+1)),tag:'概念',title,href:focus('def-'+id+'-'+(j+1)),math:[b.defs[j]],
          related:['base-proof-'+id,'base-case-'+id]
        })),
        {id:'base-proof-'+id,tag:'推导',title:names.proof,href:focus('base-proof-'+id),
         math:[b.proofTitle,...b.proof],related:['base-quiz-'+id]},
        {id:'base-case-'+id,tag:'应用',title:names.example,href:focus('base-case-'+id),
         math:[b.ask,b.example,'容易忽略的条件　'+b.pitfall],related:['base-quiz-'+id,...b.links.map(n=>'ch-'+n)]},
        {id:'base-quiz-'+id,tag:'自测',title:names.quiz,href:focus('base-quiz-'+id),math:[b.quiz],
         related:['base-proof-'+id]}
      ]
    };
  }
  const foundation={
    id:'foundation',tag:'第 0 章',title:'数学基础',href:guide('chapter-0'),
    children:mapConcepts[0].groups.map(([title,ids],i)=>({
      id:'basics-'+(i+1),title,children:ids.map(basic)
    }))
  };

  function chapter(c){
    const {n,starts,pages,paper,q}=c, unit=compactBook[n-1], training=problems[n-1];
    const map=mapConcepts[n],step=k=>guide('unit-'+n+'-'+k);
    const page=p=>({
      id:'page-'+n+'-'+p,tag:'第 '+p+' 页',title:map.pages[p]||(p===1?c.question:pages[p-1]),
      original:pages[p-1],aliases:map.aliases?.[p],href:read('c'+n+'p'+p),
      related:c.ref.filter(row=>row[4]===p).map(row=>row[0])
    });
    const labs=c.widgets||[[c.practice[1],c.practice[0]]];
    const sections=c.labs.map(([tag,original],i)=>{
      const start=starts[i],end=starts[i+1]||paper;
      const here=p=>p>=start&&p<end&&!map.review.includes(p);
      const examples=c.eg.filter(row=>here(row[4])).map(([id,ask,,keys,,kind])=>({
        id,title:ask,tag:kind==='专题'||kind==='实验'?'延伸例解':'例解',
        note:keys.join(' · '),href:card(id)
      }));
      const experiments=labs.filter(([p])=>here(p)).map(([p,label])=>({
        id:'lab-'+n+'-'+p,tag:'验算',title:label,href:read('lab'+n+(c.widgets?'p'+p:''))
      }));
      return {
        id:'sec-'+n+'-'+(i+1),tag,title:map.sections[i],original,note:intro(unit.sections[i]),href:step('read-'+(i+1)),
        children:[...sequence(start,end,p=>p).filter(here).map(p=>({...page(p),...review(n,p)})),...examples,...experiments]
      };
    });
    const topics=map.topics.map((title,i)=>({
      id:'topic-'+n+'-'+(i+1),tag:map.originalTopics[i][0],title,original:map.originalTopics[i][1],
      children:sections.slice(2*i,2*i+2)
    }));
    const [title,note,foundation,connection]=map.path;
    const overview={...page(2),title,note,tag:'主线',related:[foundation,connection]};

    const task=(k,tag,title,note)=>{
      const id='work-'+n+'-'+k;
      return {id,tag,title,note,href:guide(id)};
    };
    const kinds=['概念辨析','手算预测','数学推导','比较与反例','代码审查','实验排错'];
    const work={
      id:'work-'+n,title:'训练与实战',href:step('diagnose'),
      children:[
        task(0,'诊断','入章自测 · 3 题',training.quiz.map(([q,choices],i)=>
          (i+1)+'. '+q+'\n'+choices.map((s,j)=>'ABCDE'[j]+'. '+s).join('\n')).join('\n\n')),
        ...training.tasks.map(([title,section,question],i)=>({
          ...task(i+1,kinds[i],title,question),related:[sections[section-1].id]
        })),
        {id:'mini-'+n,tag:'精编实战',title:unit.goal,note:unit.project,href:step('project')},
        task(7,'企业实战',training.title,intro(training.brief)),
        task(8,'模拟面试','三轮追问',training.interview.map(([q],i)=>(i+1)+'. '+q).join('\n\n')),
        {id:'exit-'+n,title:'闭卷复盘',note:unit.exit,href:step('exit')}
      ]
    };

    // Each printed question page carries four problems. Keep the answer
    // pages separate, so opening a group of problems never reveals a solution.
    const quiz={
      id:'quiz-'+n,title:'课后自测',href:step('quiz'),
      children:[
        ...map.review.map(p=>({...page(p),tag:'综合检验'})),
        ...sequence(0,3,j=>({
          ...page(q+j),tag:'第 '+(4*j+1)+'–'+(4*j+4)+' 题',
          title:pages[q+j-1].replace(/^第[一二三]组\s*/,''),
          children:sequence(4*j,4*j+4,k=>{
            const id='q'+n+'-'+k,t=c.tests[k];
            return {id,tag:(t.startsWith('★')?'★ ':'')+'第 '+(k+1)+' 题',title:t.replace(/^★\s*/,''),href:card(id)};
          })
        })),
        {id:'answers-'+n,title:'分步解答',children:sequence(q+3,q+9,p=>{
          const first=2*(p-q-3)+1;
          return {...page(p),tag:'第 '+first+'–'+(first+1)+' 题'};
        })},
        ...sequence(q+9,pages.length+1,p=>({...page(p),tag:'全章复盘'}))
      ]
    };
    const papers={
      id:'papers-'+n,title:'经典论文',href:step('papers'),
      children:[
        ...sequence(paper,q,page),
        ...c.ref.map(([id,ask,name,author,p,loc,status])=>({
          id,tag:status==='partial'?'部分核对':'论文',title:ask,note:[name,author,loc].join('\n'),
          href:card(id),related:['page-'+n+'-'+p]
        }))
      ]
    };
    return {
      id:'ch-'+n,tag:'第 '+n+' 章',title:c.name,note:c.question,href:guide('unit-'+n),
      children:[
        ...topics,overview,
        {id:'proof-'+n,title:'先修知识与核心推导',note:unit.proofTitle,href:step('proof'),
         children:[page(1),{id:'bridge-'+n,title:unit.bridgeTitle,tag:'先修',note:unit.bridge,href:step('read'),
           related:[...unit.basics.map(k=>'basic-'+k),...c.prereq.map(k=>'ch-'+k)]},
           {id:'derive-'+n,title:unit.proofTitle,tag:'推导',note:unit.proof.join('\n\n'),href:step('proof')}]},
        work,quiz,papers
      ]
    };
  }

  function exercise([key,minutes,title,task]){
    return {id:'fast-'+key,tag:minutes+' 分',title:title.replace(/^.*? · /,'').replace(/^TODO \d+，/,''),note:task,href:fast(key)};
  }
  const core=fastUnits.lessons;
  const fastRoute={
    id:'fast',title:'快速路线',href:fast('intro'),children:[
      {id:'fast-weeks',title:'两周启动与跨书练习',href:fast('two-weeks')},
      {id:'fast-start',title:'闭卷诊断',href:fast('start'),children:fastUnits.warmup.map(exercise)},
      {id:'fast-core',title:'核心练习',href:fast('core'),children:[
        ...sequence(0,8,i=>{
          const pair=core.slice(2*i,2*i+2),n=Number(pair[0][6][0].split('-')[1]);
          return {id:'fast-core-'+n,tag:'第 '+n+' 章',title:catalog[n-1].name,children:pair.map(exercise)};
        }),
        ...core.slice(16).map(exercise)
      ]},
      {id:'fast-gpt',tag:'3.5 小时',title:'微型 GPT',href:fast('gpt'),children:fastUnits.decoder.map(exercise)},
      {id:'fast-lab',tag:'4 小时',title:'首错定位实操',href:fast('lab'),children:fastUnits.coding.map(exercise)},
      {id:'fast-extra',title:'选读与进阶',href:fast('extra')},
      {id:'fast-offline',title:'离线实操',href:fast('offline')}
    ]
  };
  const projects={
    id:'projects',title:'算法项目实验室',href:project('intro'),children:[
      {id:'project-proof',title:'数学推导首错定位',href:project('proof'),children:[
        {id:'project-risk',title:'拒答阈值与选择性风险',href:project('risk')},
        {id:'project-sensitivity',title:'顺序、重复与变量改名',href:project('sensitivity')},
        {id:'project-ties',tag:'手算',title:'先错后对与同分选择',href:fast('orderExercise')}
      ]},
      {id:'project-search',title:'中文数学证据检索',href:project('search'),children:[
        {id:'project-lookup',title:'检索教材小节',href:project('lookup')},
        {id:'project-case',title:'开发集逐题回放',href:project('case')},
        {id:'project-paired',title:'同一候选集合上的重排',href:project('paired')},
        {id:'project-rank',tag:'手算',title:'重排有没有帮忙？',href:fast('pairExercise')}
      ]},
      {id:'project-deliver',title:'复现与交付',href:project('deliver')}
    ]
  };
  return {
    id:'root',title:'大语言模型的数学原理',href:guide('plan'),
    children:[foundation,...groups.map(([start,end,title],i)=>({
      id:'part-'+(i+1),tag:'第 '+(i+1)+' 篇',title,href:guide('route-'+(i+1)),
      children:catalog.slice(start-1,end).map(chapter)
    })),fastRoute,projects]
  };
})();
