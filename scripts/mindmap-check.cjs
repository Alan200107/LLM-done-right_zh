// Optional Playwright regression: node scripts/mindmap-check.cjs [site-root/ | --offline]
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium, webkit, devices} = require('playwright');
const base = process.argv[2] === '--offline' ? new URL('../',pathToFileURL(__filename)) :
  new URL(process.argv[2] || 'http://127.0.0.1:8000/');
const offline = base.protocol === 'file:';
const url = path => new URL(path,base).href;
const cases = [
  ['Chrome',chromium,{viewport:{width:1366,height:860}}],
  ['Android',chromium,devices['Pixel 7']],
  ['iPhone',webkit,devices['iPhone 13']]
];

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
    await zoom('#zoomOut',-1);
    await click(page.locator('#fit'));
    assert.deepEqual(await progress(),original);
    assert.equal(ctx.pages().length,1);

    // Local, read-only previews. A numbered question must not include
    // the solution, another question, or the reader's answer controls.
    await page.goto(url('mindmap.html#page-5-3'));
    await page.locator('#excerpt p').first().waitFor();
    assert.match(await page.locator('#excerpt').innerText(),/垫子/);
    await click(page.locator('#dismiss'));
    await page.locator('#preview').waitFor({state:'hidden'});
    await page.goto(url('mindmap.html#q5-1'));
    await page.locator('#excerpt p').first().waitFor();
    assert.match(await page.locator('#excerpt').innerText(),/未来信息/);
    assert.doesNotMatch(await page.locator('#excerpt').innerText(),/解答|协方差/);
    assert.equal(await page.locator('#open').evaluate(a=>a.href),url('read.html#review-q5-1'));
    await click(page.locator('#dismiss'));
    await click(page.locator('#palette'));
    assert.equal(await page.locator('html').getAttribute('data-palette'),'day');
    await click(page.locator('#palette'));
    assert.deepEqual(await progress(),original);

    // Reading the linked card is a separate, explicit learning action.
    await page.goto(url('mindmap.html#sec-5-1'));
    await expanded('sec-5-1',true);
    const link = at('e5-1').locator('a[href]');
    assert.equal(await link.evaluate(a=>a.href),url('read.html#review-e5-1'));
    const popup = page.waitForEvent('popup');
    await click(link);
    const reader = await popup;
    await reader.locator('#review .rvbox').waitFor();
    assert.equal(new URL(reader.url()).hash,'#review-e5-1');
    await reader.close();
    await expanded('sec-5-1',true);
    assert.deepEqual(errors,[]);
    console.log(name,'通过导图入口、分支开合、直达链接、搜索、缩放、例解跳转及进度隔离');
  } finally { await browser.close(); }
}

(async()=>{for(const scenario of cases)await check(scenario)})()
  .catch(error=>{console.error(error);process.exitCode=1});
