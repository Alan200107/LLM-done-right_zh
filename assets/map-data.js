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
  const basicGroups=['数学语言与概率','随机变量与线性代数','微积分、优化与统计','概率极限、误差界与信息量','对称性、矩阵分析与高斯模型'];
  const foundation={
    id:'foundation',tag:'第 0 章',title:'数学基础',href:guide('chapter-0'),
    children:basicGroups.map((title,i)=>({
      id:'basics-'+(i+1),title,
      children:foundations.slice(4*i,4*i+4).map(b=>({
        id:'basic-'+b.id,tag:'0.'+b.id,title:b.title,note:b.ask.replaceAll('$',''),href:guide('chapter-0-'+b.id)
      }))
    }))
  };

  function chapter(c){
    const {n,starts,pages,paper,q}=c, unit=compactBook[n-1], training=problems[n-1];
    const step=k=>guide('unit-'+n+'-'+k);
    const page=p=>({
      id:'page-'+n+'-'+p,tag:'第 '+p+' 页',title:p===1?c.question:pages[p-1],href:read('c'+n+'p'+p)
    });
    const labs=c.widgets||[[c.practice[1],c.practice[0]]];
    const sections=c.labs.map(([tag,title],i)=>{
      const start=starts[i],end=starts[i+1]||paper;
      const here=p=>p>=start&&p<end;
      const examples=c.eg.filter(row=>here(row[4])).map(([id,ask,,keys,,kind])=>({
        id,title:ask,tag:kind==='专题'||kind==='实验'?'延伸例解':'例解',
        note:keys.join(' · '),href:card(id)
      }));
      const experiments=labs.filter(([p])=>here(p)).map(([p,label])=>({
        id:'lab-'+n+'-'+p,tag:'验算',title:label,href:read('lab'+n+(c.widgets?'p'+p:''))
      }));
      return {
        id:'sec-'+n+'-'+(i+1),tag,title,note:intro(unit.sections[i]),href:step('read-'+(i+1)),
        children:[...sequence(start,end,page),...examples,...experiments]
      };
    });

    const task=(k,tag,title,note)=>{
      const id='work-'+n+'-'+k;
      return {id,tag,title,note,href:guide(id)};
    };
    const kinds=['概念辨析','手算预测','数学推导','比较与反例','代码审查','实验排错'];
    const work={
      id:'work-'+n,title:'训练与实战',href:step('diagnose'),
      children:[
        task(0,'诊断','入章自测',training.quiz[0][0]),
        ...training.tasks.map(([title,section,question],i)=>task(i+1,kinds[i],title,question+'\n\n对应 '+c.labs[section-1].slice(0,2).join('　'))),
        {id:'mini-'+n,tag:'精编实战',title:unit.goal,note:unit.project,href:step('project')},
        task(7,'企业实战',training.title,intro(training.brief)),
        task(8,'模拟面试','三轮追问',training.interview[0][0]),
        {id:'exit-'+n,title:'闭卷复盘',note:unit.exit,href:step('exit')}
      ]
    };

    // Each printed question page carries four problems. Keep the answer
    // pages separate, so opening a group of problems never reveals a solution.
    const quiz={
      id:'quiz-'+n,title:'课后自测',href:step('quiz'),
      children:[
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
        ...sequence(q+9,pages.length+1,page)
      ]
    };
    const papers={
      id:'papers-'+n,title:'经典论文',href:step('papers'),
      children:[
        ...sequence(paper,q,page),
        ...c.ref.map(([id,ask,name,author,,loc,status])=>({
          id,tag:status==='partial'?'部分核对':'论文',title:ask,note:[name,author,loc].join('　'),href:card(id)
        }))
      ]
    };
    return {
      id:'ch-'+n,tag:'第 '+n+' 章',title:c.name,note:c.question,href:guide('unit-'+n),
      children:[
        ...sections,
        {id:'proof-'+n,title:'导读与核心推导',note:unit.proofTitle,href:step('proof'),
         children:[...sequence(1,starts[0],page),{id:'bridge-'+n,title:unit.bridgeTitle,tag:'先修',note:intro(unit.bridge),href:step('read')},
           {id:'derive-'+n,title:unit.proofTitle,tag:'推导',note:unit.proof[0],href:step('proof')}]},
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
