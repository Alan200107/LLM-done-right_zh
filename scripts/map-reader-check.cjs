// Optional Playwright regression: node scripts/map-reader-check.cjs [site-root/ | --offline] [--links]
const {chromium,webkit,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const base=process.argv[2]==='--offline'?new URL('../',pathToFileURL(__filename)):
  new URL(process.argv[2]||'http://127.0.0.1:8000/');
const url=path=>new URL(path,base).href;
const cases=[
  ['Chrome',chromium,{viewport:{width:1280,height:720}}],
  ['Android',chromium,devices['Pixel 7']],
  ['iPhone',webkit,devices['iPhone 13']]
];

async function checkLinks(map,click){
  // Explicit targets to catch wrong anchors as well as offscreen headings.
  const targets={
    'page-5-3':'#p3 h2','page-1-1':'#p1 h1',
    'lab-5-19':'#p19 .widget','lab-1-22':'#p22 .widget','lab-2-12':'#p12 .widget',
    'sec-5-1':'#step-read-1','work-5':'#step-diagnose','exit-28':'#step-exit',
    'proof-5':'#step-proof','derive-5':'#step-proof','quiz-7':'#step-quiz','papers-9':'#step-papers',
    'project-case':'#case','project-risk':'#risk','project-sensitivity':'#sensitivity',
    'project-lookup':'#lookup','project-deliver':'#deliver','projects':'#intro',
    'project-rank':'#pairExercise','project-ties':'#orderExercise','fast-weeks':'#two-weeks',
    'fast-offline':'#offline','fast-lab':'#lab','fast-g-data':'#g-data'
  };
  for(const n of [5,14,18,28])targets['page-'+n+'-39']='#p39 h2';
  for(const id of ['work-5-2','work-5-7','basic-1','ch-19'])targets[id]='#content h1';
  for(const id of ['def-10-4','base-proof-15','base-case-19','base-quiz-20'])targets[id]='#'+id+'.fromMap';
  for(const id of ['e5-1','q5-1','r05-01'])targets[id]='#review .rvbox .rvt';
  for(const [id,selector] of Object.entries(targets)){
    await map.goto(url('mindmap.html#'+id));
    const link=map.locator('[data-id="'+id+'"] a');
    const hash=await link.evaluate(a=>a.hash);
    const [reader]=await Promise.all([map.waitForEvent('popup'),click(link)]);
    await reader.waitForLoadState('load');
    // Lab links first select their page, then the reader records the final
    // widget anchor after layout. Check both in the same frame.
    await reader.waitForFunction(([selector,hash])=>{
      if(location.hash!==hash)return false;
      const el=document.querySelector(selector);
      if(!el)return false;
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+Math.min(16,r.height/2)));
    },[selector,hash]);
    assert.equal(new URL(reader.url()).hash,hash,id);
    await reader.close();
  }
  console.log(Object.keys(targets).length,'个目标标题或控件均可直接点到');
}

async function check([name,engine,options]){
  const browser=await engine.launch(engine===chromium&&process.env.CHROME_PATH?
    {executablePath:process.env.CHROME_PATH}:{});
  try{
    const ctx=await browser.newContext({...options,locale:'zh-CN',offline:base.protocol==='file:'});
    const errors=[];
    ctx.on('weberror',e=>errors.push(e.error().message));
    ctx.setDefaultTimeout(15000);
    const map=await ctx.newPage();
    const click=el=>options.hasTouch?el.tap():el.click();
    const card=page=>page.locator('#review .rvbox .rvt');
    const top=page=>page.locator('#rvScroll').evaluate(el=>el.scrollTop);
    async function open(link,id){
      const [page]=await Promise.all([map.waitForEvent('popup'),click(link)]);
      await card(page).waitFor();
      assert.equal(new URL(page.url()).hash,'#review-'+id);
      assert.equal(await top(page),0,id);
      assert(await card(page).evaluate(el=>{
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+10));
      }),id+' heading covered');
      if(id.startsWith('q'))assert(await page.locator('#rvSol').isHidden());
      return page;
    }
    for(const id of ['q5-0','e5-1','r05-01']){
      await map.goto(url('mindmap.html#'+id));
      const page=await open(map.locator('#open'),id);
      if(id.startsWith('q'))await click(page.locator('[data-rc="solution"]'));
      await page.locator('#rvScroll').evaluate(el=>el.scrollTop=el.scrollHeight);
      await page.waitForFunction(id=>{
        const r=JSON.parse(localStorage.getItem('llm-done-right.zh.2')).review;
        return r.last===id&&r.top>100&&Math.abs(r.top-document.querySelector('#rvScroll').scrollTop)<2;
      },id);
      if(id.startsWith('q')){
        // Returning within the same reading session should still resume.
        await page.reload();
        await page.locator('#rvSol').waitFor();
        assert(await top(page)>100);
        await click(page.locator('#rvHead [data-rc="index"]'));
        await page.locator('#rvFind').waitFor();
        await click(page.locator('#rvHead [data-rc="index"]'));
        await page.locator('#rvSol').waitFor();
        assert(await top(page)>100);
        await click(page.locator('#rvWhole'));
        await page.locator('#reader #p34').waitFor();
        await page.goBack();
        await page.locator('#rvSol').waitFor();
        assert(await top(page)>100);
      }
      await page.close();
      // A direct review link keeps its old semantics. A fresh map click
      // on the exact same card must land on its heading, with answers shut.
      if(base.protocol!=='file:'){
        const ordinary=await ctx.newPage();
        await ordinary.goto(url('read.html#review-'+id));
        await card(ordinary).waitFor();
        assert(await top(ordinary)>100);
        if(id.startsWith('q'))await ordinary.locator('#rvSol').waitFor();
        await ordinary.close();
      }
      await click(map.locator('#dismiss'));
      const fresh=await open(map.locator('[data-id="'+id+'"] a'),id);
      await fresh.close();
    }
    if(process.argv.includes('--links'))await checkLinks(map,click);
    assert.deepEqual(errors,[]);
    console.log(name,'通过导图重复跳转、题干与答案、例解与论文定位、刷新、目录和后退恢复');
  }finally{await browser.close()}
}
(async()=>{for(const c of cases)await check(c)})().catch(e=>{console.error(e);process.exitCode=1});
