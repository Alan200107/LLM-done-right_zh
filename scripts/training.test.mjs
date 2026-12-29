import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const key='llm-done-right.zh.2';
const source=name=>readFileSync(new URL('../assets/'+name+'.js',import.meta.url),'utf8');
const sample={last:'work-5-8',items:{
  'work-5-0':{time:45,star:true,at:0,answers:[1,2,1],pending:[0,-1,2],pendingAt:45},
  'work-5-7':{time:70,star:false,at:90,cycle:50,checks:[true,false,false,true],checksAt:65,
    draft:'本次预测',draftAt:55,more:'上一轮测量',moreAt:10,note:'待核对',noteAt:64,log:[[20,1],[70,2]]},
  'work-5-8':{time:80,star:false,at:0,round:2,roundAt:80,cycle:75}
}};

// Run the real reader with isolated storage. Two instances can share the same disk.
function reader(disk=new Map()){
  const events={},nodes=new Map(),noop=()=>{};
  function node(id){
    if(!nodes.has(id))nodes.set(id,{
      hidden:true,isConnected:true,style:{setProperty:noop},classList:{toggle:noop,add:noop,remove:noop},
      focus:noop,replaceChildren:noop,addEventListener:noop,querySelectorAll:()=>[],querySelector:node,setAttribute:noop
    });
    return nodes.get(id);
  }
  const ctx=createContext({
    URL,URLSearchParams,clearTimeout,innerWidth:1024,scrollY:0,scrollTo:noop,
    location:{hash:'#contents',search:''},history:{state:null,replaceState:noop,pushState:noop},
    document:{currentScript:{src:'file:///book/assets/common.js'},body:node('body'),documentElement:node('html'),
      getElementById:node,querySelector:node,querySelectorAll:()=>[],addEventListener:noop},
    window:{addEventListener:(type,fn)=>events[type]=fn},
    localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)}
  });
  const run=s=>runInContext(s,ctx);
  for(const name of ['catalog','common','reader'])run(source(name));
  return {run,notify:()=>events.storage({key}),json:s=>JSON.parse(run('JSON.stringify('+s+')'))};
}

test('plan backups retain independent edits and later removals without changing training',()=>{
  const {run,json}=reader();
  run("const a=verify({...blank(),plan:{'1-read':{v:true,t:2},'1-report':{v:'复算',t:3},'1-note':{v:'已复盘',t:5}}})");
  run("const b=verify({...blank(),plan:{'1-read':{v:false,t:4},'1-minutes':{v:237,t:5},'1-note':{v:'旧',t:1},'20-report':{v:'未通过',t:3},'29-note':{v:'越界',t:1},'1-math':{v:1,t:2},'2-minutes':{v:-3,t:5}}})");
  const expected={'1-read':{v:false,t:4},'1-report':{v:'复算',t:3},'1-note':{v:'已复盘',t:5},'1-minutes':{v:237,t:5},'20-report':{v:'未通过',t:3}};
  for(const order of ['a,b','b,a']){
    assert.deepEqual(json('verify(Study.merged('+order+')).plan'),expected);
    assert.deepEqual(json('Study.rebase(a,{...a,font:20},Study.merged('+order+')).plan'),expected);
  }
});

test('practice input keeps valid partial choices, rejects invalid timestamps and preserves old answers',()=>{
  const {json}=reader();
  const t=json(`Study.training({items:{
    'work-1-0':{answers:[0,1,2],pending:[-1,-1,-1],pendingAt:10},
    'work-2-0':{pending:[4,'3',5,1],pendingAt:-1},
    'work-3-0':{pending:{0:2},pendingAt:30},
    'work-4-0':{pending:[0],pendingAt:1.5},
    'work-1-7':{cycle:'5',checks:[true,false,1,true,false],checksAt:Infinity},
    'work-1-8':{round:'2',roundAt:50,cycle:-5},
    'work-2-8':{round:3,roundAt:1},
    'work-3-8':{round:1,roundAt:9e15},
    'work-4-8':{round:0},
    'work-5-8':[]
  }})`).items;
  assert.deepEqual(t['work-1-0'].answers,[0,1,2]);
  for(const id of ['work-1-0','work-3-0']){
    assert.equal(t[id].pending,undefined);
    assert.equal(t[id].pendingAt,undefined);
  }
  for(const [id,expected] of [['work-2-0',[4,-1,-1]],['work-4-0',[0,-1,-1]]]){
    assert.deepEqual(t[id].pending,expected);
    assert.equal(t[id].pendingAt,0);
    assert.equal(t[id].answers,undefined);
  }
  assert.deepEqual(t['work-1-7'].checks,[true,false,false,true]);
  assert.equal(t['work-1-7'].checksAt,0);
  assert.equal(t['work-1-7'].cycle??0,0);
  for(const id of ['work-1-8','work-2-8','work-4-8']){
    assert.equal(t[id].round,undefined);
    assert.equal(t[id].roundAt,undefined);
    assert.equal(t[id].cycle??0,0);
  }
  assert.equal(t['work-3-8'].round,1);
  assert.equal(t['work-3-8'].roundAt,0);
  assert.equal(t['work-5-8'],undefined);
});

test('training drafts, diagnostic choices, checks and interview rounds survive backup, merge and reader rebase',()=>{
  const {run,json}=reader();
  run(`const recent=verify({...blank(),training:${JSON.stringify(sample)}})`);
  run(`const older=verify({...blank(),training:{last:'work-5-7',items:{
    'work-5-7':{time:20,at:50,checks:[false,true,true,false],log:[[20,1]]},
    'work-5-8':{time:30,round:1,roundAt:30}
  }}})`);
  for(const pair of ['recent,older','older,recent']){
    const merged='verify(JSON.parse(JSON.stringify(Study.merged('+pair+'))))';
    assert.deepEqual(json(merged+'.training'),sample);
    assert.deepEqual(json('Study.rebase(older,{...older,font:21},'+merged+').training'),sample);
  }
});

test('reader tabs keep current training fields before and after a storage notification',()=>{
  const disk=new Map(),a=reader(disk),b=reader(disk);
  const newer=a.json(`verify({...blank(),training:${JSON.stringify(sample)}})`);
  disk.set(key,JSON.stringify(newer));
  a.notify();
  assert.deepEqual(a.json('store.training'),sample);
  assert.equal(a.run('store.finish[3]=true;save()'),true);
  // This tab has not yet seen either write, so save must rebase its changes.
  assert.equal(b.run('store.font=20;save()'),true);
  a.notify();
  for(const tab of [a,b]){
    assert.deepEqual(tab.json('store.training'),sample);
    assert.equal(tab.run('store.finish[3]'),true);
    assert.equal(tab.run('store.font'),20);
  }
  assert.deepEqual(JSON.parse(disk.get(key)).training,sample);
});
