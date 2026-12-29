// Optional network integration checks. Fresh isolated readers, no existing account data.
const {chromium,webkit,devices} = require('playwright');
const assert = require('node:assert/strict');
const root = new URL(process.argv[2] || 'http://127.0.0.1:8000/');
const expected = new Map([
  ['quantitative-finance#fast', /第一周.*12 小时/],
  ['quantitative-finance#quick', /四笔机会/],
  ['quantitative-finance#s4.1', /同一天能少错多少/],
  ['quantitative-finance#factors2', /同一组残差/],
  ['quantitative-finance#train', /逐折训练与同成本比较/],
  ['operations-research#fast', /从能证明的那一步开始/],
  ['operations-research#ch05-s12', /动手实验/],
  ['operations-research#cC-s7', /用相同日志回放四种策略/]
]);

async function verify([label,engine,options]) {
  const b=await engine.launch(engine===chromium && process.env.CHROME_PATH ?
    {executablePath:process.env.CHROME_PATH}:{});
  try {
    const ctx=await b.newContext({...options,locale:'zh-CN'});
    ctx.setDefaultTimeout(18000);
    const p=await ctx.newPage();
    const fast=new URL('projects/fast.html',root).href;
    const open = async hash => {
      await p.goto(fast+hash,{waitUntil:'domcontentloaded',timeout:35000});
      await p.locator('#entry input').waitFor({state:'attached'});
    };
    const action = async loc => options.hasTouch ? loc.tap() : loc.click();
    await open('');
    await action(p.locator('.weekLinks a[href="#entry"]'));
    assert.equal(new URL(p.url()).hash,'#entry');
    await action(p.locator('#entry label'));
    await action(p.locator('.weekLinks a[href="#two-weeks"]'));
    await p.locator('#two-weeks[open] .agenda').first().waitFor();
    for(const id of ['gpt','lab']){
      await action(p.locator('#two-weeks a[href="#'+id+'"]'));
      await p.locator('#'+id+' h2').waitFor();
      assert.equal(new URL(p.url()).hash,'#'+id);
    }
    await open('#two-weeks');
    await p.reload({waitUntil:'domcontentloaded'});
    const panel=p.locator('#two-weeks[open]');
    await panel.waitFor();
    await action(panel.locator('summary').first());
    await action(p.locator('.weekLinks a[href="#two-weeks"]'));
    await panel.waitFor();
    assert(await p.locator('#entry input').isChecked());
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const links=panel.locator('a[href^="https://"]');
    assert.equal(await links.count(),expected.size);
    const seen=new Set();
    for(const link of await links.all()){
      const url=new URL(await link.getAttribute('href'));
      const key=url.pathname.slice(1).replace('-done-right_zh/','')+url.hash;
      assert.equal(url.origin,'https://alan200107.github.io');
      assert(expected.has(key));
      const pending=ctx.waitForEvent('page');
      await action(link);
      const tab=await pending;
      await tab.waitForLoadState('domcontentloaded');
      await tab.waitForFunction(id=>{
        const el=document.getElementById(id);
        if(!el)return false;
        const r=el.getBoundingClientRect();
        return r.height>0 && r.top>=-2 && r.top<innerHeight;
      },url.hash.slice(1));
      assert.equal(tab.url(),url.href);
      const node=tab.locator('[id="'+url.hash.slice(1)+'"]');
      assert.match((await node.innerText()).replace(/\s+/g,' '),expected.get(key));
      await tab.close();
      seen.add(key);
    }
    assert.equal(seen.size,expected.size);
    assert(await p.locator('#entry input').isChecked());
    console.log(label, '两周入口、两个周末、8 个跨书链接和已有勾选全部通过');
  } finally { await b.close(); }
}
(async()=>{
  for(const row of [['Chrome',chromium,{viewport:{width:1366,height:860}}],
                    ['Android',chromium,devices['Pixel 7']],['iPhone',webkit,devices['iPhone 13']]])
    await verify(row);
})().catch(e=>{console.error(e);process.exitCode=1});
