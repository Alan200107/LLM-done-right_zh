// Optional browser checks. Use isolated, empty contexts and leave existing readers untouched.
const {chromium, webkit, devices} = require('playwright');
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const base = new URL(process.argv[2] || 'http://127.0.0.1:8000/');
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
    const ctx = await browser.newContext({...options, locale:'zh-CN'});
    ctx.setDefaultTimeout(15000);
    ctx.on('weberror', e => errors.push(e.error().message));
    const page = await ctx.newPage();
    const get = s => page.locator(s).first();
    const go = path => page.goto(new URL(path,base).href, {waitUntil:'domcontentloaded',timeout:35000});
    const click = async s => options.hasTouch ? get(s).tap() : get(s).click();
    await go('read.html#c5p7');
    await get('#flag[aria-pressed=false]').waitFor();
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
    await click('#entry summary');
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
    await click('#g-data label');
    await page.reload();
    await get('#g-data input:checked').waitFor();
    await click('nav a[href="#lab"]');
    await get('#lab h2').waitFor();
    assert(await get('#lab h2').evaluate(el => el.getBoundingClientRect().top < innerHeight));
    await click('#spec label');
    const second = await ctx.newPage();
    await second.goto(new URL('projects/fast.html#lab',base).href);
    assert(await second.locator('#spec input').isChecked());
    await second.locator('#verify label').click();
    await get('#verify input:checked').waitFor({state:'attached'});
    await second.close();
    await get('#track').selectOption('both');
    assert.equal(await page.locator('article:visible').count(),40);
    const oldBook = () => page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
      .filter(([key])=>!key.startsWith('llm-done-right.fast.'))));
    const original = await oldBook();
    await click('#intro details summary');
    const pending = page.waitForEvent('download');
    await click('#save-fast');
    const backup = await readFile(await (await pending).path());
    const record = JSON.parse(backup);
    assert.deepEqual(record,{format:'llm-fast',version:1,checked:['entry','g-data','spec','verify']});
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
    await click('#pairExercise > summary');
    assert.equal(await page.locator('#pairs #pairExercise details[open]').count(),0);
    await click('#pairExercise details summary');
    const pairTab = ctx.waitForEvent('page');
    await click('#pairExercise a[href="index.html#paired"]');
    const pairs = await pairTab;
    await pairs.locator('#pairRows tr').first().waitFor();
    assert.equal(await pairs.locator('#pairRows tr').count(),5);
    assert.match(await pairs.locator('#pairRows tr').first().innerText(),/0\.009425/);
    assert.equal(await pairs.locator('#revisit button').count(),2);
    await pairs.locator('#revisit button').first().click();
    assert.equal(await pairs.locator('#case').inputValue(),'1');
    await pairs.locator('#pairMethod').selectOption('reverse');
    assert.equal(await pairs.locator('#revisit button').count(),4);
    await pairs.locator('#pairMethod').selectOption('submission');
    assert.equal(await pairs.locator('#revisit button').count(),3);
    assert(await pairs.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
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
    assert.deepEqual(errors,[]);
    console.log(label, '通过快速路线、核对折叠、跨页记录、原教材书签回跳');
    return backup;
  } finally {
    await browser.close();
  }
}
(async()=>{
  const desktop = await test(cases[0]);
  for(const row of cases.slice(1)) await test(row,desktop);
})().catch(e=>{console.error(e);process.exitCode=1});
