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
  for(const {id,title,children,href,note,related=[]} of nodes){
    assert.match(id,/^[a-z][a-z0-9-]*$/);
    assert.ok(title.trim()&&(!note||typeof note==='string'),id);
    assert.ok(children?.length||href,id);
    assert.equal(related.length,new Set(related).size,id);
    for(const k of related)assert.ok(byId.has(k)&&k!==id&&!children?.length,id+' → '+k);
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
