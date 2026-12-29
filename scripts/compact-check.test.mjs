import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const book=JSON.parse(readFileSync(new URL('../compact-book.json',import.meta.url),'utf8'));
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const mean=xs=>sum(xs)/xs.length;
const round=(x,d=6)=>Number(x.toFixed(d));
const pct=(x,d=2)=>round(100*x,d)+'%';

// Compare whole numeric tokens, preserving signs, multiplicities and percent units.
// The examples can be reworded without changing their numerical inputs or results.
function numbers(text){
  const clean=text.replace(/P\d+/g,'').replaceAll('−','-').replaceAll('％','%').replace(/(\d)\s+%/g,'$1%');
  return (clean.match(/-?(?:\d*\.)?\d+%?/g)??[]).map(x=>x.endsWith('%')?Number(x.slice(0,-1))+'%':Number(x));
}
function contains(field,text,targets){
  const available=numbers(text);
  for(const x of targets){
    const i=available.indexOf(x);
    assert(i>=0,field+' missing '+x+' in '+text);
    available.splice(i,1);
  }
}
function chapter(n,inputs,calculate){
  const unit=book[n-1];
  test('compact '+n+' '+unit.goal,()=>{
    assert.equal(unit.n,n);
    contains('project',unit.project,inputs.flat(Infinity));
    contains('check',unit.check,calculate(...inputs));
  });
}

chapter(1,[800,[400,200,100,50,25,12,6,3]],(n,ends)=>[4,8].flatMap(k=>{
  const total=sum(ends.map((count,t)=>count*Math.min(t+1,k)))+(n-sum(ends))*k;
  return [total,round(total/n,3),pct(1-sum(ends.slice(0,k))/n)];
}));
chapter(2,[100,1,9,.2,.8,.6],(n,s,l,a,b,c)=>{
  const loss=n*(s*a+l*b);
  return [loss,n*(s+l)*c,round(loss/(n*(s+l))),mean([a,b])];
});
chapter(3,[1200,800,600,900,400,320,2,1.5],(b,c,x,y,z,w,h,k)=>{
  const a=(x+z)*h,other=y*k+w*h;
  return [a,other,a/(b+c),other/(b+c),(z-w)*h,y*k-x*h];
});
test('compact 4 — affine dimension and proposed word weights',()=>{
  const {project,check}=book[3];
  const rows=s=>[...s.matchAll(/[（(]([^()（）]+[,，][^()（）]+)[）)]/g)].map(m=>numbers(m[1]));
  const r=rows(project),w=rows(check);
  assert.equal(r.length,3);
  assert.equal(w.length,3);
  const diff=(u,v)=>u.map((x,i)=>x-v[i]);
  const [a,b]=r.map(x=>diff(x,r[2]));
  assert.notEqual(a[0]*b[1]-a[1]*b[0],0);
  const dot=(x,y)=>sum(x.map((v,i)=>v*y[i]));
  assert.deepEqual(r.map(x=>w.slice(0,2).map(y=>dot(x,diff(y,w[2])))),r);
});
chapter(5,[[2,5,11],[2,4,6,8],2,3],([a,b],vals,x,y)=>{
  const num=a+x*b;
  const results=[num/(1+x),num/(1+x+y),mean(vals)];
  const rhs=[...book[4].check.matchAll(/[=≈]\s*(\d+(?:\.\d+)?)/g)].map(m=>Number(m[1]));
  assert.deepEqual(rhs,results);
  return results;
});
chapter(6,[200,190,189,176,132,68],(n,a,b,c,d,fail)=>
  [pct(a/n),pct(b/n),pct(c/n),pct(d/n),100*((c-d)-(a-b))/n,pct(fail/n)]);
chapter(7,[[1.83,.11],[1.92,.06],[1.85,.07],1.90,.10],(a,b,c,loss,step)=>{
  assert.deepEqual([a,b,c].filter(([x,y])=>x<=loss&&y<=step),[c]);
  return [a[1]-step,b[0]-loss,c[0]-a[0],a[1]-c[1]].map(x=>round(x));
});

chapter(8,[80,20,[3,3,3,3],[7,3,2,0],4,6],(a,b,normal,peak,k,l)=>{
  const total=a*sum(normal)+b*sum(peak);
  const lost=cap=>b*sum(peak.map(x=>Math.max(x-cap,0)));
  return [total,lost(k),pct(lost(k)/total),pct(lost(l)/total),lost(k)-lost(l)];
});
chapter(9,[[2,3],[8,-1],2],([a,x],[b,y],cap)=>{
  const avg=(x,y)=>(a*x+b*y)/(a+b);
  const clip=x=>Math.min(cap,Math.max(-cap,x));
  return [avg(x,y),mean([x,y])-avg(x,y),avg(clip(x),clip(y))];
});
chapter(10,[.8,-.5,10,.11,-.13],(k,step,t,a,b)=>{
  const v=(1+step*(1-k))**t;
  return [round(v,5),round(-v,5),round(Math.max(Math.abs(v-a),Math.abs(-v-b)),5)];
});
chapter(11,[[80,80],[9,10],[2,10],[4,5],30],(old,a,b,c,required)=>{
  const rate=rows=>sum(rows.map(r=>r[0]))/sum(rows.map(r=>r[1]));
  return [pct(rate([old,a,b,c])),pct(rate([a,b,c])),pct(mean([a,b,c].map(([x,n])=>x/n))),required-3];
});
chapter(12,[18000,900,100,'50%','70%',1.2,2.4,.9,2.6],(n,m,s,a,b,x,y,z,w)=>{
  const quotas=p=>[n*parseFloat(p)/100/m,n*(100-parseFloat(p))/100/s];
  return [...quotas(a),...quotas(b),round(mean([x,y])),round(mean([z,w]))];
});
chapter(13,[[3,6,12],9,18,432],(sizes,q1,q2,budget)=>[q1,q2].flatMap(q=>{
  const ds=sizes.map(n=>Math.floor((budget-2*n*q)/(6*n))).filter(d=>d>=1);
  return [...ds,...ds.map((d,i)=>round(1+3/sizes[i]+6/d,3))];
}));
chapter(14,[200,160,152,196,186,'95%'],(n,a,b,c,d,t)=>
  [pct(a/n),pct(b/a),pct(b/n),pct(c/n),pct(d/c),pct(d/n),Math.ceil(n*parseFloat(t)/100)-d]);

chapter(15,[[4,2,1],.9,.1,[.81,.82,.79,.83,.72,.81]],(ratios,a,b,ys)=>{
  const odds=ratios.reduce((x,y)=>x*y,1);
  return [round((odds*a+b)/(1+odds),3),round(Math.max(...ys)-Math.min(...ys))];
});
test('Beta posterior prediction counts failures as well as successes',()=>{
  const lesson=book[14].sections[1];
  assert.ok(lesson.includes('(a+h)/(a+b+h+t)'));
  // For two heads and one tail with a uniform prior, integrate x²(1-x)
  // and x³(1-x) instead of reusing the algebra in the lesson.
  assert.equal(round((1/4-1/5)/(1/3-1/4)),3/5);
  assert.match(lesson,/h=2、t=1，结果为 3\/5/);
});
chapter(16,[2,3,.5,.81,.91],(a,b,eta,x,y)=>{
  const ridge=t=>t*t/(1+t*t);
  const err=round(Math.abs(x-ridge(a)));
  assert.equal(round(Math.abs(y-ridge(b))),err);
  return [eta*a*a,eta*b*b,ridge(a),ridge(b),err];
});
chapter(17,[100,[40,80,50],[39,52,49]],(n,...templates)=>
  templates.flatMap(([base,own,other])=>[100*(own-base)/n,100*(own-other)/n]));
chapter(18,[12,256,8,16,200,400,'85%','94%',176,370,172,374],(l,d,r,s,n,m,p,q,a,b,c,f)=>{
  const size=l*2*d*s;
  assert.equal(size,l*2*2*d*r);
  return [size,n*parseFloat(p)/100,m*(parseFloat(q)-1)/100,pct(a/n),pct(b/m),pct(c/n),pct(f/m)];
});
chapter(19,[[16,4],[24,16],[12,8],[11,9]],(a,b,c,[w,l])=>{
  const odds=[a,b,c].reduce((r,[wins,losses])=>r*wins/losses,1);
  return [odds,pct(odds/(1+odds)),pct(w/(w+l)),round(100*(odds/(1+odds)-w/(w+l)))];
});
chapter(20,[60,95,58,.8,.2],(a,b,correct,x,y)=>{
  const score=n=>(n*x+correct*y)/100;
  return [round(score(a)),round(score(b)),round(score(b)-score(a))];
});
chapter(21,[[300,100,600],[600,200,200]],(a,b)=>{
  const win=([x,y])=>pct(x/(x+y));
  assert.equal(win(a),win(b));
  return [win(a),pct(a[0]/sum(a)),pct(b[0]/sum(b)),pct(b[1]/sum(b))];
});

chapter(22,[[.5,.3,.2],[.2,.3,.5],.8,.4,17,10],(p,q,a,b,ms,base)=>{
  const kept=p.map((x,i)=>Math.min(x,q[i])),reject=1-sum(kept),cost=ms/(1+a+b);
  return [...kept.map((x,i)=>round(x+reject*p[i])),round(cost,2),pct(1-cost/base,1)];
});
chapter(23,[200,[184,138],[160,152]],(n,a,b)=>
  [...[a,b].flatMap(([hit,ok])=>[n-hit,hit-ok,pct(ok/hit),pct(ok/n)]),100*(b[1]-a[1])/n]);
chapter(24,[100,90,75,60,86,56],(n,hit,seen,a,b,both)=>
  [n-hit,hit-seen,seen-a,a-both,b-both,n-a-b+both,b-a]);
chapter(25,[20,10,[9,5,-2],17],(n,k,nonzero,zeros)=>{
  const xs=nonzero.concat(Array(zeros).fill(0)).map(x=>x/k),m=mean(xs);
  const se=Math.sqrt(sum(xs.map(x=>(x-m)**2))/(n*(n-1)));
  return [m,round(se,3),round(se,3),pct((sum(xs)-Math.max(...xs))/(n-1)),round(m-1.96*se,3)];
});
chapter(26,[[1,3,2,2],[8,0,2,-2],240,130],(counts,grads,t1,t4)=>
  [sum(counts.map((n,i)=>n*grads[i]))/sum(counts),round(t1/t4,2),pct(t1/t4/counts.length,0)]);
chapter(27,[[2,4,6],[8,10],[2,3],94,80,6,700,.95],(prefix,block,got,a,t,b,u,q)=>{
  const refs=block.map((_,i)=>mean(prefix.concat(block.slice(0,i+1))));
  const times=Array(a).fill(t).concat(Array(b).fill(u)).sort((x,y)=>x-y);
  return [...refs,Math.max(...refs.map((v,i)=>Math.abs(v-got[i]))),times[Math.ceil(q*times.length)-1]];
});
chapter(28,[[26,90,86],[18,89.8,85.5],[20,89.5,84],[13,89.4,79]],(base,gqa,quant,both)=>{
  const drop=x=>base[2]-x[2];
  return [round(base[1]-gqa[1]),drop(gqa),drop(both),drop(both)-drop(gqa)-drop(quant)];
});

// Boundary cases from the compact assignments. Compute from events or
// candidate configurations separately from the reference report above.
test('EOS on the last step, duplicated order logs and causal masking',()=>{
  const last=Array.from({length:800},(_,i)=>i<795?'stop':'limit');
  contains('cap 8',book[0].probe[1],[pct(last.filter(x=>x==='limit').length/last.length,3)]);
  const visible=Array.from({length:93},(_,i)=>i);
  contains('visibility',book[2].probe[1],[new Set([...visible,1,2]).size]);
  const masked=weights=>sum(weights.slice(0,2).map((w,i)=>w*[2,5][i]))/sum(weights);
  contains('future score',book[4].probe[1],[masked([1,2,3]),masked([1,2,9]),masked([1,2])]);
});
test('expert demand differs from capacity-limited service',()=>{
  const c=JSON.parse(readFileSync(new URL('../chapters/08.js',import.meta.url),'utf8').trim().slice(10,-2));
  const demand=Array.from({length:16},(_,bits)=>bits.toString(2).split('1').length-1);
  const served=mean(demand.map(x=>Math.min(2,x)));
  assert.equal(mean(demand),2);
  assert.equal(served,13/8);
  assert.ok(c.ps[c.q+4][4].includes('13/8'));
  contains('overflow',book[7].probe[1],[pct(20/1240),pct(20/1200)]);
  contains('split batch',book[8].probe[1],[mean([3,3,...Array(8).fill(-1)])]);
});
test('integer cutoffs and coverage restrict a valid decision',()=>{
  contains('training budget',book[12].probe[1],[2*12*18+6*12,6*12]);
  const allowed=Array.from({length:100},(_,n)=>n+1).filter(n=>9/(9+n-1)>.5);
  assert.equal(allowed.at(-1),9);
  assert.ok(book[13].answer.includes('最大整数为 '+allowed.at(-1)));
  const overlap=Array.from({length:201},(_,i)=>i).filter(x=>x<=160&&x<=196&&160+196-x<=200);
  contains('contract pairs',book[13].probe[1],[overlap[0],overlap.at(-1)]);
  contains('old orders',book[17].probe[1],[pct((374-3)/400)]);
});
test('relative preference, conditional acceptance and selected output',()=>{
  const objective=r=>Math.min(-2*r,-2*Math.max(.8,Math.min(1.2,r)));
  const h=1e-5;
  contains('negative advantage',book[19].answer,[objective(1.4),round((objective(1.4+h)-objective(1.4-h))/(2*h))]);
  contains('threshold',book[20].probe[1],[pct((200+1)/1000)]);
  contains('proposal with zero support',book[21].answer,[.7,round(1-.7)]);
  contains('conditional accuracy',book[22].answer,[pct(72/75)]);
  contains('document marginal',book[23].answer,[round(.9*.2+.1),round(100*(.9*.2+.1-.2))]);
});
test('sampling unit, empty worker, order statistic and correlated errors',()=>{
  const points=[1,-2],weights=[2,8];
  contains('estimands',book[24].answer,[mean(points.map((x,i)=>x/weights[i])),sum(points)/sum(weights)]);
  const contribution=[4,0,6].map(x=>x*3/5);
  contains('empty rank',book[25].answer,[mean(contribution),mean(contribution.filter(Boolean))]);
  const p95=n=>Array.from({length:40},(_,i)=>i<n?100:900)[Math.ceil(.95*40)-1];
  assert.ok(p95(38)<=300&&p95(37)>300);
  contains('nearest rank',book[26].answer,[p95(38),p95(37)]);
  const mse=e=>mean([-1,1].map(x=>sum(e.map(v=>v*x))**2));
  assert.equal(mse([.1,-.1]),0);
  contains('shared feature',book[27].answer,[round(mse([.1,.1]))]);
});
