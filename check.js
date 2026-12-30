// 手持ちの服と小物のチェック。選んだ内容は保存も送信もしない。
(function () {
  const form = document.getElementById('conds');
  const items = Array.from(document.querySelectorAll('.item'));
  const LABEL = { ok: '行ける', split: '意見が分かれる', ng: '避けたい' };
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  const name = (li) => li.querySelector('.nm').textContent;
  const checked = (li) => li.querySelector('input').checked;
  let used = false;

  // 季節は今の月に合わせる。戻るボタンで来た時は、前に選んだ条件を残す
  const nav = performance.getEntriesByType('navigation')[0];
  if (!nav || nav.type !== 'back_forward') {
    const m = new Date().getMonth() + 1;
    form.elements.season.value = m >= 6 && m <= 9 ? 'natsu' : m === 12 || m <= 3 ? 'fuyu' : 'haruaki';
  }
  const link = (from) => {
    const a = el('a', from.dataset.more, 'go');
    a.href = from.dataset.page;
    return a;
  };

  function verdict(bad, mid, missing) {
    if (bad) return missing ? '替えたい物があります' : 'ひととおりそろっています。避けたい物があります';
    if (mid) return missing ? '意見が分かれる物と、まだ決まっていない物があります' : 'ひととおりそろっています。意見が分かれる物があります';
    return missing ? '選んだ物は大丈夫です。まだ決まっていない物があります' : 'このまま行けます';
  }

  function update() {
    const c = Object.fromEntries(new FormData(form));
    items.forEach((li) => {
      li.hidden = 'when' in li.dataset && !li.dataset.when.split(' ').includes(c.season);
      const r = JSON.parse(li.dataset.rules).find((x) => Object.keys(x.if).every((k) => x.if[k] === c[k]));
      li.dataset.v = r.v;
      li.dataset.alt = r.alt;
      li.querySelector('.badge').textContent = LABEL[r.v];
      li.querySelector('.tx').textContent = r.t;
      li.querySelector('.src').textContent = r.s;
    });
    const on = items.filter((li) => !li.hidden && checked(li));
    // 絵は、持っている物の中で一番よい答えで染める。避けたい物があれば、言葉を足す
    const best = (list) => ['ok', 'split', 'ng'].find((v) => list.some((li) => li.dataset.v === v)) || '';
    document.querySelectorAll('.rack a').forEach((a) => {
      const g = $(`g-${a.dataset.g}`).closest('.grp');
      const mine = on.filter((li) => g.contains(li));
      const main = mine.filter((li) => !('extra' in li.dataset));
      // 小物は別々の物の集まり。真珠の絵は、真珠を選んだ時だけ染める
      const drawn = a.dataset.g === 'komono' ? mine.filter((li) => li.querySelector('input').value.startsWith('pearl')) : main;
      a.dataset.v = g.querySelector('.grp-h').dataset.v = best(drawn);
      const v = best(main);
      const s = a.querySelector('.s');
      s.dataset.v = v;
      s.textContent = LABEL[v] || (g.dataset.need ? 'まだ' : 'なくてもよい');
      a.querySelector('.x').hidden = v === 'ng' || !mine.some((li) => li.dataset.v === 'ng');
    });
    const off = items.filter((li) => li.hidden && checked(li));
    $('result').hidden = $('bar').hidden = !on.length;
    if (!on.length) { $('live').textContent = off.length ? '選んだ物はありません' : ''; return; }

    const sum = $('sum');
    sum.textContent = '';
    const cond = Array.from(form.querySelectorAll('input:checked')).map((r) => r.nextElementSibling.textContent);
    const at = el('p', `「${cond.join('/')}」の場合 `, 'cond');
    const back = el('a', '条件を変える');
    back.href = '#conds';
    at.append(back);
    sum.append(at);
    const lack = Array.from(document.querySelectorAll('.grp[data-need]'))
      .filter((g) => !on.some((li) => g.contains(li) && !('extra' in li.dataset) && li.dataset.v !== 'ng'));
    const missing = lack.map((g) => g.dataset.need);
    const bad = on.filter((li) => li.dataset.v === 'ng');
    const mid = on.filter((li) => li.dataset.v === 'split');
    const head = verdict(bad.length, mid.length, missing.length);
    sum.append(el('p', head, 'verdict'));
    const linked = new Set(lack.map((g) => g.dataset.page)); // 同じ行き先は1回だけ
    [['代わり: ', bad, '避けたい物'], ['迷わない物: ', mid, '葬儀会社で意見が分かれる物(式をする葬儀会社か家族に確かめると安心)']].forEach(([pre, list, title]) => {
      if (!list.length) return;
      sum.append(el('p', title, 'h'));
      const ul = document.createElement('ul');
      list.forEach((li) => {
        const x = el('li', name(li));
        const alt = li.dataset.alt;
        // 「。」で終わる物は助言の文なので、見出しの言葉を付けない
        if (alt) x.append(el('span', (alt.endsWith('。') ? '' : pre) + alt, 'alt'));
        if (li.dataset.page && !linked.has(li.dataset.page)) { linked.add(li.dataset.page); x.append(link(li)); }
        ul.append(x);
      });
      sum.append(ul);
    });
    if (lack.length) {
      sum.append(el('p', 'まだ決まっていない物', 'h'));
      const ul = document.createElement('ul');
      lack.forEach((g) => { const x = el('li', g.dataset.need); x.append(link(g)); ul.append(x); });
      sum.append(ul);
    }
    if (off.length) sum.append(el('p', `この季節では外した物: ${off.map(name).join('、')}`, 'note'));
    $('bar').textContent = `${cond[cond.length - 1]}の結果を見る(${on.length}つ選択): ${head}`;
    $('live').textContent = `${cond.join('、')}の場合。${on.length}つ選択。${head}`;
  }

  document.querySelector('.tool').addEventListener('change', () => {
    update();
    // 使われたことだけを1回送る。何を選んだかは送らない
    if (!used && window.gtag) window.gtag('event', 'check_use');
    used = true;
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  $('reset').addEventListener('click', () => {
    items.forEach((li) => { li.querySelector('input').checked = false; });
    update();
    items[0].querySelector('input').focus();
  });
  update();
  window.addEventListener('pageshow', update); // 戻るボタンで、選んだ状態が後から復元されるため
})();
