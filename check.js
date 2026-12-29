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

  function verdict(bad, mid, missing) {
    if (bad) return missing ? '替えたい物があります' : '行ける物はそろっています。下の物は避けます';
    if (mid) return missing ? '確かめたい物があります' : 'ほぼそろいました。確かめたい物があります';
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
    const off = items.filter((li) => li.hidden && checked(li));
    $('result').hidden = $('bar').hidden = !on.length;
    if (!on.length) { $('live').textContent = off.length ? '選んだ物はありません' : ''; return; }

    const sum = $('sum');
    sum.textContent = '';
    const missing = Array.from(document.querySelectorAll('.grp[data-need]'))
      .filter((g) => !on.some((li) => g.contains(li) && !('extra' in li.dataset) && li.dataset.v !== 'ng'))
      .map((g) => g.dataset.need);
    const bad = on.filter((li) => li.dataset.v === 'ng');
    const mid = on.filter((li) => li.dataset.v === 'split');
    const head = verdict(bad.length, mid.length, missing.length);
    sum.append(el('p', head, 'verdict'));
    [['代わり: ', bad, '避けたい物'], ['迷わない物: ', mid, '葬儀会社で意見が分かれる物(式をする葬儀会社か家族に確かめると安心)']].forEach(([pre, list, title]) => {
      if (!list.length) return;
      sum.append(el('p', title, 'h'));
      const ul = document.createElement('ul');
      list.forEach((li) => {
        const x = el('li', name(li));
        const alt = li.dataset.alt;
        // 「。」で終わる物は助言の文なので、見出しの言葉を付けない
        if (alt) x.append(el('span', (alt.endsWith('。') ? '' : pre) + alt, 'alt'));
        ul.append(x);
      });
      sum.append(ul);
    });
    if (missing.length) sum.append(el('p', `まだ決まっていない物: ${missing.join('・')}`, 'h'));
    if (off.length) sum.append(el('p', `この季節では外した物: ${off.map(name).join('、')}`, 'note'));
    $('bar').textContent = `選んだ${on.length}つの結果を見る: ${head}`;
    $('live').textContent = `${on.length}つ選択。${head}`;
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
