import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const ctx=createContext({});
const load=file=>runInContext(read(file),ctx,{filename:file});
for(const file of ['assets/catalog.js','assets/problems.js','projects/fast-data.js','assets/map-concepts.js','assets/map-data.js'])load(file);
const concepts=runInContext('mapConcepts',ctx);
const {mindTree,catalog,groups,foundations,fastUnits}=runInContext('({mindTree,catalog,groups,foundations,fastUnits})',ctx);
// The map works without a DOM or network. Load the site's own route validators separately.
ctx.URL=URL;
ctx.document={currentScript:{src:'file:///book/assets/common.js'}};
load('assets/common.js');
const study=runInContext('Study',ctx);
const flatten=node=>[node,...(node.children||[]).flatMap(flatten)];
const nodes=flatten(mindTree);
const byId=new Map(nodes.map(node=>[node.id,node]));
const children=id=>Array.from(byId.get(id).children,node=>node.id);
const count=re=>nodes.filter(node=>re.test(node.id)).length;
const target=(id,href)=>assert.equal(byId.get(id)?.href,href,id);

test('unique IDs and local destinations, including project and fast route anchors',()=>{
  assert.equal(mindTree.id,'root');
  assert.deepEqual(children('root'),['foundation','part-1','part-2','part-3','part-4','part-5','part-6','part-7','fast','projects']);
  assert.equal(nodes.length,byId.size);
  const slots=Object.values(fastUnits).flat();
  const fast=read('projects/fast.html'),projects=read('projects/index.html');
  for(const {id,title,children,href,note,related=[],part,deck} of nodes){
    assert.match(id,/^[a-z][a-z0-9-]*$/);
    assert.ok(title.trim()&&(!note||typeof note==='string'),id);
    assert.ok(children?.length||href||part,id);
    assert.equal(related.length,new Set(related).size,id);
    for(const k of related)assert.ok(byId.has(k)&&k!==id&&(!children?.length||deck),id+' → '+k);
    if(!href)continue;
    assert.match(href,/^(?:(?:index|read|projects\/(?:index|fast))\.html#|read\.html\?jump=map#review-|index\.html\?focus=[\w-]+#chapter-0-)[\w-]+$/,id);
    const [file,key]=href.split('#');
    if(file==='index.html')assert.ok(study.trainRoute(key)||/^route-[1-7]$/.test(key),href);
    if(file==='projects/index.html')assert.ok(projects.includes('id="'+key+'"'),href);
    if(file==='projects/fast.html')assert.ok(slots.some(([k])=>k===key)||fast.includes('id="'+key+'"'),href);
  }
  assert.equal(slots.length,40);
  for(const [id,minutes] of slots){
    target('fast-'+id,'projects/fast.html#'+id);
    assert.equal(byId.get('fast-'+id).tag,minutes+' 分');
  }
});

test('every foundation definition, derivation and example has a preview in the right lesson',()=>{
  load('assets/plan.js');
  runInContext("const C=[null,...catalog],heading=()=>'',readTo=()=>'';Plan.load({})",ctx);
  assert.equal(children('foundation').length,5);
  assert.equal(count(/^basic-/),20);
  assert.equal(count(/^def-/),113);
  for(const b of foundations){
    const id=b.id,href='index.html#chapter-0-'+id;
    target('basic-'+id,href);
    const parts=children('basic-'+id);
    const html=runInContext("Plan.render('chapter-0-"+id+"')",ctx);
    assert.deepEqual(parts,[...Array.from(b.defs,(_,i)=>'def-'+id+'-'+(i+1)),'base-proof-'+id,'base-case-'+id,'base-quiz-'+id]);
    const source=[...Array.from(b.defs,d=>[d]),[b.proofTitle,...b.proof],[b.ask,b.example,'容易忽略的条件　'+b.pitfall],[b.quiz]];
    parts.forEach((k,i)=>{
      target(k,'index.html?focus='+k+'#chapter-0-'+id);
      assert.equal(html.split('id="'+k+'"').length,2,k);
      assert.deepEqual(Array.from(byId.get(k).math),source[i],k);
    });
  }
});

test('7 parts, 28 chapters, 84 themes and 168 sections in book order',()=>{
  groups.forEach(([start,end],i)=>{
    const part='part-'+(i+1);
    target(part,'index.html#route-'+(i+1));
    assert.deepEqual(children(part),Array.from(catalog.slice(start-1,end),c=>'ch-'+c.n));
  });
  assert.equal(count(/^ch-/),28);
  assert.equal(count(/^topic-/),84);
  assert.equal(count(/^sec-/),168);
  for(const {n,labs,starts,paper,pages} of catalog){
    const map=concepts[n];
    target('ch-'+n,'index.html#unit-'+n);
    const route=byId.get('page-'+n+'-2');
    assert.equal(route.tag,'主线');
    assert.match(route.related[0],/^def-/);
    assert.match(route.related[1],/^sec-/);
    assert.notEqual(route.related[1].split('-')[1],String(n));
    assert.equal(new Set(Object.values(map.pages)).size,paper-3);
    for(let p=3;p<paper;p++){
      const v=byId.get('page-'+n+'-'+p);
      assert.equal(v.title,map.pages[p],v.id);
      assert.equal(v.original,pages[p-1],v.id);
      if(map.review.includes(p))assert.ok(children('quiz-'+n).includes(v.id));
    }
    labs.forEach(([tag,title],i)=>{
      const id='sec-'+n+'-'+(i+1);
      const topic='topic-'+n+'-'+(1+Math.floor(i/2));
      assert.equal(children('ch-'+n)[Math.floor(i/2)],topic);
      assert.equal(byId.get(topic).tag,tag.split('.').slice(0,2).join('.'));
      assert.equal(children(topic)[i%2],id);
      assert.equal(byId.get(id).tag,tag);
      assert.equal(byId.get(id).original,title);
      assert.equal(byId.get(id).title,map.sections[i]);
      target(id,'index.html#unit-'+n+'-read-'+(i+1));
      const end=starts[i+1]||paper;
      assert.deepEqual(children(id).filter(k=>k.startsWith('page-')),
        Array.from({length:end-starts[i]},(_,j)=>starts[i]+j).filter(p=>!map.review.includes(p)).map(p=>'page-'+n+'-'+p));
    });
  }
});

test('reader inventory, example placement and separate problem and solution paths',()=>{
  assert.equal(count(/^page-/),1090);
  assert.equal(count(/^e\d/),198);
  assert.equal(nodes.filter(node=>node.href?.startsWith('read.html?jump=map#review-r')).length,95);
  assert.equal(count(/^q\d/),336);
  assert.equal(count(/^lab-/),32);
  assert.equal(count(/^work-\d+-\d$/),252);
  for(const c of catalog){
    const {n,q}=c;
    c.pages.forEach((_,i)=>target('page-'+n+'-'+(i+1),'read.html#c'+n+'p'+(i+1)));
    for(const [id,,,,page] of c.eg){
      target(id,'read.html?jump=map#review-'+id);
      const section=c.starts.filter(p=>p<=page).length;
      assert.ok(children('sec-'+n+'-'+section).includes(id),id);
    }
    for(const [id,,,,p,,status] of c.ref){
      target(id,'read.html?jump=map#review-'+id);
      assert.ok(byId.get(id).related.includes('page-'+n+'-'+p),id);
      assert.ok(byId.get('page-'+n+'-'+p).related.includes(id),id);
      assert.equal(byId.get(id).tag==='部分核对',status==='partial');
    }
    for(const [page] of c.widgets||[[c.practice[1]]]){
      const spot=study.spot(c,{p:page,slug:'lab'});
      assert.equal(spot.slug,'lab');
      target('lab-'+n+'-'+page,'read.html#'+spot.dest);
    }
    c.tests.forEach((_,i)=>{
      const id='q'+n+'-'+i;
      target(id,'read.html?jump=map#review-'+id);
      assert.equal(children('page-'+n+'-'+(q+Math.floor(i/4)))[i%4],id);
      assert.equal(children('answers-'+n)[Math.floor(i/2)],'page-'+n+'-'+(q+3+Math.floor(i/2)));
      assert.ok(!byId.get(id).children&&!byId.get(id).note,id);
    });
    for(let i=0;i<9;i++){
      const id='work-'+n+'-'+i;
      target(id,'index.html#'+id);
      assert.ok(children('work-'+n).includes(id));
      if(i>=1&&i<=6)assert.ok(byId.get(id).related[0].startsWith('sec-'+n+'-'));
    }
  }
});

test('practice links address the unit being tested',()=>{
  for(const [n,j,s] of [[11,6,2],[13,6,1],[15,4,6],[17,5,4],[23,2,6]]){
    assert.equal(byId.get('work-'+n+'-'+j).related[0],'sec-'+n+'-'+s);
  }
});

test('861 self-contained reviews, each with three local links and one independent example',()=>{
  const library={MapReview:{}};
  const cards=nodes.filter(v=>v.deck);
  assert.equal(cards.length,861);
  assert.equal(nodes.filter(v=>v.part).length,cards.length*3);
  const examples=new Set();
  for(let n=0;n<=28;n++){
    const key=String(n).padStart(2,'0');
    const file='assets/review/'+key+'.js';
    runInContext(read(file),createContext(library),{filename:file});
    const data=library.MapReview[key],deck=cards.filter(v=>v.deck===key);
    assert.equal(Object.keys(data).length,deck.length,key);
    for(const v of deck){
      assert.equal(v.id,(n===0?'def-':'page-'+n+'-')+v.cardKey);
      if(n!==0){
        assert(+v.cardKey>=3&&+v.cardKey<catalog[n-1].paper);
        assert(!concepts[n].review.includes(+v.cardKey));
      }
      assert.deepEqual(children(v.id),['formula','idea','demo'].map(p=>p+'-'+v.id));
      const [eq,idea,demo]=data[v.cardKey];
      assert(eq.length>0&&eq.every(t=>t.startsWith('<math ')&&t.includes('<annotation ')&&t.endsWith('</math>')),v.id);
      for(const s of [idea,demo])assert.match(s,/[\u3400-\u9fff]/,v.id);
      assert(!examples.has(demo),v.id);
      examples.add(demo);
    }
  }
  assert.equal(cards.filter(v=>v.deck==='00').length,113);
  assert.equal(nodes.filter(v=>v.part&&(v.href||v.children||v.note)).length,0);
  for(const n of [1,2])for(const p of concepts[n].review)assert.equal(byId.get('page-'+n+'-'+p).deck,undefined);
});

test('recalculate selected attention, evaluation, memory and quantization examples',()=>{
  const demo=(chapter,key)=>read('map/cards/'+chapter+'.txt').split('\n')
    .find(row=>row.startsWith(key+'|')).split('|')[3].replaceAll(' ','');
  const p=s=>100/(1+Math.exp(-s));
  assert(demo('05',4).includes(p(8/Math.sqrt(64)).toFixed(1)+'%'));
  assert(demo('05',4).includes(p(8).toFixed(2)+'%'));
  assert(demo('09',12).includes(((1-.99)*2**2).toFixed(2)));
  assert(demo('25',3).includes((1-3*2/(5*4))*100+'%'));
  assert(demo('25',12).includes((100*Math.sqrt((10-100*.02**2)/(100*99))).toFixed(2)));
  assert(demo('26',3).includes(String((2*4+6*2)/8)));
  assert(demo('27',18).includes(2*32*1024*8*128*2/2**20+'MiB'));
  for(const [i,j] of [[0,1],[1,0]]){
    const x=i-.49,y=j-.45;
    assert(demo('28',23).includes((x*x+1.8*x*y+y*y).toFixed(4)));
  }
});
