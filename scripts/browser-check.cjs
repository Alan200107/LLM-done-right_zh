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
    async function verifyPrint(group,marker){
      await page.emulateMedia({media:'print'});
      await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
      try{
        assert.equal(await page.locator('.stageNav:visible,.move:visible,.workLinks:visible,.grade:visible').count(),0);
        const picked=get(group+' input:checked');
        assert.ok(await picked.isVisible());
        assert.ok(await picked.evaluate(el=>getComputedStyle(el.nextElementSibling,'::before').content).then(s=>s.includes(marker)));
        if(group==='#checks'){
          const printed=get('textarea[data-field=more]+.printDraft');
          assert.ok(await printed.isVisible());
          assert.equal(await printed.textContent(),await part('more').inputValue());
        }
      }finally{
        await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
        await page.emulateMedia({media:'screen'});
      }
      assert.equal(await page.locator('.printDraft').count(),0);
    }
    const day=Date.parse('2026-05-12T15:58:00Z');
    await page.clock.setFixedTime(new Date(day));
    await go('today');
    assert.equal(await page.locator('.unitRow:visible').count(),20);
    assert.equal(await get('.unitRow').evaluate(el=>getComputedStyle(el).display),'flex');
    await click('.electives summary');
    assert.equal(await page.locator('.unitRow:visible').count(),28);
    await go('routes');
    assert.equal(await page.locator('.station:visible').count(),20);
    await click('.electives summary');
    assert.equal(await page.locator('.station:visible').count(),28);
    await click('.station[href="#chapter-7"]');
    await get('.heading a[href="#chapter-9"]').waitFor();
    await go('work-7-8');
    await click('.move a[href="#work-9-0"]');
    await get('.stageNav .current[href="#work-9-0"]').waitFor();
    const reader=await c.newPage();
    for(const [prev,n] of [[7,9],[9,11],[12,15],[15,18],[25,27]]){
      await reader.goto(new URL('read.html#c'+n+'p2',base).href);
      await reader.waitForFunction(n=>typeof active!=='undefined'&&active===n&&!navLock,n);
      const link=reader.locator('#p2 .needs .handoff a');
      assert.ok((await link.getAttribute('href')).startsWith('#c'+prev+'p'));
      assert.match(await reader.locator('.jumpEnd a[data-resume="'+prev+'"]').innerText(),/主线/);
      assert(await reader.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await link.click();
      await reader.waitForFunction(n=>active===n&&!navLock,prev);
    }
    await reader.goto(new URL('read.html#review-e15-6',base).href);
    const related=reader.locator('#review .egnext');
    await related.first().waitFor();
    assert.match(await related.last().innerText(),/选读延伸/);
    await related.first().click();
    await reader.locator('#review .egflow [data-rbook^="18-"]').first().waitFor();
    await reader.goto(new URL('read.html#c23p32',base).href);
    await reader.waitForFunction(()=>active===23&&!navLock);
    assert.equal(await reader.locator('#reader .hintButton').count(),12);
    const hintButton=reader.locator('button[data-hint="hint-book-23-6"]');
    await click(hintButton);
    const hint=await reader.locator('#hint-book-23-6').innerText();
    assert.match(hint,/翻转/);
    assert.equal(await hintButton.getAttribute('aria-expanded'),'true');
    await click(hintButton);
    assert(await reader.locator('#hint-book-23-6').isHidden());
    await reader.goto(new URL('read.html#review-q23-6',base).href);
    await click(reader.locator('#review .hintButton'));
    assert.equal(await reader.locator('#hint-card-23-6').innerText(),hint);
    assert(await reader.locator('#rvSol').isHidden());
    assert.equal(await reader.evaluate(()=>revState().show),false);
    await click(reader.locator('#review .rvshow'));
    assert(await reader.locator('#rvSol').isVisible());
    assert.match(await reader.locator('#rvSol').innerText(),/标准误估计/);
    await reader.goto(new URL('read.html#c5p2',base).href);
    await reader.waitForFunction(()=>typeof active!=='undefined'&&active===5&&!navLock);
    const checkpoint=reader.locator('#p2 a[href*="~"]');
    const dest=await checkpoint.getAttribute('href');
    await checkpoint.click();
    await reader.waitForFunction(pid=>!navLock&&capture()?.pid===pid,dest.split('~')[1]);
    await reader.reload();
    await reader.waitForFunction(pid=>typeof active!=='undefined'&&active===5&&!navLock&&capture()?.pid===pid,dest.split('~')[1]);
    await reader.locator('#p4 .worked button[data-recap="e5-1"]').click();
    await reader.locator('#review .egflow').waitFor();
    assert.equal(await reader.locator('#p4 .worked strong').count(),0);
    assert.match(await reader.locator('#review .rvt').innerText(),/bank/);
    await reader.close();
    await page.bringToFront();
    await go('quiz');
    await get('#chapterfilter').selectOption('-1');
    assert.equal(await page.locator('#selection .line').count(),240);
    await click('#selection a[href$="#review-q7-11"]');
    await get('#hint-card-7-11').waitFor({state:'attached'});
    await page.keyboard.press('ArrowRight');
    await get('#hint-card-9-0').waitFor({state:'attached'});
    await click('#rvHead [data-rc="index"]');
    assert.equal(await get('#rvChapter').inputValue(),'-1');
    assert.equal(await page.locator('#rvList .rvrow').count(),240);
    await go('jobs');
    await get('#pickChapter').selectOption('-1');
    assert.equal(await page.locator('#entries .problemLink').count(),20);
    await click('[data-pick="1"]');
    assert.equal(await page.locator('#entries .problemLink').count(),10);
    await get('#scope').selectOption('0');
    await get('#pickChapter').selectOption('0');
    await go('work-5-0');
    await click('#diagnose fieldset:first-child label');
    await click('#diagnose fieldset:nth-child(2) label');
    await page.reload();
    assert.equal(await page.locator('#diagnose :checked').count(),2);
    await verifyPrint('#diagnose','已选');
    assert.equal(await page.locator('#feedbackBox h2').count(),0);
    await click('#diagnose fieldset:nth-child(3) label');
    await click('#diagnose button');
    assert.equal(await page.locator('#feedbackBox .explanation').count(),3);
    await page.reload();
    assert.equal(await get('#feedbackBox details').getAttribute('open'),null);
    await openTitle('上次诊断');
    assert.match(await get('#feedbackBox').innerText(),/正确选项/);
    await go('bank');
    await get('#pickChapter').selectOption('-2');
    assert.equal(await page.locator('#entries .problemLink').count(),48);
    await get('#pickChapter').selectOption('-1');
    assert.equal(await page.locator('#entries .problemLink').count(),120);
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
    // A previous question must not override filters changed after going Back.
    await get('#scope').selectOption('1');
    await get('#pickChapter').selectOption('5');
    await get('#kw').fill('注意力');
    if(mobile){await click('.menu');await click('#side [href="#jobs"]')}
    else await click('.top nav [href="#jobs"]');
    await get('[data-pick]').waitFor();
    await page.goBack();
    await get('#entries a[href="#work-5-1"]').waitFor();
    assert.deepEqual(await page.locator('.selectors>*').evaluateAll(els=>els.map(el=>el.value)),['1','5','注意力']);
    // A same-origin write should update the list without detaching the search field.
    const background=await c.newPage();
    await background.goto(new URL('#work-5-1',base).href);
    await page.bringToFront();
    const search=await get('#kw').elementHandle();
    await search.evaluate(el=>{el.focus();el.setSelectionRange(1,2)});
    await background.locator('[data-act=star]').click();
    await page.bringToFront();
    await page.waitForFunction(()=>document.querySelector('#entries a[href="#work-5-1"]')?.textContent.includes('★'));
    assert.deepEqual(await search.evaluate(el=>[el.isConnected,el===document.activeElement,el.selectionStart,el.selectionEnd]),[true,true,1,2]);
    await background.close();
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
    await go('work-4-7');
    await part('draft').fill('旧预测');await part('more').fill('旧测量');await part('note').fill('旧结论');
    await openTitle('展开验收清单');await click('#checks label');
    await verifyPrint('#checks','已核验');
    await click('[data-act=rate1]');
    await click('[data-act=cancel]'); // Before the due date, preserve the active attempt.
    assert.match(await download('[data-act=download]'),/旧测量/);
    await click('[data-act=rate1]');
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
    assert.equal(await page.locator('#entries a').count(),3);
    await click('#entries a[href="#work-5-7"]');
    await part('draft').fill('新一轮');
    await click('[data-act=cancel]');
    assert.equal(await part('draft').inputValue(),'新一轮');
    assert.doesNotMatch(await download('[data-act=download]'),/上轮测量|上轮预判|\[x\]/);
    await click('[data-act=rate2]');
    await page.reload();
    assert.equal(await part('more').inputValue(),'');
    assert.equal(await page.locator('#checks :checked').count(),0);
    const report=await download('[data-act=download]');
    assert.match(report,/新一轮/);assert.doesNotMatch(report,/上轮测量|上轮预判|\[x\]/);
    assert.match(await get('#grading').innerText(),/最近 2 次/);
    // Cancel BEFORE the first edit. Clearing at must not resurrect the previous answers.
    await go('work-4-7');
    await click('[data-act=cancel]');
    await page.reload();
    for(const k of ['draft','more','note'])assert.equal(await part(k).inputValue(),'');
    assert.equal(await page.locator('#checks :checked').count(),0);
    assert.equal(await page.locator('details.previous:not([open])').count(),3);
    await part('draft').fill('只填本轮预判');
    const cancelled=await download('[data-act=download]');
    assert.match(cancelled,/只填本轮预判/);
    assert.doesNotMatch(cancelled,/旧预测|旧测量|旧结论|\[x\]/);
    await go('work-5-5');
    await openTitle('上次作答 · 我的作答');
    assert.match(await get('details.previous').innerText(),/核对分母/);
    await click('[data-act=cancel]');
    assert.doesNotMatch(await get('.sheet .kicker').innerText(),/已到期/);
    assert.equal(await part('draft').inputValue(),'');
    assert.ok(await get('details.previous').isVisible());
    await go('bookmarks');await click('a[data-scope="2"]');
    await get('#entries a[href="#work-5-5"]').waitFor();
    await go('work-3-0');await click('#diagnose label');
    await go('plan');
    assert.equal(await page.locator('.unitPlanRow').count(),28);
    await click('.unitPlanRow[href="#unit-5"]');
    await get('#tick-diagnose').waitFor();
    assert.equal(await page.locator('.planStep').count(),10);
    await click('#tick-diagnose');
    await get('#plan-report').fill('未来项不能进入分母。');
    await get('#plan-note').fill('先写清可见集合。');
    await get('#plan-minutes').fill('138');
    assert.match(await get('#unitBudget').innerText(),/22 分钟/);
    await page.reload();
    assert(await get('#tick-diagnose').isChecked());
    assert.equal(await get('#plan-note').inputValue(),'先写清可见集合。');
    assert.equal(await page.locator('.planAnswer[open]').count(),0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('#step-math a.planTask');
    await get('.questionBody').waitFor();
    await page.goBack();
    await get('#step-math').waitFor();
    await page.waitForFunction(()=>location.hash==='#unit-5-math'&&document.activeElement?.id==='step-math');
    await click('#step-applied a.planTask');
    await click('.planJump[href="#unit-5-applied"]');
    await get('#step-applied').waitFor();
    await click('#step-proof summary');
    assert.equal(await page.locator('.planProof li:visible').count(),4);
    await click('#step-proof details:last-of-type summary');
    await click('.planPages a');
    await page.locator('#p3 .planRead').waitFor();
    await click('#p3 .planRead a');
    await page.waitForFunction(()=>active===5&&page===4&&!navLock);
    await click('#p8 .planRead a:last-child');
    await get('#step-proof').waitFor();
    assert.equal(new URL(page.url()).hash,'#unit-5-proof');
    assert.equal(await get('#plan-report').inputValue(),'未来项不能进入分母。');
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
    await second.goto(new URL('learn/index.zh.html#unit-5',base).href);
    assert.equal(await second.locator('#plan-minutes').inputValue(),'138');
    assert.equal(await second.locator('#plan-report').inputValue(),'未来项不能进入分母。');
    assert(await second.locator('#tick-diagnose').isChecked());
    await second.goto(new URL('learn/index.zh.html#work-5-8',base).href);
    const note=second.locator('textarea[data-field=note]');
    await note.waitFor();
    assert.equal(await note.inputValue(),'第三轮');
    await second.goto(new URL('learn/index.zh.html#work-3-0',base).href);
    await second.locator('#diagnose input:checked').waitFor();
    await second.goto(new URL('learn/index.zh.html#work-5-5',base).href);
    await second.locator('.star[aria-pressed=true]').waitFor();
    assert.equal(await second.locator('textarea[data-field=draft]').inputValue(),'');
    assert.match(await second.locator('details.previous').first().textContent(),/保留前缀 <k>，核对分母。/);
    await second.goto(new URL('learn/index.zh.html#work-5-7',base).href);
    await second.locator('.sheet #grading summary').waitFor();
    assert.match(await second.locator('#grading').innerText(),/最近 2 次/);
    assert.deepEqual(errors,[]);
    console.log(label,'通过精编全书、诊断、导航、分级提示、解析、草稿、复习、报告和备份还原');
    return backup;
  }finally{await browser.close()}
}
(async()=>{
  const backup=await test(scenarios[0]);
  for(const scenario of scenarios.slice(1))await test(scenario,backup);
})().catch(e=>{console.error(e);process.exitCode=1});
