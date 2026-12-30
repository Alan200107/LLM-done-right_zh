// Optional Playwright regression: node scripts/mindmap-check.cjs [site-root/ | --offline]
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium, webkit, devices} = require('playwright');
const base = process.argv[2] === '--offline' ? new URL('../',pathToFileURL(__filename)) :
  new URL(process.argv[2] || 'http://127.0.0.1:8000/');
const offline = base.protocol === 'file:';
const url = path => new URL(path,base).href;
const cases = [
  ['Chrome',chromium,{viewport:{width:1280,height:720}}],
  ['Android',chromium,devices['Pixel 7']],
  ['iPhone',webkit,devices['iPhone 13']]
];

// A node can exist and have a size yet be outside the screen or covered.
const hit=el=>el.evaluate(e=>{
  const r=e.getBoundingClientRect();
  return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
});
async function touchChecks(ctx,page,button){
  const session=await ctx.newCDPSession(page);
  const send=(type,points)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({x,y,id:id+1}))
  });
  const {x,y,width,height}=await button.boundingBox();
  const cx=x+width/2,cy=y+height/2;
  // The right finger moves less to keep the pinch anchor near the arrow.
  const points=f=>[[cx-50*f,cy],[cx+7*f,cy]];
  await send('touchStart',points(1));
  for(let i=1;i<=8;i++)await send('touchMove',points(1+1.4*i/8));
  await send('touchEnd',[]);
  assert.equal(await page.locator('#scale').innerText(),'240%');
  assert(await hit(button),'lost arrow after pinch');
  await button.tap();
  assert.equal(await button.getAttribute('aria-expanded'),'false');
  assert(await hit(button),'lost arrow after collapse');
  await button.tap();
  assert.equal(await button.getAttribute('aria-expanded'),'true');
  await session.detach();
}

async function check([name,engine,options]) {
  const browser = await engine.launch(engine===chromium && process.env.CHROME_PATH ?
    {executablePath:process.env.CHROME_PATH} : {});
  try {
    const ctx = await browser.newContext({...options,offline,locale:'zh-CN',serviceWorkers:'block'});
    ctx.setDefaultTimeout(15000);
    ctx.setDefaultNavigationTimeout(35000);
    const errors = [];
    ctx.on('weberror',e=>errors.push(e.error().message));
    // The map is static. No external origin, API call or prompt submission.
    ctx.on('request',r=>{
      if(!r.url().startsWith(base.href) || r.method()!=='GET' ||
          ['fetch','xhr','eventsource'].includes(r.resourceType())) errors.push(r.url());
    });
    const page = await ctx.newPage();
    page.on('websocket',socket=>errors.push(socket.url()));
    const click = el => options.hasTouch ? el.tap() : el.click();
    const at = id => page.locator('#world [data-id="'+id+'"]');
    const toggle = id => at(id).locator('button.toggle');
    const expanded = async (id,value) => {
      await at(id).locator('button.toggle[aria-expanded="'+value+'"]').waitFor();
    };
    const widthOK = () => page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    const progress = () => page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
      .filter(([key])=>key==='llm-done-right.zh.2'||key.startsWith('llm-done-right.fast.'))));

    for(const entry of ['index.html','learn/index.zh.html']){
      await page.goto(url(entry));
      const link = page.locator('#mindmapLink');
      await link.waitFor();
      assert.equal(await link.evaluate(a=>a.href),url('mindmap.html'));
      assert(await widthOK());
    }
    await page.goto(url('mindmap.html'));
    if(offline)assert.equal(await page.evaluate(()=>navigator.onLine),false);
    await expanded('root',true);
    // Start with real-looking non-empty records on the map's exact origin.
    // Some browsers keep a different storage bucket for each file: URL.
    await page.evaluate(()=>{
      localStorage.setItem('llm-done-right.zh.2',JSON.stringify({
        format:'math-llm-study-2',last:0,at:{},finish:{1:true},seen:{1:[2]},
        log:[],fav:[],review:{seen:['q1-0']},plan:{'5-note':{v:'检查因果掩码',t:1}}
      }));
      localStorage.setItem('llm-done-right.fast.v1.entry','1');
    });
    const original = await progress();
    await page.reload();
    await expanded('root',true);
    if(await page.locator('#fold').isEnabled())await click(page.locator('#fold'));
    await expanded('part-2',false);
    assert.equal(await page.locator('#world [data-id]').count(),11);
    await click(toggle('part-2'));
    await expanded('part-2',true);
    await click(at('ch-5').locator('.label'));
    await expanded('ch-5',true);
    await click(toggle('topic-5-1'));
    await expanded('topic-5-1',true);
    for(const key of ['.label','a','.toggle']){
      assert(await hit(at('sec-5-1').locator(key)),name+' missing first section '+key);
    }
    await click(toggle('sec-5-1'));
    await expanded('sec-5-1',true);
    await at('e5-1').waitFor();
    await click(toggle('sec-5-1'));
    await at('e5-1').waitFor({state:'detached'});
    await expanded('ch-5',true);
    await click(page.locator('#fold'));
    await at('ch-5').waitFor({state:'detached'});

    // Direct links and search must reveal the path without opening a reader.
    await page.goto(url('mindmap.html#ch-5'));
    await expanded('ch-5',true);
    assert.match(await at('topic-5-1').innerText(),/从对齐到因果预测/);
    await click(toggle('topic-5-1'));
    assert.match(await at('sec-5-1').innerText(),/加性对齐与缩放点积/);
    await page.locator('#crumbs button').first().waitFor();
    await click(page.locator('#fold'));
    const query = page.locator('#query');
    await query.fill('加性对齐与缩放点积');
    await click(page.locator('#results button').filter({hasText:'加性对齐与缩放点积'}).first());
    await expanded('ch-5',true);
    await at('sec-5-1').waitFor();
    assert(await widthOK());
    const size = () => at('sec-5-1').evaluate(el=>el.getBoundingClientRect().width);
    const zoom = async (button,sign) => {
      const previous = await size();
      await click(page.locator(button));
      await page.waitForFunction(([w,s])=>{
        const el = document.querySelector('#world [data-id="sec-5-1"]');
        return el && (el.getBoundingClientRect().width-w)*s>1;
      },[previous,sign]);
    };
    await zoom('#zoomIn',1);
    await zoom('#zoomIn',1);
    assert(await hit(toggle('sec-5-1')),name+' lost selected section');
    await zoom('#zoomOut',-1);
    await zoom('#zoomOut',-1);
    if(options.hasTouch&&engine===chromium)await touchChecks(ctx,page,toggle('sec-5-1'));
    await click(page.locator('#scale'));
    const {width,height}=page.viewportSize();
    for(const direction of [1,-1]){
      const start=direction>0 ? .3 : .7;
      for(let i=0;i<6;i++){
        await page.mouse.move(width*start,height*start);
        await page.mouse.down();
        await page.mouse.move(width*(1-start),height*(1-start),{steps:4});
        await page.mouse.up();
      }
      assert(await page.locator('.node .label').evaluateAll(labels=>labels.some(el=>{
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })),name+' empty screen after dragging');
    }
    await click(page.locator('#fit'));
    assert.deepEqual(await progress(),original);
    assert.equal(ctx.pages().length,1);

    // Original questions, English aliases and linked math work offline too.
    await query.fill('从零启动的平均值为什么偏小');
    await click(page.locator('#results button').first());
    await page.locator('#quick math').first().waitFor();
    assert.match(await page.locator('#detailTitle').innerText(),/Adam.*偏差校正/);
    assert.match(await page.locator('#original').innerText(),/从零启动/);
    await query.fill('scaled dot product attention');
    await click(page.locator('#results button').first());
    await page.waitForURL(url('mindmap.html#page-5-4'));
    assert.equal(new URL(page.url()).hash,'#page-5-4');
    await page.locator('#quick math').first().waitFor();
    assert.match(await page.locator('#quick .demo').innerText(),/73.1/);
    assert.match(await page.locator('#quick .idea').innerText(),/方差/);
    assert(await page.locator('#excerpt').isHidden());
    await page.locator('#related a[href="#r05-01"]').waitFor();
    await page.goto(url('mindmap.html#page-5-2'));
    await page.locator('#related a[href="#sec-27-1"]').waitFor();
    assert.match(await page.locator('#excerpt').innerText(),/正温度/);
    await click(page.locator('#jumpRelated'));
    assert(await hit(page.locator('#related a').first()),name+' related section obscured');
    await click(page.locator('#related a[href="#def-10-4"]'));
    await page.locator('#quick math').first().waitFor();
    await click(page.locator('#peek'));
    await page.locator('#excerpt math').first().waitFor();
    assert.equal(await page.locator('#open').getAttribute('href'),'index.html?focus=def-10-4#chapter-0-10');
    await click(page.locator('#related a[href="#base-case-10"]'));
    await page.locator('#related a[href^="#ch-"]').first().waitFor();
    await click(page.locator('#related a[href="#base-quiz-10"]'));
    await page.locator('#excerpt math').first().waitFor();
    assert.match(await page.locator('#excerpt').innerText(),/两条路径/);
    assert.doesNotMatch(await page.locator('#excerpt').innerText(),/提示|答案|解答/);
    await page.goto(url('mindmap.html#work-23-2'));
    await click(page.locator('#related a[href="#sec-23-6"]'));
    await expanded('sec-23-6',true);
    assert.match(await at('page-23-27').innerText(),/生成失败与选择失败/);
    assert.deepEqual(await progress(),original);

    // Local, read-only previews. A numbered question must not include
    // the solution, another question, or the reader's answer controls.
    await page.goto(url('mindmap.html#page-5-3'));
    await page.locator('#quick math').first().waitFor();
    await click(page.locator('#peek'));
    await page.locator('#excerpt p').first().waitFor();
    assert.match(await page.locator('#excerpt').innerText(),/垫子/);
    await click(page.locator('#dismiss'));
    await page.locator('#preview').waitFor({state:'hidden'});
    await click(toggle('page-5-3'));
    await expanded('page-5-3',true);
    await click(at('demo-page-5-3').locator('.label'));
    await page.locator('#quick .demo.chosen').waitFor();
    assert.match(await page.locator('#quick .demo').innerText(),/垫子/);
    assert(await page.locator('#prevCard').isDisabled());
    await click(page.locator('#nextCard'));
    await page.waitForURL(url('mindmap.html#page-5-4'));
    await page.locator('#quick math').first().waitFor();
    assert.match(await page.locator('#quick .demo').innerText(),/73.1/);
    await click(page.locator('#prevCard'));
    await page.waitForURL(url('mindmap.html#page-5-3'));
    await page.locator('#quick .demo').waitFor();
    await click(page.locator('#dismiss'));
    await click(at('page-5-3').locator('.label'));
    await page.locator('#quick .formula math').first().waitFor();
    assert.equal(ctx.pages().length,1);
    await page.goto(url('mindmap.html#q5-1'));
    await page.locator('#excerpt p').first().waitFor();
    assert(await page.locator('#jumpRelated').isHidden());
    assert(await page.locator('#quick').isHidden()&&await page.locator('#cardPager').isHidden());
    for(const id of ['open','dismiss','scale','fit'])assert(await hit(page.locator('#'+id)),name+' obscured '+id);
    assert.match(await page.locator('#excerpt').innerText(),/未来信息/);
    assert.doesNotMatch(await page.locator('#excerpt').innerText(),/解答|协方差/);
    assert.equal(await page.locator('#open').evaluate(a=>a.href),url('read.html?jump=map#review-q5-1'));
    await click(page.locator('#dismiss'));
    await click(page.locator('#palette'));
    assert.equal(await page.locator('html').getAttribute('data-palette'),'day');
    await click(page.locator('#palette'));
    assert.deepEqual(await progress(),original);

    // Reading the linked card is a separate, explicit learning action.
    await page.goto(url('mindmap.html#sec-5-1'));
    await expanded('sec-5-1',true);
    const link = at('e5-1').locator('a[href]');
    assert.equal(await link.evaluate(a=>a.href),url('read.html?jump=map#review-e5-1'));
    const popup = page.waitForEvent('popup');
    await click(link);
    const reader = await popup;
    await reader.locator('#review .rvbox').waitFor();
    assert.equal(new URL(reader.url()).hash,'#review-e5-1');
    await reader.close();
    await expanded('sec-5-1',true);
    if(!options.hasTouch){
      // With all of chapter 9 expanded at once, long edges used to pass
      // behind the shorter chapter 11 and 12 labels.
      await page.goto(url('mindmap.html#ch-9'));
      await expanded('ch-9',true);
      const conflicts=await page.evaluate(()=>{
        const ch=mindTree.children.flatMap(p=>p.children||[]).find(v=>v.id==='ch-9');
        for(const v of ch.children){
          if(v.children)document.querySelector('[data-id="'+v.id+'"] .toggle').click();
          if(v.id.startsWith('topic-')){
            for(const s of v.children)document.querySelector('[data-id="'+s.id+'"] .toggle').click();
          }
        }
        const rects=[...document.querySelectorAll('.node')].map(n=>({
          x:n.offsetLeft,y:n.offsetTop,w:n.offsetWidth,h:n.offsetHeight,id:n.dataset.id
        }));
        const issues=[];
        for(const [i,a] of rects.entries()){
          for(const b of rects.slice(i+1)){
            if(a.x+a.w>b.x&&b.x+b.w>a.x&&a.y+a.h>b.y&&b.y+b.h>a.y)issues.push(a.id+' / '+b.id);
          }
        }
        for(const line of document.querySelectorAll('#wires path')){
          const len=line.getTotalLength(),start=line.getPointAtLength(0),end=line.getPointAtLength(len);
          const others=rects.filter(r=>r.x<end.x&&!(r.x<=start.x&&r.x+r.w>=start.x&&r.y<=start.y&&r.y+r.h>=start.y));
          for(let i=0;i<len;i+=3){
            const {x,y}=line.getPointAtLength(i);
            const rect=others.find(r=>x>r.x&&x<r.x+r.w&&y>r.y&&y<r.y+r.h);
            if(rect){issues.push('line / '+rect.id);break}
          }
        }
        return issues;
      });
      assert.deepEqual(conflicts,[]);
    }
    assert.deepEqual(errors,[]);
    console.log(name,'通过导图入口、分支开合、直达链接、搜索、缩放、例解跳转及进度隔离');
  } finally { await browser.close(); }
}

(async()=>{for(const scenario of cases)await check(scenario)})()
  .catch(error=>{console.error(error);process.exitCode=1});
