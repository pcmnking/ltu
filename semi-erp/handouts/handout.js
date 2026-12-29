/* 半導體ERP營運 講義共用程式：週次選單、上下週、關鍵字解說、複製提示詞 */
{
const W = [
  [1, '系統開發全貌與系統分析'], [2, '資料庫原理'], [3, '程式架構與全串接'],
  [4, 'ERP 與工廠系統在產業鏈中的角色'], [5, 'ERP 系統分析與資料設計'], [6, '模組一：主資料管理'],
  [7, '模組二：訂單管理'], [8, '模組三：採購與庫存'], [9, '期中 MVP 模擬營運'],
  [10, '模組四：生產工單與 APS 排程'], [11, '模組五：Wafer Banking 與 WMS'], [12, '模組六：MES 與 EAP'],
  [13, '模組七：品質與良率'], [14, '全系統串接與營運儀表板'], [15, '整合測試與全流程模擬日'],
  [16, '上線維運：權限、備份與 SLA'], [17, '期末發表'], [18, '作品集與反思']
];
const G = window.GLOSSARY || {};
const pad = n => String(n).padStart(2, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const side = document.querySelector('.side');
const curWeek = () => Number(document.body.dataset.week || 0);
const markSide = () => {
  if (!side) return;
  const cur = curWeek(), gl = document.body.dataset.page === 'glossary';
  side.querySelectorAll('a').forEach(a => {
    const on = a.classList.contains('gl') ? gl : Number(a.dataset.w) === cur;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  const a = side.querySelector('[aria-current]');
  if (a && window.matchMedia && matchMedia('(max-width:900px)').matches) a.scrollIntoView({inline: 'center', block: 'nearest'});
};
if (side) {
  side.innerHTML = '<h2>18 週講義</h2>' + W.map(([n, t]) =>
    `<a href="week${pad(n)}.html" data-w="${n}"><b>W${n}</b><span>${esc(t)}</span></a>`
  ).join('') + '<a class="gl" href="glossary.html">關鍵字總表</a>';
  markSide();
}

// 每次換週都要重新處理的內容
const initContent = () => {
  const cur = curWeek();
  const pn = document.querySelector('.pn');
  if (pn && cur) {
    const p = W[cur - 2], n = W[cur];
    pn.innerHTML = (p ? `<a href="week${pad(p[0])}.html">← 第 ${p[0]} 週：${esc(p[1])}</a>` : '<span></span>') +
                   (n ? `<a href="week${pad(n[0])}.html">第 ${n[0]} 週：${esc(n[1])} →</a>` : '<a href="../">回課程首頁</a>');
  }

  // 關鍵字：<dfn>ERP</dfn> 或 <dfn data-k="ERP">企業資源規劃</dfn>
  const seen = [];
  document.querySelectorAll('.doc dfn').forEach(d => {
    const key = d.dataset.k || d.textContent.trim();
    const g = G[key];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'k'; b.textContent = d.textContent; b.dataset.k = key;
    if (!g) b.title = '總表尚未收錄';
    d.replaceWith(b);
    if (g && !seen.includes(key)) seen.push(key);
  });
  const kw = document.getElementById('kw');
  if (kw) {
    const extra = (kw.dataset.keys || '').split(',').map(s => s.trim()).filter(k => k && G[k] && !seen.includes(k));
    const keys = seen.concat(extra);
    kw.querySelector('.kw').innerHTML = keys.map(k => {
      const [zh, en, def] = G[k];
      return `<div id="kw-${esc(k.replace(/\W+/g, '-'))}"><b>${esc(k)}${zh && zh !== k ? '｜' + esc(zh) : ''}</b><i>${esc(en)}</i><p>${esc(def)}</p></div>`;
    }).join('');
  }

  // 提示詞複製
  document.querySelectorAll('.prompt').forEach(p => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = '複製';
    btn.addEventListener('click', async () => {
      const txt = [...p.childNodes].filter(n => n !== btn).map(n => n.textContent).join('').trim();
      try { await navigator.clipboard.writeText(txt); btn.textContent = '已複製'; }
      catch { btn.textContent = '請手動選取'; }
      setTimeout(() => btn.textContent = '複製', 1800);
    });
    p.appendChild(btn);
  });

  // 關鍵字總表頁
  const list = document.getElementById('glist');
  if (list) {
    const keys = Object.keys(G).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
    const draw = q => {
      q = q.trim().toLowerCase();
      list.innerHTML = keys.filter(k => !q || (k + G[k].join(' ')).toLowerCase().includes(q)).map(k => {
        const [zh, en, def, wk] = G[k];
        return `<div><b>${esc(k)}${zh && zh !== k ? '｜' + esc(zh) : ''}</b><i>${esc(en)}${wk ? `｜<a href="week${pad(wk)}.html#kw">第 ${esc(wk)} 週</a>` : ''}</i><p>${esc(def)}</p></div>`;
      }).join('') || '<p>找不到符合的關鍵字。</p>';
    };
    const s = document.getElementById('q');
    s.addEventListener('input', () => draw(s.value));
    draw('');
  }
};
initContent();

let pop = null;
const close = () => { if (pop) { pop.remove(); pop = null; } };
document.addEventListener('click', e => {
  const b = e.target.closest('.k');
  if (!b) { if (!e.target.closest('.pop')) close(); return; }
  close();
  const g = G[b.dataset.k]; if (!g) return;
  pop = document.createElement('div');
  pop.className = 'pop'; pop.setAttribute('role', 'dialog');
  pop.innerHTML = `<b>${esc(b.dataset.k)}${g[0] && g[0] !== b.dataset.k ? '｜' + esc(g[0]) : ''}</b><i>${esc(g[1])}</i>${esc(g[2])}`;
  document.body.appendChild(pop);
  const r = b.getBoundingClientRect();
  const left = Math.max(8, Math.min(r.left + scrollX, scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8));
  pop.style.left = left + 'px'; pop.style.top = (r.bottom + scrollY + 8) + 'px';
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

// 換週不重新載入整頁：只換右邊內容，左邊選單保持原位
const PAGE = /(?:^|\/)(week\d\d|glossary)\.html(#[\w-]*)?$/;
const load = async (href, push) => {
  const url = new URL(href, location.href);
  const res = await fetch(url.href.split('#')[0]);
  if (!res.ok) throw new Error(res.status);
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  const wk = doc.querySelector('header.wk'), art = doc.querySelector('article.doc');
  if (!wk || !art) throw new Error('layout');
  close();
  document.title = doc.title;
  document.querySelector('header.wk').replaceWith(document.importNode(wk, true));
  document.querySelector('article.doc').innerHTML = art.innerHTML;
  const b = doc.body.dataset;
  if (b.week) document.body.dataset.week = b.week; else delete document.body.dataset.week;
  if (b.page) document.body.dataset.page = b.page; else delete document.body.dataset.page;
  if (push) history.pushState(null, '', url.pathname.split('/').pop() + url.hash);
  markSide();
  initContent();
  const target = url.hash && document.getElementById(url.hash.slice(1));
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
};
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = a.getAttribute('href');
  if (!PAGE.test(href) || /^[a-z]+:/i.test(href) || !window.fetch || !history.pushState) return;
  e.preventDefault();
  load(href, true).catch(() => { location.href = href; });
});
window.addEventListener('popstate', () => {
  load(location.href, false).catch(() => location.reload());
});
}
