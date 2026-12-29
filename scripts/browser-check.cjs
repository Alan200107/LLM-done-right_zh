// Optional end-to-end tests. Only fresh, isolated browser contexts are used.
const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const base=new URL(process.argv[2]||'http://127.0.0.1:8000/');
const scenarios=[
  ['Chrome',chromium,{viewport:{width:1440,height:900}}],
  ['Android',chromium,devices['Pixel 7']],
  ['iPhone',webkit,devices['iPhone 13']]
];
async function test([label,engine,options],desktopBackup){
  const browser=await engine.launch(engine===chromium&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{});
  const errors=[];
  const context=async()=>{
    const c=await browser.newContext({...options,locale:'zh-CN',timezoneId:'Asia/Shanghai'});
    c.setDefaultTimeout(12000);
    c.setDefaultNavigationTimeout(30000);
    c.on('weberror',e=>errors.push(e.error().message));
    return c;
  };
  try{
    const c=await context(),page=await c.newPage(),mobile=!!options.hasTouch;
    const get=s=>page.locator(s).first();
    const click=async s=>{
      const l=typeof s==='string'?get(s):s;
      if(mobile)await l.tap();else await l.click();
    };
    const part=k=>get('textarea[data-field="'+k+'"]');
    const openTitle=t=>click(page.locator('main summary').filter({hasText:t}).first());
    async function go(hash){
      await page.goto(new URL('#'+hash,base).href);
      await page.locator(hash.startsWith('work-')?'.stageNav .current[href="#'+hash+'"]':'main h1').waitFor();
      await page.waitForFunction(h=>typeof view!=='undefined'&&view===h,hash);
    }
    const download=async s=>{
      const pending=page.waitForEvent('download');
      await click(s);
      return readFile(await (await pending).path(),'utf8');
    };
    const day=Date.parse('2026-05-12T15:58:00Z');
    await page.clock.setFixedTime(new Date(day));
    await go('work-5-0');
    await click('#diagnose fieldset:first-child label');
    await click('#diagnose fieldset:nth-child(2) label');
    await page.reload();
    assert.equal(await page.locator('#diagnose :checked').count(),2);
    assert.equal(await page.locator('#feedbackBox h2').count(),0);
    await click('#diagnose fieldset:nth-child(3) label');
    await click('#diagnose button');
    assert.equal(await page.locator('#feedbackBox .explanation').count(),3);
    await page.reload();
    assert.equal(await get('#feedbackBox details').getAttribute('open'),null);
    await openTitle('上次诊断');
    assert.match(await get('#feedbackBox').innerText(),/正确选项/);
    await go('bank');
    await get('#scope').selectOption('5');
    const entry=get('#entries a[href="#work-24-5"]');
    await entry.scrollIntoViewIfNeeded();
    await click(entry);
    await get('.sheet .questionBody').waitFor();
    await page.goBack();
    await entry.waitFor();
    await page.waitForFunction(()=>document.activeElement?.hash==='#work-24-5');
    const box=await entry.boundingBox();
    assert.ok(box.y>=0&&box.y<page.viewportSize().height);
    await go('work-5-5');
    if(!mobile){
      await get('.skip').focus();await page.keyboard.press('Enter');
      assert.equal(new URL(page.url()).hash,'#work-5-5');
      assert.ok(await get('#content').evaluate(el=>el===document.activeElement));
    }
    if(mobile){
      const button=get('.questionBody [data-act="wrap"]');
      await click(button);assert.ok(await get('.questionBody .linear pre').isVisible());
      await click(button);
    }
    await part('draft').fill('保留前缀 <k>，核对分母。');
    await part('more').fill('变式先排除全遮挡行');
    await openTitle('提示 1');
    assert.equal(await page.locator('.sheet details[open]').count(),1);
    await openTitle('提示 2');
    assert.equal(await page.locator('.sheet .answer[open]').count(),0);
    await openTitle('查看分步解析');
    await get('.answer .steps').waitFor();
    assert.ok(await page.locator('.answer .steps li').count()>=3);
    await openTitle('核对变式答案');
    assert.equal(await page.locator('.sheet .answer[open]').count(),2);
    await click('[data-act=star]');
    await click('[data-act=rate3]');await click('[data-act=rate1]');
    await page.reload();
    assert.equal(await part('draft').inputValue(),'保留前缀 <k>，核对分母。');
    assert.equal(await part('more').inputValue(),'变式先排除全遮挡行');
    assert.equal(await get('.star').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.sheet details[open]').count(),0);
    assert.match(await get('#grading').innerText(),/最近 1 次/);
    await go('work-5-8');
    await click('[data-act=round1]');await part('more').fill('第二轮');
    await click('[data-act=round2]');await part('note').fill('第三轮');
    await page.reload();
    assert.ok(await part('note').isVisible());
    assert.equal(await part('more').inputValue(),'第二轮');
    await go('work-5-7');
    await part('draft').fill('上轮预判');await part('more').fill('上轮测量');
    await openTitle('展开验收清单');await click('#checks label');
    await openTitle('评审追问');await openTitle('核对评审思路');
    assert.ok(await get('details[open] .answer[open]').isVisible());
    await click('[data-act=rate1]');
    assert.match(await download('[data-act=download]'),/上轮测量/);
    await go('drills');
    if(mobile)assert.ok((await get('#scope').boundingBox()).height>=44);
    await get('#scope').selectOption('2');await get('#pickChapter').selectOption('3');
    await go('work-5-5');await openTitle('查看分步解析');
    // Simulate returning to the same tab after local midnight, not a new page load.
    await page.clock.setFixedTime(new Date(day+4*60*1000));
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    assert.equal(await part('draft').inputValue(),'');
    assert.equal(await page.locator('.sheet details[open]').count(),0);
    await go('today');await click('.heading a[data-scope="0"]');
    await get('#entries').waitFor();
    assert.equal(await page.locator('#entries a').count(),2);
    await click('#entries a[href="#work-5-7"]');
    await part('draft').fill('新一轮');
    await click('[data-act=rate2]');
    await page.reload();
    assert.equal(await part('more').inputValue(),'');
    assert.equal(await page.locator('#checks :checked').count(),0);
    const report=await download('[data-act=download]');
    assert.match(report,/新一轮/);assert.doesNotMatch(report,/上轮测量|上轮预判|\[x\]/);
    assert.match(await get('#grading').innerText(),/最近 2 次/);
    await go('work-5-5');
    await openTitle('上次作答 · 我的作答');
    assert.match(await get('details.previous').innerText(),/核对分母/);
    await click('[data-act=cancel]');
    assert.doesNotMatch(await get('.sheet .kicker').innerText(),/已到期/);
    await go('bookmarks');await click('a[data-scope="2"]');
    await get('#entries a[href="#work-5-5"]').waitFor();
    await go('work-3-0');await click('#diagnose label');
    await page.goto(new URL('read.html#backup',base).href);
    const backup=await download('#export');
    const portable=JSON.parse(backup).training.items;
    assert.deepEqual(portable['work-3-0'].pending,[0,-1,-1]);
    assert.equal(portable['work-5-7'].log.length,2);
    assert.equal(portable['work-5-5'].at,0);
    // On phones, import the file actually exported by the desktop scenario.
    const other=await context(),second=await other.newPage();
    await second.goto(new URL('read.html#backup',base).href);
    await second.locator('#loadFile').setInputFiles({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(desktopBackup||backup)});
    await second.locator('#merge').click();
    await second.goto(new URL('learn/index.zh.html#work-5-8',base).href);
    const note=second.locator('textarea[data-field=note]');
    await note.waitFor();
    assert.equal(await note.inputValue(),'第三轮');
    await second.goto(new URL('learn/index.zh.html#work-3-0',base).href);
    await second.locator('#diagnose input:checked').waitFor();
    await second.goto(new URL('learn/index.zh.html#work-5-5',base).href);
    await second.locator('.star[aria-pressed=true]').waitFor();
    assert.equal(await second.locator('textarea[data-field=draft]').inputValue(),'保留前缀 <k>，核对分母。');
    await second.goto(new URL('learn/index.zh.html#work-5-7',base).href);
    await second.locator('.sheet #grading summary').waitFor();
    assert.match(await second.locator('#grading').innerText(),/最近 2 次/);
    assert.deepEqual(errors,[]);
    console.log(label,'通过诊断、导航、分级提示、解析、草稿、复习、报告和备份还原');
    return backup;
  }finally{await browser.close()}
}
(async()=>{
  const backup=await test(scenarios[0]);
  for(const scenario of scenarios.slice(1))await test(scenario,backup);
})().catch(e=>{console.error(e);process.exitCode=1});
