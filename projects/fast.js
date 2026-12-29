'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const create = (tag, text = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const prefix = 'llm-done-right.fast.v1.';
  // Only changes to the task or a mathematical claim invalidate an old check.
  const revised = new Map([
    ['cache','缓存错位'], ['step','步长端点'], ['identify','偏好排名'], ['witness','逻辑首错']
  ]);
  const slots = [];
  const track = $('track');
  if (location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
    for (const link of document.querySelectorAll('a[data-local]')) {
      link.href = link.dataset.local;
      link.textContent = link.dataset.local.endsWith('.md') ? '本地说明（末尾含参考）' : '本地学生文件';
    }
  }
  const routes = {decoder:'gpt',coding:'proof'};
  const routeKey = prefix + 'selected-track';
  let persistent = true;
  function update() {
    const active = slots.filter(s => !s.route || track.value === 'both' || track.value === s.route);
    $('gpt').hidden = track.value === 'proof';
    $('lab').hidden = track.value === 'gpt';
    const minutes = active.reduce((total,s) => total + (s.check.checked ? s.minutes : 0), 0);
    const count = active.filter(s => s.check.checked).length;
    $('progress').textContent = '已完成 ' + count + ' / ' + active.length + '　·　已勾选 ' + minutes + ' 分钟';
    $('recheck').hidden = !active.some(s => s.pending);
    $('bar').max = active.length;
    $('bar').value = count;
    const next = active.find(s => !s.check.checked);
    $('resume').href = next ? '#' + next.id : '#extra';
    $('resume').textContent = next ? '下一项 · ' + next.title + ' →' : '查看选读 →';
  }
  const failed = () => {
    persistent = false;
    $('storage').textContent = '浏览器未允许保存。当前勾选可能在离开后丢失，请另行记录。';
  };
  // 1 = original check, 2 = confirmed on a corrected task, 0 = unchecked.
  // Reading legacy storage never changes it. Keep pending checks in backups.
  function display(s, value) {
    s.pending = !!s.notice && value === '1';
    s.check.checked = value === (s.notice ? '2' : '1');
    if (s.notice) s.notice.hidden = s.link.hidden = !s.pending;
  }
  function save(s, value) {
    display(s, value);
    try { localStorage.setItem(s.key, value); } catch { failed(); }
  }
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
      const slot = {check, key, id, minutes, title, route:routes[group]};
      article.append(h);
      if (revised.has(id)) {
        slot.notice = create('strong', '待重测 · 旧勾选已保留，请先独立复核再勾选。');
        slot.link = create('a', revised.get(id) + ' ↗');
        slot.link.href = '#' + id;
        slot.notice.hidden = slot.link.hidden = true;
        $('recheck').append(slot.link, '　');
        article.append(slot.notice);
      }
      article.append(create('p',task), variant, reveal, controls);
      if (id === 'pairs') {
        for (const extra of ['pairExercise','orderExercise']) {
          if ($(extra)) article.insertBefore($(extra), controls);
        }
      }
      $(group).append(article);
      slots.push(slot);
      check.onchange = () => {
        if (check.checked) article.querySelectorAll('details').forEach(d => d.open = false);
        save(slot, check.checked ? (slot.notice ? '2' : '1') : '0');
        update();
      };
    }
  }
  function refresh() {
    // A failed write makes the on-screen checks the only complete copy.
    if (persistent) {
      try {
        const saved = slots.map(s => localStorage.getItem(s.key));
        slots.forEach((s,i) => display(s, saved[i]));
      } catch { failed(); }
    }
    update();
  }
  function choose(value) {
    track.value = value;
    try { localStorage.setItem(routeKey, value); } catch { failed(); }
    refresh();
  }
  function jump() {
    const id = location.hash.slice(1);
    if (['pairExercise','orderExercise','two-weeks','offline'].includes(id) && $(id)) $(id).open = true;
    const desired = id === 'gpt' ? 'gpt' : id === 'lab' ? 'proof' : slots.find(s=>s.id===id)?.route;
    if (desired && track.value !== 'both' && track.value !== desired) choose(desired);
    if (id) $(id)?.scrollIntoView();
  }
  track.onchange = () => {
    choose(track.value);
    const current = $(location.hash.slice(1));
    if (current?.closest('[hidden]')) location.hash = 'intro';
  };
  try {
    const saved = localStorage.getItem(routeKey);
    if (['proof','gpt','both'].includes(saved)) track.value = saved;
  } catch { failed(); }
  const message = $('backup-result');
  $('save-fast').onclick = () => {
    // file: tabs can share storage without delivering a storage event.
    refresh();
    const data = {format:'llm-fast',version:1,checked:slots.filter(s=>s.check.checked || s.pending).map(s=>s.id)};
    const confirmed = slots.filter(s=>s.notice && s.check.checked).map(s=>s.id);
    if (confirmed.length) data.confirmed = confirmed;
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], {type:'application/json'}));
    const link = create('a');
    link.href = url;
    link.download = 'llm-fast-v1.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    const pending = slots.filter(s=>s.pending).length;
    message.textContent = '快线备份已生成。已完成 ' + (data.checked.length-pending) + ' 项，待重测 ' + pending + ' 项。';
  };
  $('load-fast').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    let ids, confirmed;
    try {
      if (file.size > 16384) throw Error();
      const data = JSON.parse(await file.text());
      ids = data.checked;
      confirmed = data.confirmed === undefined ? [] : data.confirmed;
      const known = new Set(slots.map(s=>s.id));
      if (data.format !== 'llm-fast' || data.version !== 1 || !Array.isArray(ids) ||
          new Set(ids).size !== ids.length || ids.some(id=>!known.has(id)) ||
          !Array.isArray(confirmed) || new Set(confirmed).size !== confirmed.length ||
          confirmed.some(id=>!revised.has(id) || !ids.includes(id))) throw Error();
    } catch {
      message.textContent = '文件不符合快线 v1 格式，进度未变。请勿导入原书备份。';
      return;
    }
    refresh();
    let added = 0;
    for (const s of slots) {
      if (!ids.includes(s.id) || s.check.checked) continue;
      if (s.pending && !confirmed.includes(s.id)) continue;
      save(s, confirmed.includes(s.id) ? '2' : '1');
      if (s.check.checked) added++;
    }
    update();
    message.textContent = '已合并，新增完成 ' + added + ' 项。当前待重测 ' + slots.filter(s=>s.pending).length + ' 项。' +
      (persistent ? '' : '本机写入受限，请另存备份。');
  };
  refresh();
  addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(prefix)) refresh();
  });
  addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  addEventListener('hashchange', jump);
  // A second click after collapsing the current fragment emits no hashchange.
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href^="#"]');
    if (a && a.hash === location.hash && !event.defaultPrevented && !event.metaKey && !event.ctrlKey) jump();
  });
  jump();
})();
