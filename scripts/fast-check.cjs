// Optional browser checks. Use isolated, empty contexts and leave existing readers untouched.
const {chromium, webkit, devices} = require('playwright');
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {pathToFileURL} = require('node:url');
const base = process.argv[2]==='--offline' ? new URL('../',pathToFileURL(__filename)) :
  new URL(process.argv[2] || 'http://127.0.0.1:8000/');
const offline = base.protocol==='file:';
const cases = [
  ['Chrome', chromium, {viewport:{width:1366,height:860}}],
  ['Android', chromium, devices['Pixel 7']],
  ['iPhone', webkit, devices['iPhone 13']]
];

async function test([label, engine, options], desktop) {
  const browser = await engine.launch(engine===chromium && process.env.CHROME_PATH ?
    {executablePath:process.env.CHROME_PATH} : {});
  try {
    const errors = [];
    const settings = {...options, locale:'zh-CN', offline};
    const ctx = await browser.newContext(settings);
    if (offline) ctx.on('request', req => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    ctx.setDefaultTimeout(15000);
    ctx.on('weberror', e => errors.push(e.error().message));
    const page = await ctx.newPage();
    const get = s => page.locator(s).first();
    const go = path => page.goto(new URL(path,base).href, {waitUntil:'domcontentloaded',timeout:35000});
    const click = async s => options.hasTouch ? get(s).tap() : get(s).click();
    if (offline) {
      await go('index.html');
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
      await get('a[href$="projects/fast.html"]').waitFor();
    }
    await go('read.html#c5p7');
    await get('#flag[aria-pressed=false]').waitFor();
    await get('#p7 math').waitFor();
    await click('#flag');
    await get('#flag[aria-pressed=true]').waitFor();
    await go('index.html#unit-5');
    await get('#plan-note').fill('只改未来分数');
    await click('#tick-diagnose');
    const entry = 'a[href$="projects/fast.html"]';
    for (const path of ['index.html#today', 'index.html#plan', 'learn/index.zh.html#jobs']) {
      await go(path);
      await get(entry).waitFor();
      assert.equal(await get(entry).evaluate(a=>a.href),new URL('projects/fast.html',base).href);
    }
    await click(entry);
    await get('#entry summary').waitFor();
    assert.equal(await page.locator('article:visible').count(),31);
    assert.equal(await page.locator('details[open]').count(),0);
    const links = await page.locator('a[data-local]').evaluateAll(nodes=>nodes.map(a=>a.href));
    assert.equal(links.length,4);
    if (offline) {
      const paths = ['tiny-gpt','first-lab'].flatMap(lab=>['README.md','student.py'].map(f=>'projects/'+lab+'/'+f));
      assert.deepEqual(links, paths.map(p=>new URL(p,base).href));
      for (const href of links) assert.ok((await readFile(new URL(href))).length);
    } else if (base.hostname.endsWith('.github.io')) {
      assert(links.every(url=>url.startsWith('https://github.com/Alan200107/LLM-done-right_zh/')));
    }
    await click('.weekLinks a[href="#offline"]');
    await get('#offline[open]').waitFor();
    assert.match(await get('#offline a').getAttribute('href'),/\/archive\/refs\/heads\/main\.zip$/);
    await click('#offline summary');
    await click('#entry summary');
    assert.match(await get('#entry details p').innerText(),/0\.2.*3×4.*在 1 处为 4/);
    assert.equal(await page.locator('article input:checked').count(),0);
    await click('#entry label');
    assert.equal(await page.locator('#entry details[open]').count(),0);
    await page.reload();
    await get('#entry label').waitFor();
    assert(await get('#entry input').isChecked());
    assert.equal(await get('#resume').getAttribute('href'),'#loss');
    await click('#resume');
    assert.equal(new URL(page.url()).hash,'#loss');
    await click('nav a[href="#gpt"]');
    await get('#gpt h2').waitFor();
    assert.equal(await page.locator('article:visible').count(),30);
    assert.equal(await get('#track').inputValue(),'gpt');
    assert.equal(await page.locator('#decoder details[open]').count(),0);
    await click('#g-data summary');
    await click('#g-data label');
    assert.equal(await page.locator('#decoder details[open]').count(),0);
    await page.reload();
    await get('#g-data input:checked').waitFor();
    await click('nav a[href="#lab"]');
    await get('#lab h2').waitFor();
    assert(await get('#lab h2').evaluate(el => el.getBoundingClientRect().top < innerHeight));
    assert.equal(await page.locator('#coding details[open]').count(),0);
    await click('#spec summary');
    await click('#spec label');
    assert.equal(await page.locator('#coding details[open]').count(),0);
    const second = await ctx.newPage();
    await second.goto(new URL('projects/fast.html#lab',base).href);
    assert(await second.locator('#spec input').isChecked());
    await second.locator('#verify label').click();
    assert(await second.locator('#verify input').isChecked());
    // Offline WebKit may not deliver a storage event to the older tab.
    if (!offline) await get('#verify input:checked').waitFor({state:'attached'});
    await second.close();
    const oldBook = () => page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
      .filter(([key])=>!key.startsWith('llm-done-right.fast.'))));
    const original = await oldBook();
    await click('#intro details summary');
    const pending = page.waitForEvent('download');
    await click('#save-fast');
    const backup = await readFile(await (await pending).path());
    const record = JSON.parse(backup);
    assert.deepEqual(record,{format:'llm-fast',version:1,checked:['entry','g-data','spec','verify']});
    assert(await get('#verify input').isChecked());
    await get('#track').selectOption('both');
    assert.equal(await page.locator('article:visible').count(),40);
    await click('#entry label');
    await click('#g-fit label');
    const upload = buffer=>get('#load-fast').setInputFiles({name:'backup.json',mimeType:'application/json',buffer});
    await upload(Buffer.from(JSON.stringify({...record,checked:['entry','bogus']})));
    await page.waitForFunction(()=>document.querySelector('#backup-result').textContent.includes('格式'));
    assert(!await get('#entry input').isChecked());
    await upload(desktop || backup);
    await get('#entry input:checked').waitFor({state:'attached'});
    await page.reload();
    await get('#g-fit input:checked').waitFor();
    assert.equal(await page.locator('article input:checked').count(),5);
    assert.deepEqual(await oldBook(),original);
    // Old checks and backups predate the four corrections. A confirmed check
    // must survive re-import of an old backup, even after a fresh page load.
    const legacy = {...record,checked:['cache','step','identify','witness','pairs','g-debug']};
    const merge = async data => {
      await upload(Buffer.from(JSON.stringify(data)));
      await page.waitForFunction(()=>document.querySelector('#backup-result').textContent.startsWith('已合并'));
    };
    await page.evaluate(()=>localStorage.setItem('llm-done-right.fast.v1.witness','1'));
    await page.reload();
    await get('#recheck a[href="#witness"]').waitFor();
    assert(!await get('#witness input').isChecked());
    assert.equal(await get('#recheck a[href="#cache"]').isVisible(),false);
    await click('#intro details summary');
    await upload(Buffer.from(JSON.stringify({...legacy,confirmed:['entry']})));
    await page.waitForFunction(()=>document.querySelector('#backup-result').textContent.includes('格式'));
    assert(!await get('#pairs input').isChecked());
    await merge(legacy);
    assert.equal(await page.locator('#recheck a:visible').count(),4);
    assert.equal(await page.locator('article input:checked').count(),7);
    assert.equal(await get('#bar').getAttribute('value'),'7');
    for(const id of ['cache','step','identify','witness']){
      assert(!await get('#'+id+' input').isChecked());
      assert.match(await get('#'+id+' > strong').innerText(),/待重测/);
    }
    await click('#recheck a[href="#witness"]');
    assert.equal(await page.locator('#witness details[open]').count(),0);
    await click('#witness summary');
    assert.match(await get('#witness details p').innerText(),/第 2 步已不等价.*第 3 步才错/);
    assert(!await get('#witness input').isChecked());
    await click('#witness label');
    assert.equal(await page.locator('#witness details[open]').count(),0);
    await page.reload();
    await get('#witness input:checked').waitFor();
    await click('#intro details summary');
    await merge(legacy);
    assert(await get('#witness input').isChecked());
    const revisedDownload = page.waitForEvent('download');
    await click('#save-fast');
    const revised = JSON.parse(await readFile(await (await revisedDownload).path()));
    assert.deepEqual(revised.confirmed,['witness']);
    assert(legacy.checked.every(id=>revised.checked.includes(id)));
    await click('#witness label');
    await page.reload();
    assert(!await get('#witness input').isChecked());
    await merge(revised);
    assert(await get('#witness input').isChecked());
    assert.equal(await page.locator('#recheck a:visible').count(),3);
    assert.deepEqual(await oldBook(),original);
    await click('.weekLinks a[href="#two-weeks"]');
    await click('#two-weeks a[href="#pairs"]');
    assert.equal(new URL(page.url()).hash,'#pairs');
    assert.equal(await page.locator('#pairs details[open]').count(),0);
    await click('#pairExercise > summary');
    assert.equal(await page.locator('#pairs #pairExercise details[open]').count(),0);
    await click('#pairExercise details summary');
    const pairTab = ctx.waitForEvent('page');
    await click('#pairExercise a[href="index.html#paired"]');
    const pairs = await pairTab;
    await pairs.locator('#pairRows tr').first().waitFor();
    assert.equal(await pairs.locator('#pairRows tr').count(),5);
    assert.match(await pairs.locator('#poolBoundary').innerText(),/前 20 项.*21\/24.*87\.5%/);
    assert.match(await pairs.locator('#pairRows tr').first().innerText(),/0\.009425/);
    assert.equal(await pairs.locator('#revisit button').count(),2);
    await pairs.locator('#revisit button').first().click();
    assert.equal(await pairs.locator('#case').inputValue(),'1');
    await pairs.locator('#pairMethod').selectOption('reverse');
    assert.match(await pairs.locator('#poolBoundary').innerText(),/前 5 项.*17\/24.*70\.8%/);
    assert.equal(await pairs.locator('#revisit button').count(),4);
    await pairs.locator('#pairMethod').selectOption('submission');
    assert.match(await pairs.locator('#poolBoundary').innerText(),/前 5 项.*17\/24.*70\.8%/);
    assert.equal(await pairs.locator('#revisit button').count(),3);
    assert(await pairs.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await pairs.locator('#paired a[href="fast.html#pairExercise"]').click();
    await pairs.locator('#pairs #pairExercise[open]').waitFor();
    assert.equal(await pairs.locator('#pairExercise details[open]').count(),0);
    await pairs.close();
    await click('#orderExercise > summary');
    assert.equal(await page.locator('#orderExercise details[open]').count(),0);
    const proofTab = ctx.waitForEvent('page');
    await click('#orderExercise a[href="index.html#sensitivity"]');
    const proof = await proofTab;
    await proof.locator('#sensitivityRows tr').first().waitFor();
    const surface = proof.locator('#decision p').first(), qwen = proof.locator('#decision p').last();
    assert.match(await surface.innerText(),/接单率 18\/18（100%）　选择性风险 50%/);
    await proof.locator('#cut').fill('0.5');
    assert.match(await surface.innerText(),/接单率 0\/18（0%）　选择性风险 未定义（全拒答）/);
    await proof.locator('#tie').selectOption('random');
    assert.match(await qwen.innerText(),/选择性风险 48\.15%/); // (18 − 28/3) / 18
    await proof.locator('#tie').selectOption('reject');
    assert.match(await qwen.innerText(),/接单率 3\/18（16\.67%）/);
    assert.doesNotMatch(await proof.locator('#decision').innerText(),/NaN|Infinity/);
    const policy = proof.locator('#policy');
    assert.match(await proof.locator('#sensitivityRows tr').nth(1).innerText(),/11 \/ 7 \/ 0/);
    await policy.selectOption('surface@0.5');
    assert.equal(await proof.locator('#sensitivityRows tr').count(),5);
    assert.match(await proof.locator('#sensitivityRows tr').last().innerText(),/0 \/ 0 \/ 18/);
    await policy.selectOption('vote');
    await proof.locator('#inspectVote').click();
    assert.match(await proof.locator('#position').innerText(),/题 3\/18/);
    await proof.locator('#inspectTie').click();
    await proof.locator('[data-step="1"]').click();
    assert.match(await proof.locator('#explain').innerText(),/答对了/);
    assert.match(await proof.locator('#explain').innerText(),/字符分类器.*有效分 0\.\d{6}。/);
    assert(await proof.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await proof.goto(new URL('projects/fast.html#orderExercise',base).href);
    await proof.locator('#pairs #orderExercise[open]').waitFor();
    assert.equal(await proof.locator('#orderExercise details[open]').count(),0);
    await proof.close();
    await click('[data-theme-switch]');
    assert.equal(await page.evaluate(()=>{
      document.querySelectorAll('details').forEach(d=>d.open=true);
      return document.documentElement.scrollWidth <= innerWidth+1;
    }),true);
    const child = ctx.waitForEvent('page');
    await click('#mask a');
    const dest = await child;
    await dest.locator('#step-read-2 h4').waitFor();
    assert.match(await dest.locator('#step-read-2 h4').textContent(),/掩码/);
    await dest.close();
    assert.match(await get('#identify > p').innerText(),/已比较的两对/);
    assert.match(await get('#witness > p').innerText(),/等价/);
    await go('learn/index.zh.html#work-25-4');
    await get('.questionBody').waitFor();
    assert.equal(await page.locator('.sheet .answer[open]').count(),0);
    await click('.sheet .answer summary');
    await get('.answer .steps').waitFor();
    assert.match(await get('.answer .steps').innerText(),/甲为 0\/0，未定义。乙为 0\/50=0/);
    await go('index.html#unit-5');
    await get('#tick-diagnose').waitFor({state:'attached'});
    assert.equal(await get('#plan-note').inputValue(),'只改未来分数');
    assert(await get('#tick-diagnose').isChecked());
    await go('index.html#bookmarks');
    await click('a[href*="jump=fav0"]');
    await get('#flag[aria-pressed=true]').waitFor();
    assert.match(new URL(page.url()).hash,/^#c5p7/);
    if (offline) {
      await go('read.html#backup');
      const download=page.waitForEvent('download');
      await click('#export');
      const book=await readFile(await (await download).path());
      const clean=await browser.newContext(settings);
      const fresh=await clean.newPage();
      await fresh.goto(new URL('read.html#backup',base).href);
      await fresh.locator('#loadFile').setInputFiles({name:'book.json',mimeType:'application/json',buffer:book});
      await fresh.locator('#merge').click();
      await fresh.goto(new URL('index.html#unit-5',base).href);
      assert.equal(await fresh.locator('#plan-note').inputValue(),'只改未来分数');
      assert(await fresh.locator('#tick-diagnose').isChecked());
      await fresh.goto(new URL('projects/fast.html#lab',base).href);
      assert.equal(await fresh.locator('article input:checked').count(),0);
      await fresh.locator('#load-fast').setInputFiles({name:'fast.json',mimeType:'application/json',buffer:desktop||backup});
      await fresh.locator('#spec input:checked').waitFor();
      await fresh.reload();
      await fresh.locator('#verify input:checked').waitFor();
      assert.equal(await fresh.locator('article input:checked').count(),4);
      await fresh.goto(new URL('read.html#c5p7',base).href);
      await fresh.locator('#flag[aria-pressed=true]').waitFor();
      await clean.close();
    }
    assert.deepEqual(errors,[]);
    console.log(label, '通过快速路线、旧勾选重测与备份合并、核对折叠、跨页记录、原教材书签回跳');
    return backup;
  } finally {
    await browser.close();
  }
}
(async()=>{
  const desktop = await test(cases[0]);
  for(const row of cases.slice(1)) await test(row,desktop);
})().catch(e=>{console.error(e);process.exitCode=1});
