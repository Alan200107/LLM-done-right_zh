'use strict';
// Only the selected leaf may need a chapter. Use the reader's local scripts
// for these excerpts, without creating a reading or review record.
const book=[];
(()=>{
  const by=id=>document.getElementById(id);
  const stage=by('stage'),world=by('world'),nodes=by('nodes'),wires=by('wires');
  const preview=by('preview'),query=by('query'),results=by('results'),crumbs=by('crumbs');
  const svg='http://www.w3.org/2000/svg';
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·_-]/g,'');
  const name=v=>[v.tag,v.title].filter(Boolean).join(' ');
  const all=new Map();
  function index(row,parent=null,depth=0){
    const v={...row,parent,depth,el:null};
    v.terms=clean(name(v));
    v.more=clean(v.note||'');
    all.set(v.id,v);
    v.children=(row.children||[]).map(c=>index(c,v,depth+1));
    return v;
  }
  const root=index(mindTree);
  const path=v=>v?[...path(v.parent),v]:[];
  const expanded=new Set([root.id]);
  const narrow=()=>stage.clientWidth<680;
  const isOpen=v=>expanded.has(v.id);
  const branches=v=>isOpen(v)?v.children:[];
  let active=root,visible=[],zoom=1,left=0,top=0,w=1,h=1;
  const el=(tag,cls,label)=>{
    const a=document.createElement(tag);
    if(cls)a.className=cls;
    if(label)a.textContent=label;
    return a;
  };
  const hint=(a,t)=>{a.title=t;a.setAttribute('aria-label',t)};
  const arrow='M9 6l6 6-6 6';
  function icon(d){
    const s=document.createElementNS(svg,'svg'),p=document.createElementNS(svg,'path');
    s.setAttribute('viewBox','0 0 24 24');
    s.setAttribute('aria-hidden','true');
    p.setAttribute('d',d);
    s.append(p);
    return s;
  }
  const icons={
    root:'M12 6C8 3 5 4 2 5v14c3-1 6-2 10 1 4-3 7-2 10-1V5c-3-1-6-2-10 1v14',
    fast:'M14 2 4 14h7l-1 8 10-12h-7z',
    projects:'M8 3h8m-6 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8'
  };
  function makeNode(v){
    const element=el('div','node d'+v.depth+(v===active&&v!==root?' selected':''));
    element.dataset.id=v.id;
    const tile=el('div','tile'),label=el('button','label');
    if(icons[v.id])label.append(icon(icons[v.id]));
    if(v.tag)label.append(el('small','',v.tag));
    label.append(el('span','',v.title));
    tile.append(label);
    if(v.href){
      const link=el('a');
      link.href=v.href;
      link.target='_blank';
      link.rel='noopener';
      hint(link,'在新标签页打开'+name(v));
      link.append(icon('M6 18 18 6M6 6h12v12'));
      tile.append(link);
    }
    element.append(tile);
    if(v.children.length){
      const toggle=el('button','toggle');
      toggle.append(icon(arrow));
      for(const button of [toggle,label]){
        button.setAttribute('aria-expanded',String(isOpen(v)));
        hint(button,(isOpen(v)?'收起':'展开')+name(v)+'（'+v.children.length+' 项）');
      }
      element.append(toggle);
    }else hint(label,'查看详情 · '+name(v));
    v.el=element;
    visible.push(v);
    return [element,...branches(v).flatMap(makeNode)];
  }
  function breadcrumb(){
    crumbs.replaceChildren();
    if(active===root)return;
    for(const v of path(active)){
      if(v.parent)crumbs.append(icon(arrow));
      const short=narrow()&&v!==active&&v.tag;
      const b=el('button','',v===root?'全书':short||name(v));
      b.title=name(v);
      b.onclick=()=>navigate(v);
      crumbs.append(b);
    }
    crumbs.scrollLeft=crumbs.scrollWidth;
  }

  // Keep top/bottom contours by column. Adjacent subtrees need space only
  // in the columns they share, even when a single deep branch is very tall.
  function pack(v){
    const up=[],down=[],kids=branches(v);
    for(const child of kids){
      pack(child);
      let offset=0;
      child.up.forEach((y,i)=>{
        if(down[i]!=null)offset=Math.max(offset,down[i]+(v===root?18:14)-y);
      });
      child.offset=offset;
      child.up.forEach((y,i)=>{
        if(up[i]==null)up[i]=y+offset;
        down[i]=child.down[i]+offset;
      });
    }
    const mid=(kids.at(-1)?.offset||0)/2;
    for(const c of kids)c.offset-=mid;
    v.up=[-v.h/2,...up.map(y=>y-mid)];
    v.down=[v.h/2,...down.map(y=>y-mid)];
  }
  function position(){
    const mobile=narrow(),columns=[];
    for(const v of visible){
      v.x=mobile?18*v.depth:0;
      v.el.style.maxWidth=mobile?Math.max(155,stage.clientWidth-26-v.x)+'px':'';
    }
    for(const v of visible){
      v.w=v.el.offsetWidth;v.h=v.el.offsetHeight;
      columns[v.depth]=Math.max(columns[v.depth]||0,v.w);
    }
    if(mobile){
      let y=0;
      for(const v of visible){v.y=y;y+=v.h+10}
    }else{
      pack(root);
      const starts=[0];
      columns.forEach((width,i)=>starts.push(starts[i]+width+(i===0?82:68)));
      const place=(v,mid)=>{
        v.x=starts[v.depth];
        v.y=mid-v.h/2;
        for(const c of branches(v))place(c,mid+c.offset);
      };
      place(root,-Math.min(...root.up));
    }
    const edges=[];
    w=h=0;
    for(const v of visible){
      w=Math.max(w,v.x+v.w);h=Math.max(h,v.y+v.h);
      v.el.style.left=v.x+'px';v.el.style.top=v.y+'px';
      const p=v.parent;
      if(!p)continue;
      const edge=document.createElementNS(svg,'path'),y=v.y+v.h/2;
      const x0=mobile?p.x+8:p.x+p.w-19,y0=p.y+(mobile?p.h:p.h/2),mid=(x0+v.x)/2;
      edge.setAttribute('d',mobile?
        'M'+x0+' '+y0+'V'+(y-10)+'Q'+x0+' '+y+' '+v.x+' '+y:
        'M'+x0+' '+y0+'C'+mid+' '+y0+' '+mid+' '+y+' '+v.x+' '+y);
      edge.setAttribute('stroke',['#aca4ff','#91b8e4','#74c7ae','#deb77a','#d6a2d8'][p.depth]||'#91b8e4');
      edges.push(edge);
    }
    wires.replaceChildren(...edges);
    world.style.width=w+'px';world.style.height=h+'px';
  }
  function render(){
    for(const v of visible)v.el=null;
    visible=[];
    nodes.replaceChildren(...makeNode(root));
    position();
    breadcrumb();
    by('loading').hidden=true;
    by('status').textContent=name(active)+'，当前显示 '+visible.length+' 项';
  }

  // Positions are in unscaled canvas coordinates. Keep the controls clear
  // and move only as far as necessary to show the newly opened branch.
  function paint(){
    const W=stage.clientWidth,H=stage.clientHeight;
    left=clamp(left,Math.min(W*.5,92)-w*zoom,W-Math.min(W*.5,92));
    top=clamp(top,65-h*zoom,H-76);
    world.style.transform='translate('+left+'px,'+top+'px) scale('+zoom+')';
    by('scale').textContent=(zoom<.01?'<1':Math.round(100*zoom))+'%';
    by('zoomIn').disabled=zoom>=2.5;
  }
  const upper=()=>active===root?14:55;
  const lower=()=>Math.max(76,stage.getBoundingClientRect().bottom-by('zoomIn').getBoundingClientRect().top+12);
  function fit(initial=false){
    const W=stage.clientWidth,H=stage.clientHeight;
    const room=Math.max(72,H-upper()-lower());
    zoom=Math.min(initial?1:1.2,(W-(narrow()?24:58))/w,room/h);
    if(initial)zoom=Math.max(narrow()?1:.8,zoom);
    left=Math.max(12,(W-w*zoom)/2);
    top=upper()+Math.max(0,(room-h*zoom)/2);
    if(initial&&!narrow()&&room<h*zoom)top=upper()+room/2-(root.y+root.h/2)*zoom;
    paint();
  }
  function scaleTo(value,x=stage.clientWidth/2,y=stage.clientHeight/2){
    const next=clamp(value,Math.min(zoom,.18),2.5);
    left=x+(left-x)*next/zoom;
    top=y+(top-y)*next/zoom;
    zoom=next;
    paint();
  }
  function reveal(v,children=true,center=false){
    const mobile=narrow(),margin=mobile?11:28;
    const W=stage.clientWidth-(preview.hidden||mobile?0:preview.offsetWidth+34);
    const H=stage.clientHeight-(preview.hidden||!mobile?lower():preview.offsetHeight+24);
    const focus=children?[v,...branches(v)]:[v];
    // On a permalink show context on the left instead of centering one isolated
    // node. Don't force extra columns into the viewport by shrinking the text.
    let first=v;
    if(!mobile&&center){
      const far=Math.max(...focus.map(c=>c.x+c.w));
      while(first.parent&&(far-first.parent.x)*zoom<=W-2*margin){
        first=first.parent;
        const group=[...focus,first,...branches(first)];
        const span=Math.max(...group.map(c=>c.y+c.h))-Math.min(...group.map(c=>c.y));
        if(span*zoom<=H-upper())focus.push(...group.slice(focus.length));
        else if(first===v.parent)focus.push(first);
      }
    }
    const lo=Math.min(...focus.map(c=>c.y)),hi=Math.max(...focus.map(c=>c.y+c.h));
    const end=Math.max(...focus.map(c=>c.x+c.w));
    function shift(pos,a,b,min,max,target,far){
      const start=min-a*zoom,finish=max-b*zoom;
      if(finish<start){
        if((far-target)*zoom<=max-min)return min-target*zoom;
        return (max+min-(target+far)*zoom)/2;
      }
      return center?(start+finish)/2:clamp(pos,start,finish);
    }
    left=shift(left,first.x,end,margin,W-margin,v.x,v.x+v.w);
    if(mobile&&zoom<=1)left=(W-w*zoom)/2;
    top=shift(top,lo,hi,upper(),H,v.y,v.y+v.h);
    if(mobile&&children&&hi>v.y+v.h&&zoom*(hi-lo)>H-upper())top=upper()-v.y*zoom;
    paint();
  }
  const setHash=v=>{
    const next=v===root?'':'#'+v.id;
    if(location.hash!==next)history.replaceState(null,'',location.pathname+location.search+next);
  };
  function select(v){
    active.el?.classList.remove('selected');
    active=v;
    if(v!==root)v.el.classList.add('selected');
    breadcrumb();setHash(v);
  }
  function refocus(v,selector='.label'){
    v.el.querySelector(selector)?.focus({preventScroll:true});
  }
  function toggle(v,source='.label'){
    preview.hidden=true;
    const oldX=left+v.x*zoom,oldY=top+v.y*zoom;
    const focused=v.el.contains(document.activeElement);
    if(isOpen(v))expanded.delete(v.id);else expanded.add(v.id);
    active=v;
    render();
    left=oldX-v.x*zoom;top=oldY-v.y*zoom;
    reveal(v);
    setHash(v);
    if(focused)refocus(v,source);
  }
  function navigate(v){
    preview.hidden=true;
    expanded.clear();
    for(const a of path(v))if(a.children.length)expanded.add(a.id);
    active=v;
    render();
    if(v===root)fit(true);
    else{
      const span=Math.max(...[v,...branches(v)].map(c=>c.x+c.w))-v.x;
      zoom=narrow()?1:clamp((stage.clientWidth-56)/span,.8,1);
      reveal(v,true,true);
      if(!v.children.length)detail(v);
    }
    setHash(v);
  }
  async function detail(v){
    select(v);
    const cat=by('category'),excerpt=by('excerpt');
    cat.textContent=[v.parent.title,v.tag].filter(Boolean).join(' · ');
    by('detailTitle').textContent=v.title;
    const link=by('open');
    link.href=v.href;
    const question=v.id.match(/^q(\d+)-(\d+)$/);
    link.textContent=(question?'去做题':v.href.startsWith('projects/')?'打开实操':/^e\d+-/.test(v.id)?'查看例解':'打开教材')+' ↗';
    excerpt.textContent=question?'先独立作答，再打开提示或核对解答。':v.note||'';
    const page=v.id.match(/^page-(\d+)-(\d+)$/);
    const answer=v.parent.id.startsWith('answers-');
    if(answer)excerpt.textContent='这里包含分步解答，建议先完成对应习题。';
    preview.hidden=false;preview.scrollTop=0;
    reveal(v,false);
    if((!page&&!question)||answer)return;
    const n=+(page||question)[1];
    try{
      const chapter=()=>book.find(c=>c.n===n);
      await Study.script('chapters/'+String(n).padStart(2,'0')+'.js',chapter);
      if(active!==v||preview.hidden)return;
      const t=document.createElement('template');
      const p=question?chapter().q+Math.floor(+question[2]/4):+page[2];
      t.innerHTML=chapter().ps[p-1][4];
      if(question){
        // A shared introduction and four separate questions. Never load a
        // solution into this preview, even when it is the next printed page.
        const parts=[];
        let number=0;
        for(const block of [...t.content.children]){
          if(block.matches('h4'))number=parseInt(block.textContent,10);
          if(block.matches('h2,h4')||number&&number!==+question[2]+1)continue;
          block.querySelectorAll('a').forEach(a=>a.remove());
          if(block.textContent.trim())parts.push(block);
        }
        if(parts.length)excerpt.replaceChildren(...parts);
        reveal(v,false);
        return;
      }
      const paragraph=t.content.querySelector('p');
      if(paragraph){
        paragraph.querySelectorAll('a').forEach(a=>a.replaceWith(...a.childNodes));
        excerpt.replaceChildren(paragraph);
        reveal(v,false);
      }
    }catch{
      if(active===v)excerpt.textContent='暂时无法显示摘录，请直接打开教材。';
    }
  }
  nodes.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const v=all.get(b.closest('.node').dataset.id);
    if(v.children.length)toggle(v,b.classList.contains('toggle')?'.toggle':'.label');
    else if(active===v&&!preview.hidden)preview.hidden=true;
    else detail(v);
  });
  by('dismiss').onclick=()=>{preview.hidden=true;refocus(active)};
  by('fold').onclick=()=>navigate(root);
  by('zoomIn').onclick=()=>scaleTo(zoom*1.2);
  by('zoomOut').onclick=()=>scaleTo(zoom/1.2);
  by('scale').onclick=()=>{scaleTo(1);reveal(active,false)};
  by('fit').onclick=()=>{preview.hidden=true;fit()};

  function hideSearch(){
    results.hidden=true;
    query.setAttribute('aria-expanded','false');
  }
  function search(){
    const term=clean(query.value);
    if(!term){hideSearch();return}
    const matches=[];
    for(const v of all.values()){
      const rank=clean(v.title)===term?0:v.terms.startsWith(term)?1:v.terms.includes(term)?2:
        v.more.includes(term)?3:4;
      if(rank<4)matches.push({v,rank});
    }
    matches.sort((a,b)=>a.rank-b.rank||a.v.depth-b.v.depth);
    results.replaceChildren();
    if(matches.length>30)results.append(el('small','',matches.length+' 处匹配，显示前 30 项。输入更多关键词可缩小范围。'));
    if(!matches.length)results.append(el('small','','没有找到匹配项，试试章节名或更短的关键词。'));
    for(const {v} of matches.slice(0,30)){
      const b=el('button','',name(v));
      b.append(el('small','',path(v.parent).slice(1).map(name).join(' › ')||'全书'));
      b.onclick=()=>{
        query.value='';query.blur();hideSearch();
        navigate(v);refocus(v);
      };
      results.append(b);
    }
    results.hidden=false;
    results.scrollTop=0;
    query.setAttribute('aria-expanded','true');
  }
  query.addEventListener('input',search);
  query.addEventListener('focus',search);
  document.addEventListener('pointerdown',e=>{
    if(!by('search').contains(e.target))hideSearch();
  });
  by('search').addEventListener('focusout',e=>{
    if(e.relatedTarget&&!by('search').contains(e.relatedTarget))hideSearch();
  });
  by('search').addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'&&e.target===query){
      e.preventDefault();
      if(results.hidden)search();
      results.querySelector('button')?.click();
    }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      if(results.hidden)search();
      const items=[query,...results.querySelectorAll('button')];
      items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
    }
  });
  nodes.addEventListener('focusin',e=>{
    const v=all.get(e.target.closest('.node').dataset.id);
    if(e.target.matches(':focus-visible'))reveal(v,false);
  });
  nodes.addEventListener('keydown',e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const v=all.get(e.target.closest('.node').dataset.id);
    let target;
    if(e.key==='ArrowLeft'){
      if(isOpen(v))return toggle(v);
      target=v.parent;
    }else if(e.key==='ArrowRight'){
      if(v.children.length&&!isOpen(v))return toggle(v);
      target=v.children[0];
    }else target=visible[visible.indexOf(v)+(e.key==='ArrowUp'?-1:1)];
    if(target){
      preview.hidden=true;
      refocus(target);
      reveal(target,false);
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Escape'){
      if(!results.hidden){hideSearch();query.blur()}
      else if(!preview.hidden)by('dismiss').click();
    }
    if(e.target===query)return;
    if(e.key==='/'){e.preventDefault();query.focus()}
    if(e.key==='+'||e.key==='=')by('zoomIn').click();
    if(e.key==='-')by('zoomOut').click();
    if(e.key==='0')by('fit').click();
  });

  // Capture after the drag threshold so ordinary taps still reach the
  // buttons and reader links. Two touch points pan and zoom together.
  const fingers=new Map();
  let dragged=false;
  function geometry(){
    const [a,b=a]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(!fingers.size)dragged=false;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size>1)dragged=true;
  });
  stage.addEventListener('pointermove',e=>{
    const old=fingers.get(e.pointerId);
    if(!old)return;
    if(!dragged&&Math.hypot(old.x-e.clientX,old.y-e.clientY)<5)return;
    dragged=true;
    stage.classList.add('dragging');
    if(!stage.hasPointerCapture(e.pointerId))stage.setPointerCapture(e.pointerId);
    const prev=geometry();
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const next=geometry();
    left+=next.x-prev.x;top+=next.y-prev.y;
    if(prev.d>0&&next.d>0)scaleTo(zoom*next.d/prev.d,next.x,next.y-stage.getBoundingClientRect().top);
    else paint();
  });
  function release(e){
    fingers.delete(e.pointerId);
    if(!fingers.size)stage.classList.remove('dragging');
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  stage.addEventListener('click',e=>{
    if(dragged&&e.detail){e.preventDefault();e.stopPropagation();return}
    if(!e.target.closest('.node'))preview.hidden=true;
  },true);
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    if(e.ctrlKey||e.metaKey){
      scaleTo(zoom*Math.exp(-e.deltaY*.006),e.clientX,e.clientY-stage.getBoundingClientRect().top);
    }else{
      const units=e.deltaMode===1?16:1;
      left-=(e.deltaX+(e.shiftKey?e.deltaY:0))*units;
      if(!e.shiftKey)top-=e.deltaY*units;
      paint();
    }
  },{passive:false});

  function palette(mode){
    document.documentElement.dataset.palette=mode==='day'?'day':'night';
    hint(by('palette'),mode==='day'?'切换为深色':'切换为浅色');
    document.querySelector('meta[name=theme-color]').content=mode==='day'?'#ffffff':'#22272e';
  }
  const pref='llm-done-right.map.palette';
  try{palette(localStorage.getItem(pref))}catch{palette('night')}
  by('palette').onclick=()=>{
    const mode=document.documentElement.dataset.palette==='day'?'night':'day';
    palette(mode);
    try{localStorage.setItem(pref,mode)}catch{}
  };
  by('full').hidden=!document.fullscreenEnabled;
  by('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{by('full').hidden=true}
  };
  document.addEventListener('fullscreenchange',()=>hint(by('full'),document.fullscreenElement?'退出全屏':'进入全屏'));
  function route(){
    const v=all.get(location.hash.slice(1));
    if(v)navigate(v);
    else{
      active=root;
      expanded.clear();expanded.add(root.id);
      if(!narrow())expanded.add('part-2');
      preview.hidden=true;
      render();fit(true);
    }
  }
  window.addEventListener('hashchange',route);
  let frame;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      position();breadcrumb();
      if(active===root)fit(true);
      else{zoom=1;reveal(active,true,true)}
    });
  });
  route();
})();
