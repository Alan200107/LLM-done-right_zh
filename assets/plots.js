'use strict';
// Index each series by the output column of the matching lab. Every x is on the slider grid.
const diagrams={
 3:[[0,1,2],'单卡的权重升高时，停笔机会也在降低。两条路径的和先升后降。'],
 4:[[2],'当正例与总噪声质量相等时，最优分数穿过零。负例再增加，分数就变为负数。'],
 5:[[0,1],'低温时两项最高分相同，各分走一半。升温时，第三项才慢慢追上。'],
 6:[[2],'把键相对查询右移三格，就多转了直角。相对位移再加 12 格，点积完全重复。'],
 7:[[0,1,2],'仅当 ε 为零时，径向倍率也为零。消掉平移的效果则与 ε 无关。'],
 8:[[0,1],'相关路由的曲线有一段平台。容量未到 16 时，整批命中就会超载，容量增加一格没有帮助。'],
 9:[[0,1],'第一步穿过零点后，第二步可以仍为正。两条线的正负与大小要分开看。'],
 10:[[0,1],'慢方向从一开始就衰减得更慢。总误差早期的大幅下降，可能主要来自快方向。'],
 11:[[1],'同篇窗口越相似，新增窗口带来的信息越少。完全相同时，200 个窗口只剩 10 篇文档的精度。'],
 12:[[2],'把抽到 A 的机会从 10% 压到 1%，少量命中必须承担更大的权重，方差迅速上升。'],
 13:[[0,1,2],'两项在 N = 20 处相等，恰好是总损失的最低点。换一组指数或系数，交点未必仍是最低点。'],
 14:[[0,1],'分差固定时，竞争者越来越多。即使每个竞争者都弱，合起来仍能压低最高份额。'],
 15:[[0,2],'后验是对硬币身份的判断。即使已确定硬币是甲，下次正面的概率也只有 3/4。'],
 16:[[1,2],'只有一条示例时，步长 1 对样本波动非常敏感。样本增多，两种风险的差距缩小。'],
 17:[[0,1],'交互系数为负时，一条单独有帮助的路径，在另一条路径开启时可能有害。'],
 18:[[0,1,2],'秩为 32 时两因子的存储量已经等于原矩阵，表示的矩阵仍有秩约束。'],
 19:[[1],'分差接近零，结果最难猜，单次比较对分差的局部信息反而最多。'],
 20:[[0,1],'把自身奖励计入基线，抵消了部分期望梯度。组越小，抵消得越多。'],
 21:[[0],'β 增大时，奖励相对参考策略的影响减弱。继续增大 β，A 的概率趋向参考值 0.2。'],
 22:[[0,1,2],'草稿给 A 的概率越接近 70%，两边重叠越大。越过 70% 后，要补回的词从 A 换成 B。'],
 23:[[0,1,2],'低于 50% 时，三票多数反而更差。至少出现一次正确答案与最后选中它是不同事件。'],
 24:[[0,1,2],'沿用同一张卡会压低拼错率。东厅两种组合之和一直为 1/2，只查展厅频率发现不了错误。'],
 25:[[0,1],'组合估计枚举不同答卷，代入法允许重复抽到同一份。两者在中间区域有差距。'],
 26:[[0,1],'两卡等权会忽略有效词元数。乙卡超过 4 个有效词元时，两个平均值的符号相反。'],
 27:[[1,2],'稳定计算始终得到 44/7。直接计算的点消失表示中间值溢出，数学结果并未跳到零。'],
 28:[[1,2],'两条曲线的竖向差距是补偿带来的收益。收益只看相关系数的绝对值，补偿方向还要看符号。']
};

// The axis, samples and line paths depend on the chapter only. Slider movement
// changes a few attributes in the foreground without replacing the SVG.
const chartCache=new Map();
function chartFor(n){
 if(chartCache.has(n))return chartCache.get(n);
 const [cols,caption]=diagrams[n], [,,desc,unit,lo,hi,step,,,,calc]=labs[n];
 const discrete=[4,6,8,14,15,16,18,20,25,26].includes(n);
 const values=Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>+(lo+i*step).toFixed(6));
 const grid=values.map(x=>calc(x));
 const maxima=grid[0].map((_,j)=>Math.max(0,...grid.map(row=>Math.abs(row[j][1])).filter(Number.isFinite)));
 const finite=grid.flatMap(row=>cols.map(j=>row[j][1])).filter(Number.isFinite);
 const ymin=Math.min(0,...finite),ymax=Math.max(0,...finite)||(!ymin?1:0);
 const x=a=>+(54+268*(a-lo)/(hi-lo)).toFixed(2);
 const y=b=>+(148-130*(b-ymin)/(ymax-ymin)).toFixed(2);
 const colors=['var(--accent)','var(--orange)','currentColor'];
 const number=a=>Number.isFinite(a)?String(+a.toPrecision(4)):'溢出';
 const label=(a,b,s,align='middle')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+align+'">'+Study.esc(s)+'</text>';
 let base='<path d="M54 18V148" stroke="currentColor" stroke-dasharray="3 3" opacity=".6"/>';
 for(const tick of new Set([ymin,0,ymax])){
  base+='<path d="M54 '+y(tick)+'H322" stroke="currentColor" opacity=".28"/>'+label(48,y(tick)+4,number(tick),'end');
 }
 base+=label(54,166,lo+unit,'start')+label(322,166,hi+unit,'end');
 cols.forEach((j,k)=>{
  const ink=colors[k];
  if(discrete){
   const radius=values.length>70?.9:2.4;
   base+=grid.map((row,i)=>Number.isFinite(row[j][1])?'<circle cx="'+x(values[i])+'" cy="'+y(row[j][1])+'" r="'+radius+'" fill="'+ink+'"/>':'').join('');
  }else{
   let pen=false,d='';
   grid.forEach((row,i)=>{
    const val=row[j][1];
    if(!Number.isFinite(val)){pen=false;return}
    d+=(pen?'L':'M')+x(values[i])+' '+y(val);pen=true;
   });
   base+='<path d="'+d+'" fill="none" stroke="'+ink+'" stroke-width="2.2" stroke-dasharray="'+['none','6 3','2 2'][k]+'"/>';
  }
 });
 function frame(v,raw=calc(v)){
  const px=x(v);
  const points=cols.map((j,k)=>{
   const [name,value]=raw[j];
   const text=name+' '+number(value);
   return {text,legend:(discrete?'● ':['━ ','┄ ','⋯ '][k])+text,py:Number.isFinite(value)?y(value):null};
  });
  return {px,points,axis:px>106&&px<278?v+unit:'',label:desc+'为 '+v+unit+' 时，'+points.map(p=>p.text).join('，')};
 }
 const chart={base,colors,frame,maxima,caption:'横轴为'+desc+'。'+caption};
 chartCache.set(n,chart);
 return chart;
}
function trialPlot(n,v){
 const {base,colors,frame,caption}=chartFor(n);
 const {px,points,axis,label}=frame(v);
 const legend=points.map((p,i)=>'<span style="color:'+colors[i]+'">'+Study.esc(p.legend)+'</span>').join('');
 const marks=points.map((p,i)=>'<circle cx="'+px+'" cy="'+(p.py??0)+'" visibility="'+(p.py===null?'hidden':'visible')+'" r="'+(5-i)+'" fill="'+colors[i]+'"/>').join('');
 return '<div class="series">'+legend+'</div><svg viewBox="0 0 340 177" role="img" aria-label="'+Study.esc(label)+'">'+base+
  '<g class="cursor"><path d="M'+px+' 18V148" stroke="currentColor" stroke-dasharray="3 3" opacity=".6"/>'+
  '<text x="'+px+'" y="166" text-anchor="middle">'+Study.esc(axis)+'</text>'+marks+'</g></svg><figcaption>'+Study.esc(caption)+'</figcaption>';
}
function mountPlot(el,n,v){
 el.innerHTML=trialPlot(n,v);
 const {frame}=chartFor(n),svg=el.querySelector('svg'),cursor=el.querySelector('.cursor path'),axis=el.querySelector('.cursor text');
 const dots=el.querySelectorAll('.cursor circle'),legend=el.querySelectorAll('.series span');
 return (value,rows)=>{
  const f=frame(value,rows);
  svg.setAttribute('aria-label',f.label);
  cursor.setAttribute('d','M'+f.px+' 18V148');
  axis.setAttribute('x',f.px);
  axis.textContent=f.axis;
  f.points.forEach(({legend:text,py},i)=>{
   dots[i].setAttribute('cx',f.px);
   dots[i].setAttribute('cy',py??0);
   dots[i].setAttribute('visibility',py===null?'hidden':'visible');
   legend[i].textContent=text;
  });
 };
}
