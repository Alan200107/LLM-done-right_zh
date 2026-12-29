import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// 只检查解析里的结果。题面数字、提示和复习卡不能替错误的解析通过测试。
function chapter(number, title, verify) {
  const id = String(number).padStart(2, '0');
  test(`${id} · ${title}`, () => {
    const file = new URL(`../practice/${id}.json`, import.meta.url);
    const {project, tasks, quiz} = JSON.parse(readFileSync(file, 'utf8'));
    verify(project.solution.join('\n'), tasks, {quiz, review:project.review});
  });
}

function has(answer, ...results) {
  const normalize = s => s.replaceAll('−', '-').replace(/\s+/g, '');
  const text = normalize(answer);
  for (const result of results) {
    assert.ok(text.includes(normalize(result)), `解析中缺少复算结果「${result}」\n${answer}`);
  }
}
const sum = xs => xs.reduce((s, x) => s + x, 0);
const mean = xs => sum(xs) / xs.length;
const percent = (ratio, digits = 0) => (100 * ratio).toFixed(digits) + '%';

// 诊断题校验实际选中的选项，变式和评审追问只在各自的答案中查找复算值。
chapter(1, '诊断和变式 · 完整路径概率与放宽采样上限的边际成本', (_, tasks, {quiz}) => {
  const [question, options, correct] = quiz[0];
  const [token, eos] = question.match(/0\.\d+/g).map(Number);
  assert.equal(Number(options[correct]), token * eos);
  const [num,den,cap] = tasks[1][2].match(/\d+/g).map(Number);
  const extended = Number(tasks[1][7].match(/\d+/)[0]);
  const expectedSteps = n => sum(Array.from({length:n}, (_, i) => (1-num/den)**i));
  const [,extra,total] = tasks[1][8].match(/=(\d+\/\d+).*?(\d+\/\d+)\s*步/);
  const ratio = fraction => {
    const [a,b] = fraction.split('/').map(Number);
    return a/b;
  };
  assert.equal(ratio(extra), expectedSteps(extended)-expectedSteps(cap));
  assert.equal(ratio(total), expectedSteps(extended));
});

chapter(2, '评审追问 · 达标后按误批与误拒成本选择', (_, __, {review:[question,,answer]}) => {
  const [n,a,b,c,d,approve,reject,floor] = question.match(/\d+/g).map(Number);
  const costs = [[a,b],[c,d]].map(([x,y]) => {
    assert.ok((n-x-y)/n >= floor/100);
    return x*approve+y*reject;
  });
  has(answer, `甲答对 ${n-a-b} 条`, `乙答对 ${n-c-d} 条`, `=${costs[0]}，乙为 ${costs[1]}，`,
    `选${costs[0]<costs[1]?'甲':'乙'}`, `c=${(d-b)*reject/(a-c)}。`);
});

chapter(3, '变式 · 枚举超长工单中可能发生的配对翻转', (_, tasks) => {
  const [,,question,,,,,variant,answer] = tasks[5];
  const limit = Number(question.match(/乙有\s*(\d+)/)[1]);
  const old = Number(question.match(/乙漏\s*(\d+)/)[1]);
  const next = Number(variant.match(/漏掉\s*(\d+)/)[1]);
  const possible = [];
  for (let a=0; a<=old; a++) {
    for (let b=0; b<=next; b++) {
      if (old-a===next-b && a+b<=limit) possible.push([a,b]);
    }
  }
  const pairs = Array.from(answer.matchAll(/\((\d+),\s*(\d+)\)/g), m => [+m[1],+m[2]]);
  assert.deepEqual(pairs, possible);
});

chapter(27, '诊断和评审追问 · 整块分配及含超时的首词达标率', (_, __, {quiz,review}) => {
  const [question, options, correct] = quiz[2];
  const [block, used] = question.match(/\d+/g).map(Number);
  const slots = Math.ceil(used/block)*block;
  assert.equal(Number(options[correct]), slots-used);
  const [n,ok,ms,timeouts,seconds] = review[0].match(/\d+/g).map(Number);
  const [,target,deadline] = review[0].match(/(\d+)%.*?(\d+)\s*ms/);
  assert.equal(ok+timeouts, n);
  assert.ok(ms<=Number(deadline) && seconds*1000>Number(deadline));
  assert.ok(ok/n<Number(target)/100);
  has(review[2], `${ok}/${n}=${percent(ok/n)}`, `未达到 ${target}%`);
});

chapter(28, '评审追问 · 分组量化的额外存储与实际节省比例', (_, __, {review:[question,,answer]}) => {
  const [n,group,scale,bits,baseline] = question.match(/\d+/g).map(Number);
  const bytes = (n*bits+Math.ceil(n/group)*scale)/8;
  const original = n*baseline/8;
  has(answer, `合计 ${bytes} 字节`, `${8*bytes/n} bit`, `≈${percent(1-bytes/original, 2)}`);
});

chapter(1, 'EOS 计入采样成本，截断按剩余请求计', answer => {
  const eos = [400, 200, 100, 50, 25, 12, 6, 3];
  for (const cap of [4, 8]) {
    const ended = eos.slice(0, cap);
    const remaining = 800 - sum(ended);
    const steps = sum(ended.map((n, i) => (i + 1) * n)) + cap * remaining;
    has(answer, `${steps} 步`, (steps / 800).toFixed(3),
      `截断率 ${percent(remaining / 800, cap === 4 ? 2 : 1)}`);
  }
});

chapter(2, '词元加权和请求加权方向相反，翻转数只能给界', answer => {
  const old = [0.2, 0.8], next = [0.6, 0.6];
  const tokenLoss = ([a,b]) => ((a + 9*b) / 10).toFixed(2);
  has(answer, `词元均值从 ${tokenLoss(old)} 下降至 ${tokenLoss(next)}`,
    `请求均值从 ${mean(old).toFixed(2)} 上升到 ${mean(next).toFixed(2)}`);
  const bothMin = Math.max(0, 96 + 89 - 100), bothMax = Math.min(96, 89);
  has(answer, `${bothMin}≤x≤${bothMax}`, `[${96-bothMax},${96-bothMin}]`);
});

chapter(3, '总 BPB 以原文字节数为分母', answer => {
  const bytes = 1200 + 800, bits = 900 * 1.5 + 320 * 2;
  has(answer, `=${bits} bit`, `总 BPB 分别为 ${(600+400)*2/bytes} 和 ${bits/bytes}`,
    `=${(900+320)/bytes}。`);
});

chapter(4, '低秩输出与共享因子的字节数', (_, tasks) => {
  const input = 50000 * 256, factors = (50000 + 256) * 64;
  has(tasks[0][5].join('\n'), `${input+factors} 个参数，存储 ${2*(input+factors)} 字节`);
  has(tasks[0][8], `${factors} 个标量，即 ${2*factors} 字节`);
});

chapter(5, '注意力先掩码和后置零使用不同分母', (_, tasks) => {
  const steps = tasks[1][5];
  const weights = [1, 2, 3]; // 分数 (0, ln 2, ln 3) 取指数后的精确值
  const terms = [2, 5, 11].map((v, i) => v * weights[i]);
  const visible = sum(terms.slice(0, 2));
  has(steps[0], `=${sum(terms)/sum(weights)}。`);
  has(steps[1], `=${visible/sum(weights.slice(0, 2))}。`);
  has(steps[2], `=${visible/sum(weights)}。`, `=${visible/(1+2+9)}，`);
});

chapter(6, '缓存导致的额外远近差以百分点计', answer => {
  const extra = ((176-132) - (190-189)) / 200;
  has(answer, `=${100*extra} 个百分点`, `=${percent(68/200)} 超差`);
});

chapter(7, '相关残差分支需要计入全部协方差', (_, tasks) => {
  let variance = 0;
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 16; j++) variance += i === j ? 1 : 0.2;
  }
  has(tasks[2][8], `=${(variance/4**2).toFixed(0)}。`, `α=1/${Math.sqrt(variance).toFixed(0)}。`);
});

chapter(8, '枚举两专家超载事件，区分批概率与平均溢出数', (answer, tasks) => {
  const overflow = Array.from({length: 2**4}, (_, mask) => {
    const first = sum([0,1,2,3].map(i => (mask >> i) & 1));
    return sum([first, 4-first].map(n => Math.max(n-2, 0)));
  });
  has(tasks[2][8], `超载概率为 ${overflow.filter(n => n > 0).length}/${overflow.length}`,
    `=${sum(overflow)}/${overflow.length}。`);
  const lost = 20 * (7-4-2);
  has(answer, `=${100*12-lost} 个`, `整体最终溢出约 ${percent(lost/(100*12), 2)}`);
});

chapter(9, '先按有效词元累积，再做窗口裁剪', answer => {
  const weighted = (2*3 + 8*(-1)) / (2+8);
  const clip = x => Math.max(-2, Math.min(2, x));
  const gradients = [10, -4];
  has(answer, `参考 ${weighted}，误差 ${Math.abs(mean([3,-1])-weighted)}`,
    `窗口末裁剪为 ${clip(mean(gradients))}`, `再平均则为 ${mean(gradients.map(clip))}`);
});

chapter(10, '逐步迭代固定核，核对第十步最大坐标偏差', answer => {
  let x = 1, y = -1;
  for (let t = 0; t < 10; t++) {
    [x, y] = [x - 0.5*(x+0.8*y), y - 0.5*(0.8*x+y)];
  }
  has(answer, `(${x.toFixed(5)},${y.toFixed(5)})`,
    `${Math.abs(x-0.11).toFixed(5)}、${Math.abs(y+0.13).toFixed(5)}`);
});

chapter(11, '排除训练客户后按客户等权', answer => {
  const newClients = [[9,10], [2,10], [4,5]];
  const macro = mean(newClients.map(([k,n]) => k/n));
  has(answer, `=${percent((9+2+4)/(10+10+5))}，按客户`, `≈${percent(macro, 2)}`,
    `还差 ${30-newClients.length}`);
});

chapter(12, '训练预算按词元分配，验证按域等权', answer => {
  const manual = 18000 * 0.7;
  has(answer, `${manual/900} 篇手册、${(18000-manual)/100} 篇短答`,
    `=${mean([0.9, 2.6]).toFixed(2)}。乙短答超限`, `=${(2.6-2.5).toFixed(2)}，`);
});

chapter(13, '枚举整数训练预算，排除没有训练数据的档位', answer => {
  for (const S of [9, 18]) {
    const plans = [];
    for (const N of [3, 6, 12]) {
      for (let D = 1; 6*N*D + 2*N*S <= 432; D++) {
        plans.push({N, D, loss: 1 + 3/N + 6/D});
      }
    }
    const [best] = plans.sort((a,b) => a.loss - b.loss);
    const scenario = answer.split(/(?=S=\d+ 时)/).find(s => s.startsWith(`S=${S} 时`));
    assert.ok(scenario, `缺少服务量 S=${S} 的解析`);
    has(scenario, best.loss.toFixed(3), `选 ${best.N}B`);
  }
});

chapter(14, '证据覆盖后的准确率与端到端准确率', answer => {
  has(answer, `≈${percent(186/196, 2)}、186/200=${percent(186/200)}`,
    `仍差 ${Math.ceil(200*0.95)-186} 份`, `${196-186} 份覆盖后出错`);
});

chapter(15, '副本不重复更新赔率，检查路由稳定性', answer => {
  const positive = odds => (0.9*odds + 0.1)/(odds+1);
  const scores = [0.81, 0.82, 0.79, 0.83, 0.72, 0.81];
  has(answer, `=${positive(4).toFixed(2)}。`, `≈${positive(4*2).toFixed(3)}。`,
    `=${(Math.max(...scores)-Math.min(...scores)).toFixed(2)}>0.05`);
});

chapter(16, '校准点吻合后的留出误差', answer => {
  for (const [a, observed] of [[2,0.81], [3,0.91]]) {
    const error = w => Math.abs(w-observed).toFixed(2);
    has(answer, `=${error(0.5*a*a)}`, `两点误差都为 ${error(a*a/(1+a*a))}≤0.02`);
  }
});

chapter(17, '补丁收益扣除错配对照', answer => {
  for (const [baseline, real, control] of [[40,80,50], [39,52,49]]) {
    const lift = (real-baseline)/100 - (control-baseline)/100;
    has(answer, `净提升 ${(100*lift).toFixed(0)} 个百分点`);
  }
});

chapter(18, 'LoRA 参数预算与旧单答对下限', answer => {
  const count = (projections, rank) => 12 * projections * rank * (256+256);
  assert.equal(count(2,8), count(1,16));
  const floor = 376 - 400 * 0.01;
  has(answer, `都等于 ${count(2,8)}`, `=${floor} 张`, `旧单比下限少 ${floor-370} 张`);
});

chapter(19, '胜负比沿比较链相乘后核对盲审', answer => {
  const odds = (16/4)*(24/16)*(12/8);
  const p = odds/(1+odds);
  has(answer, `=${percent(p)}，预计`, `=${20*p} 胜`,
    `差 ${Math.round(100*(p-11/20))} 个百分点`);
});

chapter(20, 'PPO 分母影响截断目标和局部梯度', answer => {
  const objective = (p, old) => 2 * Math.min(p/old, 1.2); // 正优势
  const h = 1e-5;
  const slope = (objective(0.44+h, 0.4)-objective(0.44-h, 0.4))/(2*h);
  has(answer, `目标 ${objective(0.44, 0.4).toFixed(1)}`,
    `导数是 ${slope.toFixed(0)}。`, `目标封顶 ${objective(0.44, 0.2)}`);
});

chapter(21, '偏好赔率相同时核对不同错答成本的效用', answer => {
  for (const [success, wrong] of [[400,400], [300,100], [600,200]]) {
    const utilities = [2,3,4].map(c => (success-c*wrong)/1000);
    has(answer, `(${utilities.join(',')})`);
  }
});

chapter(22, '投机解码拒绝后误采样的分布偏差与每词耗时', answer => {
  const p = [0.5,0.3,0.2], q = [0.2,0.3,0.5];
  const kept = q.map((v,i) => Math.min(p[i], v));
  const output = kept.map((v,i) => v + (1-sum(kept))*p[i]);
  const tv = sum(output.map((v,i) => Math.abs(v-p[i])))/2;
  const words = 1*(1-0.8) + 2*(0.8-0.4) + 3*0.4;
  has(answer, `(${output.map(v => v.toFixed(2)).join(',')})`, `=${tv.toFixed(2)}，淘汰`,
    `≈${(17/words).toFixed(2)} ms/词`);
});

chapter(22, '逐格复算两步投机解码的目标联合表与错误实现', answer => {
  const p=[0.5,0.3,0.2],q=[0.2,0.3,0.5];
  function old(target) {
    const probabilities=[0,0,0];
    q.forEach((proposal,i)=>{
      const accept=Math.min(1,target[i]/proposal);
      probabilities[i]+=proposal*accept;
      target.forEach((fallback,j)=>probabilities[j]+=proposal*(1-accept)*fallback);
    });
    return probabilities;
  }
  const row=(initial,conditional,digits)=>'('+conditional.map(x=>(x*initial).toFixed(digits)).join(',')+')';
  for(let i=0;i<3;i++){
    const second=p.map((_,j)=>p[(j-i+3)%3]);
    has(answer,row(p[i],second,2),row(old(p)[i],old(second),4));
  }
});

chapter(23, '覆盖后的条件选择率与配对交付增益', answer => {
  has(answer, `=${percent(138/184)} 与 152/160=${percent(152/160)}`,
    `=${100*(24-10)/200} 个百分点`, `=${200-138-24}。交付率`);
});

chapter(24, '补证据的净收益与已有证据组的新增合格下界', answer => {
  const gained = 86-56, lost = 60-56, missing = 100-75;
  has(answer, `净增 ${gained-lost} 题`, `至少有 ${Math.max(0,gained-missing)} 道新对`);
});

chapter(25, '同一份答卷的分辨力、接单覆盖和选择性风险', (_, tasks) => {
  const solution = tasks[3][5].join(' ');
  const y = Array.from({length:100},(_,i)=>Number(i<80));
  const reports = [y.map(()=>0.8), y.map((_,i)=>i<50 ? 1 : 0.6)];
  for(const scores of reports){
    for(const s of new Set(scores)){
      assert.equal(mean(y.filter((_,i)=>scores[i]===s)),s);
    }
    const brier = mean(y.map((v,i)=>(scores[i]-v)**2));
    const accepted = y.filter((_,i)=>scores[i]>=0.9);
    const wrong = accepted.length - sum(accepted);
    const ratio = wrong+'/'+accepted.length;
    has(solution, '='+brier.toFixed(2), accepted.length+'/'+y.length,
        accepted.length ? ratio+'='+wrong/accepted.length : ratio+'，未定义');
  }
});

chapter(25, '以制度为抽样单位重算配对标准误', answer => {
  const se = xs => {
    const avg = mean(xs);
    return Math.sqrt(sum(xs.map(x => (x-avg)**2)) / (xs.length-1) / xs.length);
  };
  const questions = [...Array(16).fill(1), ...Array(4).fill(-1), ...Array(180).fill(0)];
  const policies = [9,5,-2,...Array(17).fill(0)].map(n => n/10);
  has(answer, `≈${se(questions).toFixed(3)}。以制度`, `≈${se(policies).toFixed(3)}。`);
  const leaveOneOut=policies.slice(0,4).map((_,i)=>percent(mean(policies.filter((x,j)=>j!==i)),2));
  has(answer,leaveOneOut.join('、'));
});

chapter(26, '分布式有效词元加权和四卡扩展效率', answer => {
  const tokens = [8, 0,0,0, 2,2, -2,-2];
  const speedup = 240/130;
  has(answer, `/${tokens.length}=${mean(tokens)}。`, `/${tokens.length-1}=${mean(tokens.slice(1))}，`,
    `≈${speedup.toFixed(2)} 倍`, `/4≈${percent(speedup/4)}`);
});

chapter(27, '历史缓存偏移和短请求 P95 排位', answer => {
  const values = [2,4,6,8,10];
  const error = Math.max(...[2,3].map((v,i) => Math.abs(v-mean(values.slice(0,4+i)))));
  const latency = [...Array(6).fill(700), ...Array(94).fill(80)].sort((a,b) => a-b);
  const rank = Math.ceil(0.95*latency.length);
  has(answer, `)=${error}，独立否决`, `第 ${rank} 条落入 ${latency[rank-1]} ms 组`);
});

chapter(28, 'GQA 和量化的交互差保留符号与百分点单位', answer => {
  for (const [base, gqa, quant, combined] of [[900,898,895,894], [860,855,840,790]]) {
    const extraLoss = ((gqa-combined) - (base-quant))/1000;
    has(answer, `=${(100*extraLoss).toFixed(1)} 个百分点`);
  }
});
