import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const ctx=createContext({});
const load=file=>runInContext(read(file),ctx,{filename:file});
for(const file of ['assets/catalog.js','assets/problems.js','projects/fast-data.js','assets/map-data.js'])load(file);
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
  for(const {id,title,children,href,note} of nodes){
    assert.match(id,/^[a-z][a-z0-9-]*$/);
    assert.ok(title.trim()&&(!note||typeof note==='string'),id);
    assert.ok(children?.length||href,id);
    if(!href)continue;
    assert.match(href,/^(?:(?:index|read|projects\/(?:index|fast))\.html#|read\.html\?jump=map#review-)[\w-]+$/,id);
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

test('20 foundation lessons, 7 parts, 28 chapters and 168 lesson branches in book order',()=>{
  assert.equal(children('foundation').length,5);
  assert.equal(count(/^basic-/),20);
  for(const {id} of foundations)target('basic-'+id,'index.html#chapter-0-'+id);
  groups.forEach(([start,end],i)=>{
    const part='part-'+(i+1);
    target(part,'index.html#route-'+(i+1));
    assert.deepEqual(children(part),Array.from(catalog.slice(start-1,end),c=>'ch-'+c.n));
  });
  assert.equal(count(/^ch-/),28);
  assert.equal(count(/^sec-/),168);
  for(const {n,labs,starts,paper} of catalog){
    target('ch-'+n,'index.html#unit-'+n);
    labs.forEach(([tag,title],i)=>{
      const id='sec-'+n+'-'+(i+1);
      assert.equal(children('ch-'+n)[i],id);
      assert.equal(byId.get(id).tag,tag);
      assert.equal(byId.get(id).title,title);
      target(id,'index.html#unit-'+n+'-read-'+(i+1));
      const end=starts[i+1]||paper;
      assert.deepEqual(children(id).filter(k=>k.startsWith('page-')),
        Array.from({length:end-starts[i]},(_,j)=>'page-'+n+'-'+(starts[i]+j)));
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
    for(const [id,,,,,,status] of c.ref){
      target(id,'read.html?jump=map#review-'+id);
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
    }
  }
});
