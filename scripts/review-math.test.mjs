// Recalculate representative examples independently of the generated MathML.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const chapters = new Map();
function card(n, key) {
  if (!chapters.has(n)) {
    const file = '../map/cards/' + String(n).padStart(2, '0') + '.txt';
    const rows = readFileSync(new URL(file, import.meta.url), 'utf8').trim().split(/\r?\n/);
    chapters.set(n, new Map(rows.map(row => {
      const [id, tex, idea, demo] = row.split('|');
      return [id, {tex, idea, demo: demo.replaceAll(/\s+/g, '')}];
    })));
  }
  assert(chapters.get(n).has(String(key)), n + '/' + key);
  return chapters.get(n).get(String(key));
}
function result(n, key, value, places, unit = '') {
  const expected = value.toFixed(places) + unit;
  const {demo} = card(n, key);
  const numbers = demo.match(/(?:\d+\.)?\d+(?:%|nat|MiB|毫秒|字节|个百分点)?/g);
  assert(numbers.includes(expected), n + '/' + key + ' expected ' + expected + ' in ' + demo);
}
const log = Math.log;
const sigmoid = x => 1 / (1 + Math.exp(-x));
const mean = xs => xs.reduce((a,b) => a+b, 0) / xs.length;
const entropy = p => -p*log(p) - (1-p)*log(1-p);

test('复习卡 0–4 · 条件独立、交叉熵、赔率与切分下界', () => {
  const rates = [.9, .1];
  const both = mean(rates.map(p => p*p));
  assert(both > mean(rates)**2);
  result(0, '4-4', both, 2);
  result(0, '4-5', 3*.6**2*.4, 3);
  result(0, '11-2', mean([.2,.8].map(p => -log(p))), 3);
  result(1, 8, mean([.75,.25].map(entropy)), 3, 'nat');
  result(1, 9, log(2)-entropy(.8), 3, 'nat');
  const logit = p => log(p/(1-p));
  for (const p of [.2,.5]) result(2,22,logit(p+.01)-logit(p),4);
  result(2,11,-[.2,.7,.5].map(log).reduce((a,b)=>a+b),3,'nat');
  // Compute log evidence minus the ELBO without using the posterior.
  result(3,18,log(.03+.01)-mean([log(.03/.5),log(.01/.5)]),3,'nat');
  result(4,14,log(2)-entropy(.8),6,'nat');
  result(4,14,100*(log(2)-entropy(.8)),2,'nat');
});

test('复习卡 5–8 · 注意力导数、距离偏置、归一化与混合方差', () => {
  const derivative = (f,x) => (f(x+1e-5)-f(x-1e-5))/2e-5;
  result(5,21,derivative(x => 4*sigmoid(x-log(3)),0),2);
  result(5,27,(2-.1*.5)*(.5-.1*2),3);
  const distance = a => 2*sigmoid(-2*a);
  result(6,24,distance(0)+.01*derivative(distance,0),2);
  for (const x of [.1,.2]) result(7,18,x/Math.hypot(x,.1),3);
  const rates = [.2,.8], n = 10;
  const second = mean(rates.map(p => n*p*(1-p)+(n*p)**2));
  result(8,28,second-(n*mean(rates))**2,1);
});

test('复习卡 9–13 · 步长、核漂移、覆盖数、重要性权重与协方差', () => {
  const steps = Array.from({length:4}, (_,i) => .04*(i+1)/4);
  result(9,24,steps.reduce((sum,x) => sum+x*x,0),3);
  result(10,24,1-.1*3+.01,2);
  result(11,25,.1+Math.sqrt(2*log(2*6)/1000),4);
  result(12,12,.5*2/.8,2);
  result(12,29,.04*.5+.005+2*.01,3);
  result(13,26,.01+2**2*.01+2*2*(-.005),2);
});

test('复习卡 14–17 · 分数扰动、隐状态、早停与四格干预', () => {
  const p = sigmoid(.1-(-.1));
  result(14,24,p,6);
  result(14,24,Math.abs(p-.5)+Math.abs(1-p-.5),4);
  result(15,6,(.4*.9+.1*.1)*.8,3);
  result(16,5,(3*.05)**2/2,5);
  let w = 0;
  for(let t=0;t<2;t++) w -= .25*(2*w-2);
  result(16,21,w,2);
  const {tex,demo} = card(17,20);
  assert.match(tex,/必要.*\\iff Y_\{01\}=0/);
  assert.match(tex,/足以恢复.*\\iff Y_\{10\}=1/);
  const and = [0,1,2,3].map(mask => (mask&1)*(mask>>1));
  assert(demo.includes(and.join('、')));
  result(17,29,.05*Math.max(.8/.5,.2/.5),2);
});

test('复习卡 18–21 · 条件损失、择优、完整 KL 梯度与标签噪声', () => {
  result(18,3,-log(.1)-log(.8),3);
  result(18,5,-mean([log(.9),log(.1)])-log(2),3);
  const u = [.2,.8];
  result(19,29,mean(u.flatMap(x=>u.map(y=>Math.max(x,y)))),2);
  // Vary the sampling distribution too. Backpropagating on fixed samples differs.
  const kl = z => log(2)-entropy(sigmoid(z));
  const z = log(4), h = 1e-5;
  result(20,20,(kl(z+h)-kl(z-h))/(2*h),3);
  const p = .9*(1-.1)+(1-.9)*.1;
  result(21,28,log(p/(1-p)),2);
});

test('复习卡 22–24 · 逐步耦合、投票与文档转移', () => {
  const a = [[.2,.6],[.2,0]], b = [[.2,0],[.2,.6]];
  const sum = row => row.reduce((x,y)=>x+y,0);
  const overlap = (x,y) => sum(x.map((v,i)=>Math.min(v,y[i])));
  const normalize = row => row.map(v=>v/sum(row));
  const whole = overlap(a.flat(),b.flat());
  const step = sum(a.map((row,i)=>Math.min(sum(row),sum(b[i]))*
    overlap(normalize(row),normalize(b[i]))));
  assert(step < whole);
  result(22,19,whole,1);
  result(22,19,step,1);
  for(const p of [.3,.7]) result(23,11,p**3+3*p*p*(1-p),3);
  result(24,15,.5*(.4*.8+.1*.2),2);
  result(24,5,-log(.4+.5),3);
});

test('复习卡 25–28 · 配对方差、总线时间、缓存分页与量化代价', () => {
  const d = [...Array(6).fill(1), ...Array(4).fill(-1), ...Array(90).fill(0)];
  const variance = mean(d.map(x=>(x-mean(d))**2))*d.length/(d.length-1);
  result(25,12,100*Math.sqrt(variance/d.length),2,'个百分点');
  result(25,19,mean([.2,.8].map(p=>p*(1-p))),2);
  result(26,18,2*(4-1)*(1+120/4/10000*1000),0,'毫秒');
  const duration = m => (m+5-1)*(1+16/m);
  result(26,23,Math.min(...Array.from({length:32},(_,i)=>duration(i+1))),0,'毫秒');
  const bytes = b => Math.ceil(6/b)*(b*10+8);
  assert(bytes(4)>bytes(6));
  for(const b of [4,6]) result(27,25,bytes(b),0,'字节');
  result(27,27,mean([...Array(98).fill(20),500,500]),1,'毫秒');
  for(const heads of [8,2]) result(28,4,2*16*2*2048*heads*64*2/2**20,0,'MiB');
  // Minimize over all four code pairs, using the original quadratic form.
  const costs = [0,1].flatMap(q=>[0,1].map(r=>{
    const x=q-.49,y=r-.45;
    return x*x+1.8*x*y+y*y;
  }));
  assert.equal(costs.indexOf(Math.min(...costs)),2);
  result(28,23,Math.min(...costs),4);
  result(28,29,(.1-(-.1))**2/8,3,'nat');
});
