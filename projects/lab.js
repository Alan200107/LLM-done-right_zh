'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const chains = pilot.logic.cases, queries = pilot.search.cases;
  const choices = [...document.querySelectorAll('[data-step]')];
  const verdict = step => step ? '第 ' + step + ' 步' : '全对';
  let current = 0;

  function showChain(i) {
    current = (i + chains.length) % chains.length;
    const row = chains[current];
    $('position').textContent = '题 ' + (1 + Math.floor(current / 4)) + '/18 · 链 ' + (current % 4 + 1) + '/4';
    $('formula').replaceChildren(...[row.question, ...row.steps].map((line, k) => {
      const li = el('li', '');
      li.append(el('span', k ? '步骤 ' + k : '原式'), el('span', line));
      return li;
    }));
    $('explain').hidden = true;
    for (const button of choices) button.setAttribute('aria-pressed', 'false');
  }
  function mark(step) {
    const row = chains[current], error = row.first_error;
    for (const button of choices) button.setAttribute('aria-pressed', String(+button.dataset.step === step));
    const box = $('explain');
    box.hidden = false;
    const heading = (step === error ? '答对了。' : '再看相邻两行。') + (error ? '首错在' + verdict(error) + '。' : '三步都等价。');
    box.replaceChildren(el('strong', heading));
    if (error) {
      $('formula').children[error].classList.add('bad');
      const witness = Object.entries(row.witness).map(([k,v]) => k + '=' + v).join('，');
      box.append(el('p', '令 ' + witness + '，从原式到末式的真值依次为 ' + row.values.join(' → ') +
        '。第 ' + error + ' 步把 ' + row.values[error - 1] + ' 变成了 ' + row.values[error] +
        '，这个反例足以推翻等价性。' + (row.final_ok ? '穷举所有赋值可见，末式又与原式等价。只看答案就会漏掉错误。' : '穷举结果还表明，末式与原式不等价。')));
    } else {
      const count = 2 ** new Set(row.question.match(/[A-Z]/g)).size;
      box.append(el('p', '共有 ' + count + ' 种赋值。每种赋值下，四行公式的真值都相同，因而每个相邻变换都成立。'));
    }
    box.append(el('p', '字符分类器判断为' + verdict(row.predicted[0]) + '，整链有效分 ' + row.scores[0].toFixed(6) +
      '。Qwen3 判断为' + verdict(row.predicted[1]) + '，整链有效分 ' + row.scores[1].toFixed(2) + '。'));
  }
  $('prev').onclick = () => showChain(current - 1);
  $('next').onclick = () => showChain(current + 1);
  for (const button of choices) button.onclick = () => mark(+button.dataset.step);
  showChain(0);

  function simulate() {
    const cut = +$('cut').value, rule = $('tie').value;
    $('cutValue').value = cut.toFixed(2);
    $('decision').replaceChildren();
    const fmt = n => Number(n.toFixed(2));
    for (const [j, label] of ['字符分类器', 'Qwen3'].entries()) {
      let correct = 0, rejected = 0;
      for (let i = 0; i < chains.length; i += 4) {
        const group = chains.slice(i, i + 4);
        const best = Math.max(...group.map(x => x.scores[j]));
        const tied = group.filter(x => x.scores[j] === best);
        if (best < cut || (rule === 'reject' && tied.length > 1)) rejected++;
        else if (rule === 'random') correct += tied.filter(x => !x.first_error).length / tied.length;
        else correct += Number(!tied[0].first_error);
      }
      const total = chains.length / 4, served = total - rejected, wrong = served - correct;
      const risk = served ? fmt(100 * wrong / served) + '%' : '未定义（全拒答）';
      const row = el('p', label + '　交对 ' + fmt(correct) + '　交错 ' + fmt(wrong) + '　拒答 ' + rejected);
      row.append(document.createElement('br'), el('small',
        '接单率 ' + served + '/' + total + '（' + fmt(100 * served / total) + '%）　选择性风险 ' + risk));
      $('decision').append(row);
    }
  }
  $('cut').oninput = $('tie').onchange = simulate;
  simulate();

  function showSensitivity(policy) {
    const cases = pilot.logic.sensitivity;
    const names = {original:'原序',reverse:'倒序',repeat_last:'重复末条',deduplicate:'去重',rename:'改名'};
    const rows = [], moves = [];
    for (const [key, label] of Object.entries(names)) {
      const stats = cases[key].methods[policy];
      if (!stats) continue;
      const tr = el('tr',''), m = stats.matrix;
      for (const item of [label,[stats.correct,stats.wrong,stats.rejected].join(' / '),
                         m.wrong.correct,m.correct.wrong,stats.changed_picks.length]) tr.append(el('td',item));
      rows.push(tr);
      moves.push(m.correct.rejected+m.wrong.rejected+m.rejected.correct+m.rejected.wrong);
    }
    $('sensitivityRows').replaceChildren(...rows);
    const name = policy.split('@')[0];
    const d = cases.original.diagnostics[name];
    const base = cases.original.methods[policy];
    const unchanged = moves.every(n=>!n) ? '各扰动均无新增或解除拒答。' : '';
    $('thresholdNote').textContent = '原序有 ' + base.tied + ' 题并列最高，其中 ' + base.mixed + ' 题混有对错。' + unchanged;
    if (d) {
      const effect = cases.original.threshold_effect[name];
      $('thresholdNote').textContent += '另将原序强制选答改成阈值 0.5，' + effect.correct.rejected +
        ' 题从对转拒，' + effect.wrong.rejected + ' 题从错转拒。';
      $('detection').textContent = '按原 72 条链，首错或全对命中 ' + d.hits + '/72，错误链定位 ' +
        d.bad_hits + '/51，中途错但末式对的链定位 ' + d.right_end_hits + '/30。' +
        (name==='surface' ? '改名后分数和首错预测都没变。' : '倒序只改变并列时取哪条，不重新调用模型。');
    } else {
      $('detection').textContent = '末式投票只选链，不预测首错。题 3 的末式依次是 P、~P、P、~P。原序取第一条，追加末条后 ~P 获得三票，改选有错的第二条。';
    }
  }
  if ($('policy') && pilot.logic.sensitivity) {
    $('policy').onchange = () => showSensitivity($('policy').value);
    showSensitivity($('policy').value);
    for (const [id, index] of [['inspectTie',4],['inspectVote',8]]) {
      $(id).onclick = () => {
        showChain(index);
        $('position').closest('.demo').scrollIntoView({block:'start'});
        choices[0].focus({preventScroll:true});
      };
    }
  }

  function chapter([n,i,title]) {
    const a = el('a', n + '.' + i + '　' + title);
    a.href = '../index.html#unit-' + n + '-read-' + i;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }
  function retrieve() {
    const hits = liveSearch($('question').value, 3);
    $('hits').replaceChildren(...hits.map(({n,i,title,text,score}) => {
      const li = el('li', '');
      li.append(chapter([n,i,title]), el('small', '　' + score.toFixed(2)),
                el('p', text.length > 108 ? text.slice(0,108) + '…' : text));
      return li;
    }));
    if (!hits.length) $('hits').append(el('li', '没有匹配的词。试试“投票”“交叉熵”或“KV 缓存”。'));
  }
  $('lookup').onsubmit = e => { e.preventDefault(); retrieve(); };
  retrieve();
  const link = id => chapter(pilot.search.lookup[id]);
  const methods = {bm25:'BM25', rerank:'线性重排', submission:'Qwen3', reverse:'Qwen3 倒序'};
  function displayQuery(i) {
    const row = queries[i];
    $('stem').textContent = row.text;
    $('evidence').tBodies[0].replaceChildren(...Object.entries(methods).map(([key, name]) => {
      const tr = el('tr', ''), cell = el('td', '');
      cell.append(link(row.first[key]));
      tr.append(el('td', name), cell, el('td', row.ranks[key] ?? '>20'));
      return tr;
    }));
    $('reference').replaceChildren('题目关联的参考节　', link(row.positive));
    $('change').textContent = (row.first.submission === row.first.reverse ? '调换顺序后首选相同。' : '只颠倒五段材料的展示顺序，模型就改选了另一节。') +
      (row.ranks.bm25 === null ? '参考节未进前二十，需先改召回。' : row.ranks.bm25 > 5 ? '参考节未进前五，Qwen3 没看到它。' : '打开首选与参考节，核对哪些句子能直接支撑解法。');
  }
  for (const [i, q] of queries.entries()) $('case').add(new Option('题 ' + (i+1) + ' · 第 ' + q.chapter + ' 章', String(i)));
  $('case').value = '10';
  $('case').onchange = () => displayQuery(+$('case').value);
  displayQuery(10);
  function showPairs(method) {
    const report = pilot.search.paired[method];
    // The submitted lists keep all 20 IDs, but Qwen3 only sees the first five.
    const visible = method === 'rerank' ? 20 : 5;
    const hits = queries.filter(q => q.ranks.bm25 !== null && q.ranks.bm25 <= visible).length;
    $('poolBoundary').textContent = '每题保留 BM25 的 20 个候选。' + methods[method] +
      '可从前 ' + visible + ' 项选出首位，参考节在其中的有 ' + hits + '/' + report.queries +
      ' 题，所以首位命中率最多为 ' + (100 * hits / report.queries).toFixed(1) + '%。';
    const rows = [['全部', report], ...Object.entries(report.by_chapter)];
    $('pairRows').replaceChildren(...rows.map(([name, stats]) => {
      const tr = el('tr', ''), top = stats.top1, d = stats.mrr10_delta;
      for (const text of [name, top.wrong_to_correct, top.correct_to_wrong, top.unchanged,
                          (d > 0 ? '+' : '') + d.toFixed(6)]) tr.append(el('td',text));
      return tr;
    }));
    const top = report.top1;
    $('pairedExplain').textContent = '命中状态不变的 ' + top.unchanged + ' 题中，' +
      top.both_hit + ' 题两次都命中，' + top.both_miss + ' 题都没命中。首选文档仍可能发生变化。';
    $('revisit').replaceChildren();
    queries.forEach((row,i) => {
      const before = row.ranks.bm25 === 1, after = row.ranks[method] === 1;
      if (before === after) return;
      const b = el('button','看题 ' + (i+1) + (after?' · 错→对':' · 对→错'));
      b.onclick = () => {
        $('case').value = String(i);
        displayQuery(i);
        $('case').focus({preventScroll:true});
        $('case').scrollIntoView({block:'start'});
      };
      $('revisit').append(b);
    });
  }
  if ($('pairMethod') && pilot.search.paired) {
    $('pairMethod').onchange = () => showPairs($('pairMethod').value);
    showPairs($('pairMethod').value);
  }
  for (const button of document.querySelectorAll('.copy')) {
    const original = button.textContent;
    button.onclick = async () => {
      const source = button.previousElementSibling;
      try {
        await navigator.clipboard.writeText(source.textContent);
        button.textContent = '已复制';
      } catch {
        const range = document.createRange(), selection = getSelection();
        range.selectNodeContents(source);
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = '已选中，请手动复制';
      }
      setTimeout(() => {button.textContent = original;}, 3000);
    };
  }
})();
