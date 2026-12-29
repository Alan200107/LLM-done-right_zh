'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const create = (tag, text = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const prefix = 'llm-done-right.fast.v1.';
  const slots = [];
  function update() {
    const minutes = slots.reduce((total,s) => total + (s.check.checked ? s.minutes : 0), 0);
    const count = slots.filter(s => s.check.checked).length;
    $('progress').textContent = '已完成 ' + count + ' / ' + slots.length + '　·　计划用时 ' + minutes + ' 分钟';
    $('bar').max = slots.length;
    $('bar').value = count;
    const next = slots.find(s => !s.check.checked);
    $('resume').href = next ? '#' + next.id : '#extra';
    $('resume').textContent = next ? '下一项 · ' + next.title + ' →' : '查看选读 →';
  }
  const failed = () => {
    $('storage').textContent = '浏览器未允许保存。当前勾选可能在离开后丢失，请另行记录。';
  };
  for (const [group, entries] of Object.entries(fastUnits)) {
    for (const [id, minutes, title, task, change, answer, ...links] of entries) {
      const article = create('article');
      article.id = id;
      const h = create('h3', title);
      h.prepend(create('small', minutes + ' 分钟'));
      const variant = create('p', change);
      variant.prepend(create('strong','改一个条件　'));
      const controls = create('div');
      controls.className = 'actions';
      for (const [fragment, name] of links) {
        const link = create('a', name + ' ↗');
        link.href = '../index.html#' + fragment;
        link.target = '_blank';
        link.rel = 'noopener';
        controls.append(link);
      }
      const reveal = create('details');
      reveal.append(create('summary','写完再核对'), create('p', answer));
      const check = create('input');
      check.type = 'checkbox';
      check.autocomplete = 'off';
      const key = prefix + id;
      const label = create('label','已独立完成并能口述');
      label.prepend(check);
      controls.append(label);
      article.append(h, create('p',task), variant, reveal, controls);
      $(group).append(article);
      slots.push({check, key, id, minutes, title});
      check.onchange = () => {
        if (check.checked) reveal.open = false;
        try { localStorage.setItem(key, check.checked ? '1' : '0'); }
        catch { failed(); }
        update();
      };
    }
  }
  function refresh() {
    try { for (const s of slots) s.check.checked = localStorage.getItem(s.key) === '1'; }
    catch { failed(); }
    update();
  }
  refresh();
  addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(prefix)) refresh();
  });
  addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  if (location.hash) $(location.hash.slice(1))?.scrollIntoView();
})();
