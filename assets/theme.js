'use strict';
(()=>{
  const key='llm-done-right.theme',system=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):{matches:false};
  const modes=['auto','dark','light'],names=['随系统','深色','浅色'];
  let mode='auto';
  try{const v=localStorage.getItem(key);if(modes.includes(v))mode=v}catch{}
  function apply(){
    const dark=mode==='dark'||(mode==='auto'&&system.matches);
    document.documentElement.dataset.theme=dark?'dark':'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#162322':'#f9faf7');
    for(const b of document.querySelectorAll('[data-theme-switch]')){
      b.textContent='主题 · '+names[modes.indexOf(mode)];
      b.title='切换为'+names[(modes.indexOf(mode)+1)%3];
    }
  }
  apply();
  document.addEventListener('DOMContentLoaded',apply);
  system.addEventListener?.('change',apply);
  addEventListener('storage',e=>{if(e.key===key&&modes.includes(e.newValue)){mode=e.newValue;apply()}});
  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-theme-switch]'))return;
    mode=modes[(modes.indexOf(mode)+1)%3];apply();
    try{localStorage.setItem(key,mode)}catch{}
  },true);
})();
