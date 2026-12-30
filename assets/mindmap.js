'use strict';
// Load one review deck at a time. The full chapter is only needed for an
// excerpt. Neither action creates reading or exercise records.
const book=[],MapReview=Object.create(null);
(()=>{
  const by=id=>document.getElementById(id);
  const stage=by('stage'),world=by('world'),nodes=by('nodes'),wires=by('wires');
  const preview=by('preview'),query=by('query'),results=by('results'),crumbs=by('crumbs');
  const svg='http://www.w3.org/2000/svg';
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·_‐‑–—-]/g,'');
  const name=v=>[v.tag,v.title].filter(Boolean).join(' ');
  const all=new Map(),decks=new Map();
  function index(row,parent=null,depth=0){
    const v={...row,parent,depth,el:null};
    v.terms=clean(name(v));
    v.synonyms=[v.original,...(v.aliases||[])].filter(Boolean).map(clean);
    v.more=clean(v.note||v.math?.join(' ')||'');
    all.set(v.id,v);
    if(v.deck){
      if(!decks.has(v.deck))decks.set(v.deck,[]);
      decks.get(v.deck).push(v);
    }
    v.children=(row.children||[]).map(c=>index(c,v,depth+1));
    return v;
  }
  const root=index(mindTree);
  // Grouped math lessons need not appear in numerical order in the tree.
  for(const cards of decks.values())cards.sort((a,b)=>a.cardKey.localeCompare(b.cardKey,'en',{numeric:true}));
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
      for(const button of v.deck?[toggle]:[toggle,label]){
        button.setAttribute('aria-expanded',String(isOpen(v)));
        hint(button,(isOpen(v)?'收起':'展开')+name(v)+'（'+v.children.length+' 项）');
      }
      element.append(toggle);
      if(v.deck){
        element.classList.add('hasCard');
        hint(label,'查看复习卡 · '+name(v));
      }
    }else hint(label,'查看详情 · '+name(v));
    if(v.part)element.classList.add('facet',v.part);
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
    // Keep the first child within reach of its parent even in a short window.
    const mid=Math.min((kids.at(-1)?.offset||0)/2,Math.max(52,(stage.clientHeight-164)*.65));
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
      v.labelWidth=v.el.querySelector('.label').offsetWidth;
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
      const x0=mobile?p.x+8:p.x+p.w-19,y0=p.y+(mobile?p.h:p.h/2);
      // Short titles end early. Bend only in the gap after the widest sibling.
      const bend=p.x+columns[p.depth],mid=(bend+v.x)/2;
      edge.setAttribute('d',mobile?
        'M'+x0+' '+y0+'V'+(y-10)+'Q'+x0+' '+y+' '+v.x+' '+y:
        'M'+x0+' '+y0+'H'+bend+'C'+mid+' '+y0+' '+mid+' '+y+' '+v.x+' '+y);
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

  // Measure the actual controls, including the preview and phone safe areas.
  function bounds(){
    const mobile=narrow(),margin=mobile?11:24;
    const box=stage.getBoundingClientRect();
    const y=crumbs.childElementCount?crumbs.getBoundingClientRect().bottom-box.top+9:14;
    const bottom=by('zoomIn').parentElement.getBoundingClientRect().top-box.top-10;
    const side=preview.hidden?null:preview.getBoundingClientRect();
    const right=side&&!mobile?side.left-12:box.width-margin;
    const end=side&&mobile?side.top-box.top-10:bottom;
    return {x:margin,y,right,bottom:Math.max(y+32,end),width:right-margin,height:Math.max(32,end-y)};
  }
  // Sparse trees have empty corners. Keep a real control in reach instead
  // of merely keeping the outer bounding box on screen.
  function keepReachable(area){
    // Allow some travel at the ends, without dragging a whole column away.
    const slack=narrow()?56:Math.min(160,area.height/3);
    left=clamp(left,Math.min(area.x,area.right-w*zoom)-slack,
      Math.max(area.x,area.right-w*zoom)+slack);
    top=clamp(top,Math.min(area.y,area.bottom-h*zoom)-slack,
      Math.max(area.y,area.bottom-h*zoom)+slack);
    let best=Infinity,dx=0,dy=0;
    for(const v of visible){
      const cx=left+(v.x+v.labelWidth/2)*zoom,cy=top+(v.y+v.h/2)*zoom;
      const mx=Math.min(v.labelWidth*zoom/2,area.width/3);
      const my=Math.min(v.h*zoom/2,area.height/3);
      const over=Math.max(0,(v.w*zoom-area.width)/2);
      const sx=clamp(cx,area.x+mx-over,area.right-mx+over)-cx;
      const sy=clamp(cy,area.y+my,area.bottom-my)-cy;
      if(!sx&&!sy)return;
      if(sx*sx+sy*sy<best){best=sx*sx+sy*sy;dx=sx;dy=sy}
    }
    left+=dx;top+=dy;
  }
  function paint(){
    const area=bounds();
    keepReachable(area);
    // Don't leave links visible behind the toolbar, breadcrumb or preview.
    const cut=preview.hidden||narrow()?0:stage.clientWidth-area.right-6;
    stage.style.clipPath='inset('+Math.max(0,area.y-7)+'px '+cut+'px '+
      Math.max(0,stage.clientHeight-area.bottom-6)+'px 0)';
    world.style.transform='translate('+left+'px,'+top+'px) scale('+zoom+')';
    by('scale').textContent=(zoom<.01?'<1':Math.round(100*zoom))+'%';
    by('zoomIn').disabled=zoom>=2.5;
    by('zoomOut').disabled=zoom<=.18;
  }
  function fit(initial=false){
    const a=bounds();
    zoom=Math.min(initial?1:1.2,a.width/w,a.height/h);
    if(initial)zoom=Math.max(narrow()?1:.8,zoom);
    left=a.x+Math.max(0,(a.width-w*zoom)/2);
    top=a.y+Math.max(0,(a.height-h*zoom)/2);
    if(initial&&!narrow()&&a.height<h*zoom)top=a.y+a.height/2-(root.y+root.h/2)*zoom;
    paint();
  }
  function scaleTo(value,x,y){
    const next=clamp(value,Math.min(zoom,.18),2.5);
    left=x+(left-x)*next/zoom;
    top=y+(top-y)*next/zoom;
    zoom=next;
    paint();
  }
  function zoomButton(factor){
    const a=bounds(),x=left+(active.x+active.w/2)*zoom,y=top+(active.y+active.h/2)*zoom;
    // Don't jump back to an offscreen selection after a deliberate pan.
    const here=y>=a.y&&y<=a.bottom&&left+active.x*zoom<a.right&&left+(active.x+active.w)*zoom>a.x;
    scaleTo(zoom*factor,here?x:a.x+a.width/2,here?y:a.y+a.height/2);
    if(here)reveal(active,false);
  }
  function reveal(v,children=true,center=false,source=''){
    const mobile=narrow(),area=bounds();
    const focus=children?[v,...branches(v)]:[v];
    // A permalink can include ancestors when there is room.
    let first=v;
    if(!mobile&&center){
      const far=Math.max(...focus.map(c=>c.x+c.w));
      while(first.parent&&(far-first.parent.x)*zoom<=area.width){
        first=first.parent;
        const group=[...focus,first,...branches(first)];
        const span=Math.max(...group.map(c=>c.y+c.h))-Math.min(...group.map(c=>c.y));
        if(span*zoom<=area.height)focus.push(...group.slice(focus.length));
        else if(first===v.parent)focus.push(first);
      }
    }
    const lo=Math.min(...focus.map(c=>c.y)),hi=Math.max(...focus.map(c=>c.y+c.h));
    const end=Math.max(...focus.map(c=>c.x+c.w));
    // If the entire group is taller than the viewport, start with the first
    // child, stopping short of moving the parent below the controls.
    function shift(pos,a,b,min,max,start,finish){
      const low=min-a*zoom,high=max-b*zoom;
      if(low<=high)return center?(low+high)/2:clamp(pos,low,high);
      if((finish-start)*zoom>max-min)return (min+max-(start+finish)*zoom)/2;
      return clamp(low,min-start*zoom,max-finish*zoom);
    }
    if(v.w*zoom>area.width){
      // An oversized title cannot be centered without losing the arrow.
      // Keep whichever control was actually used within reach.
      const control=v.el.querySelector(source||(v.children.length?'.toggle':'a'));
      const cx=v.x+(control.classList.contains('label')?v.labelWidth/2:
        control.classList.contains('toggle')?v.w-control.offsetWidth/2:v.labelWidth+control.offsetWidth/2);
      const pad=Math.min(22*zoom,area.width/3);
      left=clamp(left,area.x+pad-cx*zoom,area.right-pad-cx*zoom);
    }else left=shift(left,first.x,end,area.x,area.right,v.x,v.x+v.w);
    if(mobile&&zoom<=1)left=(stage.clientWidth-w*zoom)/2;
    top=shift(top,lo,hi,area.y,area.bottom,v.y,v.y+v.h);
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
    reveal(v,true,false,source);
    setHash(v);
    if(focused)refocus(v,source);
  }
  function navigate(v){
    preview.hidden=true;
    expanded.clear();
    for(const a of path(v))if(a.children.length&&!(a===v&&v.deck))expanded.add(a.id);
    active=v;
    render();
    if(v===root)fit(true);
    else{
      const span=Math.max(...[v,...branches(v)].map(c=>c.x+c.w))-v.x;
      zoom=narrow()?1:clamp((stage.clientWidth-56)/span,.8,1);
      reveal(v,true,true);
      if(!v.children.length||v.deck)detail(v);
    }
    setHash(v);
  }
  const quick=by('quick'),pager=by('cardPager'),peek=by('peek');
  const currentCard=()=>active.part?active.parent:active;
  function turnCard(delta){
    const v=currentCard(),deck=decks.get(v.deck);
    if(!deck)return;
    const next=deck[deck.indexOf(v)+delta];
    if(next)navigate(next);
  }
  by('prevCard').onclick=()=>turnCard(-1);
  by('nextCard').onclick=()=>turnCard(1);
  function fitEquations(){
    for(const box of quick.querySelectorAll('.equation')){
      box.classList.remove('compact');
      box.removeAttribute('tabindex');
      box.removeAttribute('aria-label');
      if(box.scrollWidth>box.clientWidth+1)box.classList.add('compact');
      if(box.scrollWidth>box.clientWidth+1){
        box.tabIndex=0;
        box.setAttribute('aria-label','可横向滚动查看完整公式');
      }
    }
  }
  async function showCard(v,target){
    const deck=decks.get(v.deck),index=deck.indexOf(v);
    by('prevCard').disabled=index===0;
    by('nextCard').disabled=index===deck.length-1;
    by('cardIndex').textContent='第 '+Number(v.deck)+' 章 · '+(index+1)+' / '+deck.length;
    quick.textContent='正在打开复习卡…';
    try{
      await Study.script('assets/review/'+v.deck+'.js',()=>!!MapReview[v.deck]);
      if(active!==target||preview.hidden)return;
      const [lines,idea,example]=MapReview[v.deck][v.cardKey];
      const fragment=document.createDocumentFragment();
      for(const {part,title} of v.children){
        const section=el('section',part+(part===target.part?' chosen':''));
        section.append(el('h3','',title));
        if(part==='formula'){
          for(const line of lines){
            const box=el('div','equation');
            box.innerHTML=line;
            section.append(box);
          }
        }else section.append(el('p','',part==='idea'?idea:example));
        fragment.append(section);
      }
      quick.replaceChildren(fragment);
      fitEquations();
      if(target.part){
        const body=by('detailBody'),section=quick.querySelector('.chosen');
        const rect=section.getBoundingClientRect(),viewport=body.getBoundingClientRect();
        if(rect.bottom>viewport.bottom)body.scrollTop+=Math.min(rect.top-viewport.top-6,rect.bottom-viewport.bottom+6);
      }
    }catch{
      if(active!==target||preview.hidden)return;
      quick.textContent='复习卡暂时无法载入。可以先看下方的原文摘录。';
      const retry=el('button','tool','重新加载');
      retry.onclick=()=>showCard(v,target);
      quick.append(retry);
    }
    reveal(target,false);
  }
  function detail(target){
    select(target);
    const v=currentCard();
    preview.classList.toggle('reviewing',!!v.deck);
    quick.hidden=pager.hidden=peek.hidden=!v.deck;
    quick.replaceChildren();
    peek.setAttribute('aria-expanded','false');
    peek.textContent='查看原文摘录';
    const cat=by('category'),excerpt=by('excerpt');
    cat.textContent=[v.parent.tag||v.parent.title,v.tag].filter(Boolean).join(' · ');
    by('detailTitle').textContent=v.title;
    by('original').textContent=v.original&&v.original!==v.title&&v.tag!=='主线'?v.original:'';
    by('keywords').textContent=(v.aliases||[]).filter(t=>!clean(v.title).includes(clean(t))).join(' · ');
    const related=by('related');
    related.replaceChildren();
    by('jumpRelated').hidden=!v.related?.length;
    if(v.related?.length){
      by('jumpRelated').textContent='关联 '+v.related.length+' ↓';
      const heading=v.tag==='主线'?'数学基础与关联章节':v.tag==='先修'?'回顾先修知识':
        v.id.startsWith('work-')?'回到对应小节':v.id.startsWith('page-')?'相关论文卡':'在导图中继续';
      related.append(el('span','',heading));
      for(const id of v.related){
        const dest=all.get(id);
        const prefix=id.startsWith('def-')?dest.parent.tag+' · ':'';
        const a=el('a','',prefix+name(dest)+' →');
        a.href='#'+id;
        related.append(a);
      }
    }
    const link=by('open');
    link.href=v.href;
    const question=v.id.match(/^q(\d+)-(\d+)$/);
    link.textContent=(question||v.id.startsWith('base-quiz-')?'去做题':v.href.startsWith('projects/')?'打开实操':/^e\d+-/.test(v.id)?'查看例解':'打开教材')+' ↗';
    excerpt.textContent=question?'先独立作答，再打开提示或核对解答。':v.note||'';
    if(v.note?.includes('```')){
      excerpt.replaceChildren(...v.note.split('```').map((s,i)=>i%2?
        el('pre','',s.replace(/^\w*\n/,'').trimEnd()):document.createTextNode(s.trim())));
    }
    excerpt.hidden=!!v.deck;
    preview.hidden=false;by('detailBody').scrollTop=0;excerpt.scrollLeft=0;
    if(v.deck){
      peek.onclick=()=>{
        excerpt.hidden=!excerpt.hidden;
        peek.setAttribute('aria-expanded',String(!excerpt.hidden));
        peek.textContent=excerpt.hidden?'查看原文摘录':'收起原文摘录';
        if(!excerpt.hidden&&!excerpt.childNodes.length)loadExcerpt(v,target);
      };
      showCard(v,target);
    }else loadExcerpt(v,target);
    reveal(target,false);
  }
  async function loadExcerpt(v,target){
    const excerpt=by('excerpt');
    const page=v.id.match(/^page-(\d+)-(\d+)$/),question=v.id.match(/^q(\d+)-(\d+)$/);
    const answer=v.parent.id.startsWith('answers-');
    if(answer)excerpt.textContent='这里包含分步解答，建议先完成对应习题。';
    if(v.math){
      excerpt.textContent=v.math.join('\n\n');
      try{
        await Study.script('assets/basics.js',()=>typeof foundationMath!=='undefined');
        if(active!==target||preview.hidden)return;
        excerpt.innerHTML=v.math.map(s=>'<p>'+s.split('$').map((t,i)=>
          i%2?foundationMath[t]||Study.esc(t):Study.esc(t)).join('')+'</p>').join('');
      }catch{/* An incomplete offline copy can still show the TeX source. */}
      if(active===target&&!preview.hidden)reveal(target,false);
      return;
    }
    if((!page&&!question)||answer||v.tag==='主线')return;
    const n=+(page||question)[1];
    try{
      const chapter=()=>book.find(c=>c.n===n);
      await Study.script('chapters/'+String(n).padStart(2,'0')+'.js',chapter);
      if(active!==target||preview.hidden)return;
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
        reveal(target,false);
        return;
      }
      const paragraph=t.content.querySelector('p');
      if(paragraph){
        paragraph.querySelectorAll('a').forEach(a=>a.replaceWith(...a.childNodes));
        excerpt.replaceChildren(paragraph);
        reveal(target,false);
      }
    }catch{
      if(active===target)excerpt.textContent='暂时无法显示摘录，请直接打开教材。';
    }
  }
  nodes.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const v=all.get(b.closest('.node').dataset.id);
    if(v.children.length&&(!v.deck||b.classList.contains('toggle')))toggle(v,b.classList.contains('toggle')?'.toggle':'.label');
    else if(active===v&&!preview.hidden)closeDetail();
    else detail(v);
  });
  function closeDetail(){
    if(!preview.hidden){preview.hidden=true;paint()}
  }
  by('dismiss').onclick=()=>{closeDetail();refocus(active)};
  by('jumpRelated').onclick=()=>{
    const links=by('related'),body=by('detailBody');
    body.scrollTop+=links.getBoundingClientRect().top-body.getBoundingClientRect().top;
    links.querySelector('a')?.focus({preventScroll:true});
  };
  by('fold').onclick=()=>navigate(root);
  by('zoomIn').onclick=()=>zoomButton(1.2);
  by('zoomOut').onclick=()=>zoomButton(1/1.2);
  by('scale').onclick=()=>{zoom=1;reveal(active,true,true)};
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
      if(v.part)continue;
      const rank=clean(v.title)===term?0:v.synonyms.includes(term)?1:
        v.terms.startsWith(term)?2:v.terms.includes(term)?3:
        v.synonyms.some(t=>t.includes(term))?4:v.more.includes(term)?5:6;
      if(rank<6)matches.push({v,rank});
    }
    matches.sort((a,b)=>a.rank-b.rank||a.v.depth-b.v.depth);
    results.replaceChildren();
    if(matches.length>30)results.append(el('small','',matches.length+' 处匹配，显示前 30 项。输入更多关键词可缩小范围。'));
    if(!matches.length)results.append(el('small','','没有找到匹配项，试试章节名或更短的关键词。'));
    for(const {v} of matches.slice(0,30)){
      const b=el('button','',name(v));
      const match=[v.original,...(v.aliases||[])].find(t=>t&&clean(t).includes(term));
      if(match&&!v.terms.includes(term))b.append(el('small','',match));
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
    if(e.target.matches(':focus-visible'))reveal(v,false,false,e.target.matches('a')?'a':'.'+e.target.className);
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
  let dragged=false,mousePointer=null;
  function geometry(){
    const [a,b=a]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(e.pointerType==='mouse')mousePointer=e.pointerId;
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
    if(mousePointer===e.pointerId)mousePointer=null;
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
    fingers.delete(e.pointerId);
    if(!fingers.size)stage.classList.remove('dragging');
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  // A drag interrupted by a touch or lost window focus can lack pointerup
  // in WebKit. Do not let mouse capture steal the next tap on the drawer.
  const endMouse=()=>{if(mousePointer!==null)release({pointerId:mousePointer})};
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')endMouse()},true);
  window.addEventListener('mouseup',endMouse);
  window.addEventListener('blur',endMouse);
  stage.addEventListener('click',e=>{
    if(dragged&&e.detail){e.preventDefault();e.stopPropagation();return}
    if(!e.target.closest('.node'))closeDetail();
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
      if(!preview.hidden&&!quick.hidden)fitEquations();
      if(active===root)fit(true);
      else{zoom=1;reveal(active,true,true)}
    });
  });
  route();
})();
