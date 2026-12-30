/* 嶺芯半導體整合營運系統 Demo：純前端、模擬資料，狀態只存在這台瀏覽器 */
{
'use strict';
const KEY = 'lingxin-demo-v1';
const clone = o => JSON.parse(JSON.stringify(o));
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || clone(window.SEED); } catch { S = clone(window.SEED); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 0) => Number(n).toLocaleString('zh-TW', { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (n, d = 1) => (n * 100).toFixed(d) + '%';
const item = no => S.items.find(i => i.no === no) || { name: no, unit: '' };
const cust = id => S.customers.find(c => c.id === id) || { name: id };
const supp = id => S.suppliers.find(c => c.id === id) || { name: id };
const now = () => { const d = new Date(); return `${S.today} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;
const table = (heads, rows, cls = '') => `<div class="tbl"><table class="${cls}"><thead><tr>${heads.map(h => `<th${/^[#＃]/.test(h) ? ' class="n"' : ''}>${esc(h.replace(/^[#＃]/, ''))}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${heads.length}" class="muted">沒有資料</td></tr>`}</tbody></table></div>`;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); };

// 角色與權限（RBAC）：第 7、16 週
const ROLE = { 主管: ['price', 'order', 'master', 'buy', 'pay', 'mes', 'hold', 'wms', 'event'], 業務: ['price', 'order'], 生管: ['mes', 'order-due', 'aps'], 倉管: ['wms', 'buy-recv'], 工程師: ['mes', 'hold'] };
let role = '主管';
const can = p => ROLE[role].includes(p);
const deny = p => { if (can(p)) return false; toast(`「${role}」沒有這個權限。這就是第 7 週的角色權限控管。`); return true; };
const log = (from, to, what, status = '已處理') => S.msgs.unshift({ id: 'MSG-' + String(S.msgs.length + 1).padStart(4, '0'), t: now(), from, to, what, status });
const audit = what => S.audit.unshift({ t: now(), who: `${role}`, what });

// 庫存與安全庫存（第 8 週）
const onHand = no => S.stock.filter(b => b.item === no).reduce((a, b) => a + b.qty, 0);
const onOrder = no => S.pos.filter(p => p.item === no && p.recv < p.qty).reduce((a, p) => a + p.qty - p.recv, 0);
const ss = it => Math.round(1.65 * it.sd * Math.sqrt(it.lead));
const rop = it => it.daily * it.lead + ss(it);
const lowItems = () => S.items.filter(i => i.type === 'RM' && onHand(i.no) <= rop(i));
// 三方比對
const match3 = p => p.recv === 0 && p.inv === 0 ? '尚未收料' : (p.qty === p.recv && p.recv === p.inv && p.price === p.invPrice ? '一致' : '不一致');

// 簡易圖表
const lineChart = (series, labels, opt = {}) => {
  const W = 640, H = opt.h || 220, P = 36, all = series.flatMap(s => s.data);
  const lo = opt.min ?? Math.min(...all), hi = opt.max ?? Math.max(...all), span = hi - lo || 1;
  const x = i => P + i * (W - P * 2) / Math.max(1, labels.length - 1), y = v => H - 26 - (v - lo) / span * (H - 50);
  const lines = (opt.lines || []).map(l => `<path d="M${P} ${y(l.v)}H${W - P}" stroke="${l.c}" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W - P + 4}" y="${y(l.v) + 4}" font-size="11" fill="${l.c}">${esc(l.t)}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W + 30} ${H}" role="img" aria-label="${esc(opt.label || '折線圖')}">${lines}
  ${series.map(s => `<polyline fill="none" stroke="${s.c}" stroke-width="2.5" points="${s.data.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>${s.data.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${(opt.flag && opt.flag(v, i, s)) ? 5.5 : 3}" fill="${(opt.flag && opt.flag(v, i, s)) ? '#e0442c' : s.c}"/>`).join('')}`).join('')}
  ${labels.map((l, i) => (labels.length < 16 || i % 3 === 0) ? `<text x="${x(i)}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#5b6a67">${esc(l)}</text>` : '').join('')}
  <text x="4" y="${y(hi) + 4}" font-size="11" fill="#5b6a67">${esc(opt.fmt ? opt.fmt(hi) : hi)}</text><text x="4" y="${y(lo) + 4}" font-size="11" fill="#5b6a67">${esc(opt.fmt ? opt.fmt(lo) : lo)}</text>
  ${series.length > 1 ? series.map((s, i) => `<text x="${P + i * 130}" y="12" font-size="12" fill="${s.c}">● ${esc(s.name)}</text>`).join('') : ''}</svg>`;
};
const bars = (rows, opt = {}) => {
  const max = opt.max || Math.max(...rows.map(r => r.v), 1);
  return `<div class="bars">${rows.map(r => `<div style="display:grid;grid-template-columns:minmax(70px,26%) 1fr auto;gap:8px;align-items:center;margin:5px 0;font-size:13.5px"><span>${esc(r.k)}</span><span style="background:#eef1f1;border-radius:4px;height:16px;overflow:hidden"><span style="display:block;height:100%;width:${Math.max(1, r.v / max * 100)}%;background:${r.c || '#0e7a6f'}"></span></span><b style="font-variant-numeric:tabular-nums">${esc(opt.fmt ? opt.fmt(r.v) : num(r.v))}</b></div>`).join('')}</div>`;
};
const intro = (title, text, wk) => `<div class="intro"><h1>${esc(title)}</h1>${wk ? `<span class="wk">${esc(wk)}</span>` : ''}<p>${text}</p></div>`;

const PAGES = {};
const NAV = [
  ['', [['guide', '示範說明', '先看這頁'], ['flow', '一張訂單走到底', '新手導覽'], ['dash', '營運儀表板', '總覽'], ['arch', '系統架構導覽', '從這裡開始']]],
  ['ERP 企業資源規劃', [['master', '主資料', 'W6'], ['orders', '訂單與交期', 'W7'], ['purchase', '採購與庫存', 'W8'], ['mrp', 'MRP 物料需求', 'W10']]],
  ['工廠系統', [['fab', '工廠平面圖', '動畫'], ['aps', 'APS 排程', 'W10'], ['mes', 'MES 製造現場', 'W12'], ['eap', 'EAP 機台', 'W12'], ['wms', 'WMS 晶圓庫', 'W11']]],
  ['品質與營運', [['qm', '品質與良率', 'W13'], ['integ', '系統串接紀錄', 'W14'], ['events', '事件卡模擬', '全學期']]]
];
const badges = () => ({ purchase: lowItems().length, mes: S.lots.filter(l => l.status === 'Hold').length, integ: S.msgs.filter(m => /^待處理/.test(m.status)).length });
const renderNav = cur => {
  const b = badges();
  $('#nav').innerHTML = NAV.map(([h, list]) => (h ? `<h4>${esc(h)}</h4>` : '') + list.map(([id, t, s]) => `<a href="#${id}"${id === cur ? ' aria-current="page"' : ''}><span>${esc(t)}</span>${b[id] ? `<span class="badge">${b[id]}</span>` : `<small>${esc(s)}</small>`}</a>`).join('')).join('');
};
let page = 'dash', TR = { lots: new Set(), bins: new Set() };
const render = () => {
  page = (location.hash.slice(1) || 'dash');
  if (!PAGES[page]) page = 'dash';
  renderNav(page);
  TR = trackSet();
  $('#main').innerHTML = (page !== 'flow' ? trackBar() : '') + PAGES[page].view();
  PAGES[page].after && PAGES[page].after();
};
const rerender = () => { const y = scrollY; render(); scrollTo(0, y); };

// ───── 營運儀表板（第 14 週）
const wipNow = () => S.lots.filter(l => l.status !== '完成').reduce((a, l) => a + l.qty, 0);
const yieldNow = () => {
  const byStep = S.route.map((r, i) => { let g = 0, t = 0; S.lots.forEach(l => l.hist.filter(h => h.step === i).forEach(h => { g += h.good; t += h.good + h.bad; })); return t ? g / t : 1; });
  return byStep.reduce((a, b) => a * b, 1);
};
const invValue = () => S.stock.reduce((a, b) => a + b.qty * item(b.item).cost, 0) + S.bins.reduce((a, b) => a + b.qty * (item(b.item).cost || 0), 0);
const alerts = () => {
  const a = [];
  lowItems().forEach(i => a.push(['red', `${i.name} 庫存 ${num(onHand(i.no))} ${i.unit}，低於再訂購點 ${num(rop(i))}`, 'purchase']));
  S.lots.filter(l => l.status === 'Hold').forEach(l => a.push(['red', `批次 ${l.id} 被 Hold：${l.hold}`, 'mes']));
  S.pos.filter(p => match3(p) === '不一致').forEach(p => a.push(['gold', `${p.no} 三方比對不一致，暫停付款`, 'purchase']));
  S.stock.filter(b => daysBetween(S.today, b.exp) < 60).forEach(b => a.push(['gold', `${item(b.item).name} 批號 ${b.batch} 將於 ${b.exp} 到期`, 'purchase']));
  const aged = S.bins.filter(b => b.lot && daysBetween(b.inDate, S.today) > 120).length;
  if (aged) a.push(['gold', `晶圓庫有 ${aged} 個儲位庫齡超過 120 天`, 'wms']);
  S.equipment.filter(e => e.state === '故障').forEach(e => a.push(['red', `機台 ${e.id} 故障停機`, 'eap']));
  S.msgs.filter(m => /^待處理/.test(m.status)).forEach(m => a.push(['gold', `串接訊息待處理：${m.what}`, 'integ']));
  return a;
};
PAGES.dash = { view() {
  const k = S.kpi, last = k[k.length - 1], prev = k[k.length - 2];
  const y = yieldNow(), w = wipNow(), ct = (w / 50).toFixed(1);
  const card = (t, v, d, good) => `<div class="kpi"><span>${t}</span><b>${v}</b><i class="${good ? 'up' : 'down'}">${d}</i></div>`;
  const byStation = S.route.map((r, i) => ({ k: r.st, v: S.lots.filter(l => l.step === i && l.status !== '完成').length * 25, c: i === 1 || i === 4 ? '#e0a400' : '#0e7a6f' }));
  const al = alerts();
  return intro('營運儀表板', '主管每天早上打開的第一個畫面：五個關鍵數字、趨勢與待處理事項。數字都從下面各系統的資料即時算出來。', '第 14 週') + `<a class="newbie" href="#flow"><b>第一次使用？</b>先看「一張訂單走到底」：跟著一張訂單從客戶詢價走到收款，看懂各系統怎麼串在一起 →</a><a class="newbie" href="#guide"><b>要示範給別人看？</b>打開「示範說明」，裡面有 5 分鐘和 15 分鐘的示範腳本，照著做就好 →</a>` +
  `<div class="kpis">${card('準時交貨率（本週）', last.otd + '%', `目標 95%　上週 ${prev.otd}%`, last.otd >= 95)}${card('總良率（各站相乘）', pct(y), '目標 90%', y >= 0.9)}${card('在製品 WIP', num(w) + ' 片', `${S.lots.filter(l => l.status !== '完成').length} 個批次`, true)}${card('平均週期時間', ct + ' 天', 'Little\'s Law：WIP ÷ 每日產出 50 片', ct < 10)}${card('庫存金額', 'NT$ ' + num(invValue() / 1e6, 1) + ' 百萬', '原物料＋晶圓庫', true)}</div>
  <div class="g2"><div class="card"><h2>近 8 週趨勢</h2>${lineChart([{ name: '準時交貨率 %', c: '#0e7a6f', data: k.map(x => x.otd) }, { name: '良率 %', c: '#e0a400', data: k.map(x => x.yld) }], k.map(x => x.wk), { min: 80, max: 100, label: '準時交貨率與良率趨勢', lines: [{ v: 95, c: '#0e7a6f', t: '目標' }] })}</div>
  <div class="card"><h2>各站 WIP（片）</h2><p class="muted">黃色是微影站，晶圓會回來兩次，是全廠瓶頸。</p>${bars(byStation)}</div></div>
  <div class="card"><h2>待處理事項 ${al.length ? tag(al.length + ' 件', 'red') : tag('無', 'ok')}</h2><ul class="log">${al.map(([c, t, p]) => `<li>${tag(c === 'red' ? '緊急' : '注意', c)} ${esc(t)}　<a href="#${p}">前往處理</a></li>`).join('') || '<li class="muted">目前沒有異常。</li>'}</ul></div>
  <p class="muted">本 Demo 所有數字均為教學用模擬資料，公司與客戶名稱皆為虛構。</p>`;
} };

// ───── 系統架構導覽（第 1、4 週）
PAGES.arch = { view() {
  const box = (x, y, w, h, fill, t, sub, href, dark = true) => `<a href="#${href}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}"/><text x="${x + w / 2}" y="${y + h / 2 - 2}" text-anchor="middle" font-size="18" font-weight="700" fill="${dark ? '#fff' : '#063f3b'}">${t}</text><text x="${x + w / 2}" y="${y + h / 2 + 18}" text-anchor="middle" font-size="12.5" fill="${dark ? '#c9efe4' : '#063f3b'}">${sub}</text></a>`;
  return intro('系統架構導覽', '這是學生一學期要親手做出來的整套系統。點任何一個方塊，就能進入那個系統的畫面。', '第 1、4、14 週') +
  `<div class="card arch"><svg class="chart" viewBox="0 0 900 420" role="img" aria-label="嶺芯半導體系統架構圖">
  <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#063f3b"/></marker></defs>
  <g font-family="Noto Sans TC,sans-serif">
  <text x="20" y="34" font-size="13" fill="#5b6a67">ISA-95 第 4 層：企業規劃（天、週、月）</text>
  <text x="20" y="214" font-size="13" fill="#5b6a67">第 3 層：製造營運（小時、分鐘）</text>
  <text x="20" y="364" font-size="13" fill="#5b6a67">第 2 層以下：設備（秒）</text>
  <path d="M10 180H890M10 330H890" stroke="#dbe5e3" stroke-dasharray="6 5"/>
  ${box(40, 60, 170, 80, '#ffc83d', '模擬平台', '客戶下單、事件卡', 'events', false)}
  ${box(330, 50, 240, 100, '#063f3b', 'ERP', '主資料・訂單・採購庫存・MRP', 'master')}
  ${box(660, 60, 190, 80, '#0e7a6f', '營運儀表板', 'KPI 與待處理事項', 'dash')}
  ${box(110, 225, 170, 80, '#0e7a6f', 'APS 排程', '機台與順序', 'aps')}
  ${box(365, 225, 170, 80, '#0e7a6f', 'MES 現場', '批次過站・Hold', 'mes')}
  ${box(620, 225, 170, 80, '#0e7a6f', 'WMS 晶圓庫', '儲位・庫齡・盤點', 'wms')}
  ${box(365, 345, 170, 64, '#57c9b4', 'EAP 機台', '參數・SPC', 'eap', false)}
  ${box(620, 345, 170, 64, '#e7f4f1', '品質與良率', '良率・追溯・8D', 'qm', false)}
  <g stroke="#063f3b" stroke-width="2.2" fill="none" marker-end="url(#ar)">
  <path d="M210 100H326"/><path d="M570 100H656"/><path d="M380 150L250 221"/><path d="M280 265H361"/><path d="M450 341V309"/><path d="M535 265H616"/><path d="M520 150V221"/><path d="M705 225L560 154"/><path d="M535 377H616"/></g>
  <g font-size="12" fill="#063f3b"><text x="230" y="92">訂單</text><text x="262" y="182">工單</text><text x="290" y="258">排程</text><text x="458" y="330">機台數據</text><text x="545" y="258">完工入庫</text><text x="528" y="196">完工回報</text><text x="610" y="180">出貨</text><text x="548" y="370">品質數據</text></g></g></svg></div>
  <div class="card">${table(['系統', '在做什麼', '學生在哪一週做'], [
    ['ERP', '錢與單：訂單、採購、庫存、成本', '第 5 至 8 週'], ['APS', '有限產能下，決定機台與加工順序', '第 10 週'], ['WMS', '晶圓與材料放在哪個儲位、放多久', '第 11 週'],
    ['MES', '每一批晶圓走到哪一站、做得好不好', '第 12 週'], ['EAP', '機台參數自動收集，異常自動 Hold', '第 12 週'], ['品質', '良率、管制圖、追溯與 8D', '第 13 週'], ['串接與儀表板', '五套系統資料互傳、KPI', '第 14 週']
  ].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`))}</div>
  <div class="explain"><b>建議的展示順序：</b>第一次看先走一遍「一張訂單走到底」→ 再到「訂單與交期」試算一張急單 → 到「MRP」看要買多少料 → 到「APS」比較排程規則 → 啟動模擬時鐘，看「MES」批次過站、「EAP」機台數據 → 到「事件卡模擬」觸發一個事件 → 回「營運儀表板」看影響。右上角可以切換角色，看看不同人能看到、能做的事有什麼不同。</div>`;
} };

// ───── 主資料（第 6 週）
let mTab = 'items', mq = '';
PAGES.master = { view() {
  const tabs = [['items', '料號'], ['bom', '物料清單 BOM'], ['cust', '客戶'], ['supp', '供應商'], ['audit', '稽核軌跡']];
  const f = s => !mq || JSON.stringify(s).includes(mq);
  let body = '';
  if (mTab === 'items') body = table(['料號', '名稱', '類別', '單位', '#標準成本', can('price') ? '#售價' : '售價'], S.items.filter(f).map(i => `<tr><td>${esc(i.no)}</td><td>${esc(i.name)}</td><td>${i.type === 'FG' ? tag('成品') : tag('原物料', 'gray')}</td><td>${esc(i.unit)}</td><td class="n">${num(i.cost)}</td><td class="n">${i.price ? (can('price') ? num(i.price) : '🔒 無權限') : '—'}</td></tr>`)) +
    `<form class="row" id="newItem"><label>新增料號名稱<input id="niName" placeholder="例如：KrF 光阻（新廠牌）" required></label><label>類別<select id="niType"><option value="RM">原物料</option><option value="FG">成品</option></select></label><button class="btn teal" type="submit">新增料號</button></form><p class="muted">新增前系統會自動找名稱相似的料號，避免同一種東西被建成兩個料號（防呆）。只有主管可以新增。</p>`;
  if (mTab === 'bom') body = S.items.filter(i => i.type === 'FG').map(fg => `<div class="card"><h3>${esc(fg.no)}　${esc(fg.name)}</h3>${table(['原物料', '名稱', '#每片用量', '單位'], S.bom[fg.no].map(([no, q]) => `<tr><td>${no}</td><td>${esc(item(no).name)}</td><td class="n">${q}</td><td>${esc(item(no).unit)}</td></tr>`))}</div>`).join('');
  if (mTab === 'cust') body = table(['編號', '客戶', '付款條件', '#信用額度'], S.customers.filter(f).map(c => `<tr><td>${c.id}</td><td>${esc(c.name)}</td><td>${esc(c.terms)}</td><td class="n">${can('price') ? num(c.credit) : '🔒'}</td></tr>`));
  if (mTab === 'supp') body = table(['編號', '供應商', '供應品項', '#前置時間（天）', '付款帳戶', ''], S.suppliers.filter(f).map(s => `<tr><td>${s.id}</td><td>${esc(s.name)}</td><td>${esc(s.items)}</td><td class="n">${s.lead}</td><td>${s.pending ? tag('待主管核准：' + s.pending, 'gold') : esc(s.account)}</td><td>${s.pending ? `<button class="btn sm teal" data-act="approveAcct" data-id="${s.id}">核准</button>` : `<button class="btn sm ghost" data-act="chgAcct" data-id="${s.id}" style="color:#063f3b">修改帳戶</button>`}</td></tr>`)) + '<div class="explain">修改供應商的付款帳戶，要第二個人核准才生效（雙人覆核）。這是防止「假冒供應商要求換帳戶」詐騙的內部控制。</div>';
  if (mTab === 'audit') body = table(['時間', '誰', '做了什麼'], S.audit.map(a => `<tr><td>${esc(a.t)}</td><td>${esc(a.who)}</td><td>${esc(a.what)}</td></tr>`)) + '<p class="muted">每一次修改主資料都會留下紀錄，會計師查帳時看的就是這裡。</p>';
  return intro('主資料', '料號、BOM、客戶、供應商是整套系統的地基，訂單、採購、生產都會引用它們。', '第 6 週') +
    `<div class="tabs">${tabs.map(([k, t]) => `<button data-act="mTab" data-k="${k}" aria-pressed="${k === mTab}">${t}</button>`).join('')}</div>${['items', 'cust', 'supp'].includes(mTab) ? `<div class="row"><label>搜尋<input id="mq" value="${esc(mq)}" placeholder="輸入名稱或編號"></label></div>` : ''}<div class="card">${body}</div>`;
}, after() {
  const q = $('#mq'); if (q) q.addEventListener('input', () => { mq = q.value; const p = q.selectionStart; rerender(); const n = $('#mq'); n.focus(); n.setSelectionRange(p, p); });
  const f = $('#newItem'); if (f) f.addEventListener('submit', e => {
    e.preventDefault(); if (deny('master')) return;
    const name = $('#niName').value.trim(), type = $('#niType').value;
    const key = name.replace(/[（(].*?[)）]|\s/g, '');
    const sim = S.items.find(i => i.name.replace(/\s/g, '').includes(key.slice(0, 4)) || key.includes(i.name.replace(/\s/g, '').slice(0, 4)));
    if (sim && !f.dataset.ok) { f.dataset.ok = 1; toast(`可能重複：已有「${sim.no} ${sim.name}」。確定要新增請再按一次。`); return; }
    const pre = type === 'FG' ? 'FG-WF-' : 'RM-XX-';
    const no = pre + String(S.items.filter(i => i.no.startsWith(pre)).length + 1).padStart(4, '0');
    S.items.push({ no, name, type, unit: type === 'FG' ? '片' : '件', cost: 0, lead: 14, daily: 0, sd: 0, supplier: 'S02' });
    audit(`新增料號 ${no} ${name}`); save(); toast(`已新增 ${no}`); rerender();
  });
} };

// ───── 訂單與交期（第 7 週）
const FLOW = ['草稿', '已確認', '生產中', '已出貨', '已開票', '已結案'];
let ctp = null;
const calcCtp = (qty, fromWeek) => {
  let left = qty; const alloc = [];
  S.capacity.forEach((w, i) => { if (i < fromWeek || left <= 0) return; const free = w.cap - w.used, take = Math.min(free, left); if (take > 0) { alloc.push({ wk: w.wk, i, q: take }); left -= take; } });
  return { alloc, left };
};
PAGES.orders = { view() {
  const pr = can('price');
  const rows = S.orders.slice().reverse().map(o => { const i = FLOW.indexOf(o.status), next = FLOW[i + 1];
    return `<tr class="${trk(o.no === TR.so)}"><td>${o.no === TR.so ? '📍 ' : ''}${o.no}</td><td>${esc(cust(o.customer).name)}</td><td>${esc(item(o.item).name)}</td><td class="n">${num(o.qty)}</td><td class="n">${pr ? num(o.qty * o.price) : '🔒'}</td><td>${o.due}</td><td>${tag(o.status, o.status === '草稿' ? 'gray' : o.status === '已結案' ? 'ok' : '')}</td><td>${next ? `<button class="btn sm teal" data-act="nextSt" data-id="${o.no}">→ ${next}</button>` : ''} ${['草稿', '已確認'].includes(o.status) ? `<button class="btn sm ghost" style="color:#063f3b" data-act="cancelSo" data-id="${o.no}">取消</button>` : ''} ${o.no !== TR.so && !o.cancel ? `<button class="btn sm ghost" style="color:#063f3b" data-act="track" data-id="${o.no}" title="在每一頁標出這張訂單的位置">📍 追蹤</button>` : ''}</td></tr>`; });
  const cap = S.capacity.map(w => `<tr><td>${w.wk}</td><td class="n">${num(w.cap)}</td><td class="n">${num(w.used)}</td><td class="n"><b>${num(w.cap - w.used)}</b></td></tr>`);
  return intro('訂單與交期', '業務接單、當場試算能不能交貨（CTP），訂單狀態只能照規則一步一步往下走（狀態機）。', '第 7 週') +
  `<div class="g2"><div class="card"><h2>交期試算（CTP）</h2>
  <form class="row" id="ctpF"><label>客戶<select id="cCu">${S.customers.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><label>產品<select id="cIt">${S.items.filter(i => i.type === 'FG').map(i => `<option value="${i.no}">${esc(i.name)}</option>`).join('')}</select></label><label>數量（片）<input id="cQ" type="number" min="25" step="25" value="${ctp ? ctp.qty : 1500}"></label><label>最快要第幾週<select id="cW">${S.capacity.map((w, i) => `<option value="${i}"${ctp && ctp.from === i ? ' selected' : ''}>${w.wk}</option>`).join('')}</select></label><button class="btn teal">試算</button></form>
  ${ctp ? `<div class="result ${ctp.left > 0 ? 'bad' : ''}">${ctp.alloc.map(a => `${a.wk} 可交 <b>${num(a.q)}</b> 片`).join('，') || '指定週次之後都沒有剩餘產能'}${ctp.left > 0 ? `，還差 <b>${num(ctp.left)}</b> 片排不進來，需和客戶討論或加班。` : '。'}<br>${ctp.alloc.length > 1 ? `建議：分批交貨，或在 ${ctp.alloc[ctp.alloc.length - 1].wk} 一次交齊。` : ctp.alloc.length ? '可以如期交貨。' : ''}
  ${ctp.left === 0 ? `<div style="margin-top:8px"><button class="btn sm teal" data-act="mkSo">依此建立訂單</button></div>` : ''}</div>` : ''}
  </div><div class="card"><h2>未來四週產能</h2>${table(['週次', '#產能', '#已承諾', '#剩餘可承諾'], cap)}<p class="muted">剩餘可承諾 ＝ 產能 － 已承諾。示範數字以全廠每週 7,000 片計。</p></div></div>
  <div class="card"><h2>訂單清單</h2>${table(['訂單', '客戶', '產品', '#數量', pr ? '#金額' : '#金額', '交期', '狀態', '動作'], rows)}<p class="muted">狀態順序：${FLOW.join(' → ')}。生產中之後就不能直接取消，要走變更流程。切換成「倉管」角色會看不到金額。</p></div>`;
}, after() {
  $('#ctpF').addEventListener('submit', e => { e.preventDefault(); const qty = Math.max(25, +$('#cQ').value || 0), from = +$('#cW').value; ctp = { qty, from, cu: $('#cCu').value, it: $('#cIt').value, ...calcCtp(qty, from) }; rerender(); });
  if (ctp) { $('#cCu').value = ctp.cu; $('#cIt').value = ctp.it; }
} };

// ───── 採購與庫存（第 8 週）
PAGES.purchase = { view() {
  const rm = S.items.filter(i => i.type === 'RM' && i.daily);
  const rows = rm.map(i => { const oh = onHand(i.no), r = rop(i), low = oh <= r; return `<tr class="${low ? 'warn' : ''}"><td>${esc(i.name)}</td><td class="n">${num(oh)}</td><td class="n">${num(onOrder(i.no))}</td><td class="n">${i.daily}</td><td class="n">${i.sd}</td><td class="n">${i.lead}</td><td class="n">${num(ss(i))}</td><td class="n">${num(r)}</td><td>${low ? tag('低於再訂購點', 'red') + ` <button class="btn sm teal" data-act="mkPo" data-id="${i.no}">建立請購</button>` : tag('正常', 'ok')}</td></tr>`; });
  const batches = S.stock.slice().sort((a, b) => a.item.localeCompare(b.item) || a.exp.localeCompare(b.exp)).map((b, i, arr) => { const first = arr.findIndex(x => x.item === b.item) === i, d = daysBetween(S.today, b.exp); return `<tr><td>${esc(item(b.item).name)}</td><td>${b.batch}</td><td class="n">${num(b.qty)}</td><td>${b.exp}</td><td>${d < 60 ? tag(`${d} 天後到期`, 'gold') : ''} ${first ? tag('FEFO 優先領用') : ''}</td></tr>`; });
  const po = S.pos.map(p => { const m = match3(p); return `<tr class="${m === '不一致' ? 'warn' : ''}"><td>${p.no}</td><td>${esc(supp(p.supplier).name)}</td><td>${esc(item(p.item).name)}</td><td class="n">${num(p.qty)}</td><td class="n">${num(p.recv)}</td><td class="n">${num(p.inv)}</td><td>${m === '一致' ? tag('一致', 'ok') : m === '不一致' ? tag('不一致', 'red') : tag(m, 'gray')}</td><td>${tag(p.status, p.status === '已付款' ? 'ok' : 'gray')}</td><td>${p.recv < p.qty ? `<button class="btn sm teal" data-act="recv" data-id="${p.no}">收料</button>` : ''} ${p.status === '待付款' ? `<button class="btn sm" data-act="pay" data-id="${p.no}">付款</button>` : ''}</td></tr>`; });
  const tx = S.txns.slice(-8).reverse().map(t => `<tr><td>${t.t}</td><td>${esc(item(t.item).name)}</td><td>${t.batch}</td><td>${t.type}</td><td class="n ${t.qty < 0 ? 'down' : 'up'}">${t.qty > 0 ? '+' : ''}${num(t.qty)}</td><td>${esc(t.by)}</td></tr>`);
  return intro('採購與庫存', '安全庫存與再訂購點自動計算，低於就提醒請購；付款前做三方比對；庫存由每一筆異動加總而來。', '第 8 週') +
  `<div class="card"><h2>原物料庫存與補貨提醒</h2>${table(['原物料', '#現有', '#在途', '#日均用量', '#用量標準差', '#前置天數', '#安全庫存', '#再訂購點', '狀態'], rows)}<p class="muted">安全庫存 ＝ 1.65 × 用量標準差 × √前置天數（服務水準 95%）；再訂購點 ＝ 日均用量 × 前置天數 ＋ 安全庫存。</p></div>
  <div class="card"><h2>採購單與三方比對</h2>${table(['採購單', '供應商', '品項', '#訂購', '#實收', '#發票數量', '三方比對', '狀態', '動作'], po)}<p class="muted">PO-2703-003 訂 100 瓶、只收到 95 瓶，發票卻請 100 瓶：系統會擋下付款。</p></div>
  <div class="g2"><div class="card"><h2>批號與效期（FEFO）</h2>${table(['品項', '批號', '#數量', '到期日', ''], batches)}</div><div class="card"><h2>最近庫存異動</h2>${table(['日期', '品項', '批號', '類型', '#數量', '經手人'], tx)}<p class="muted">沒有人能直接改「庫存數量」，每次變動都要新增一筆異動，就像存摺。</p></div></div>`;
} };

// ───── MRP（第 10 週）
const mrpCalc = () => {
  const need = {};
  S.workOrders.filter(w => w.status === '已開立').forEach(w => S.bom[w.item].forEach(([no, q]) => { need[no] = (need[no] || 0) + w.qty * q; }));
  S.orders.filter(o => o.status === '已確認' && !S.workOrders.some(w => w.so === o.no)).forEach(o => S.bom[o.item].forEach(([no, q]) => { need[no] = (need[no] || 0) + o.qty * q; }));
  return Object.entries(need).map(([no, g]) => { const oh = onHand(no), oo = onOrder(no); return { no, g: Math.ceil(g), oh, oo, net: Math.max(0, Math.ceil(g - oh - oo)) }; });
};
PAGES.mrp = { view() {
  const m = mrpCalc(), noWo = S.orders.filter(o => o.status === '已確認' && !S.workOrders.some(w => w.so === o.no));
  return intro('MRP 物料需求', 'ERP 依訂單、BOM 和庫存，自動算出要生產什麼（工單）、要買多少料（採購建議）。', '第 10 週') +
  `<div class="explain">流程：銷售訂單（ERP）→ 主生產排程 → <b>MRP</b> → 生產工單交給 APS 與 MES、採購建議交給採購。ERP 決定「做什麼、做多少、何時要」。</div>
  <div class="card"><h2>已確認、還沒開工單的訂單</h2>${table(['訂單', '客戶', '產品', '#數量', '交期', ''], noWo.map(o => `<tr class="${trk(o.no === TR.so)}"><td>${o.no === TR.so ? '📍 ' : ''}${o.no}</td><td>${esc(cust(o.customer).name)}</td><td>${esc(item(o.item).name)}</td><td class="n">${num(o.qty)}</td><td>${o.due}</td><td><button class="btn sm teal" data-act="mkWo" data-id="${o.no}">開立工單</button></td></tr>`))}</div>
  <div class="card"><h2>物料淨需求</h2>${table(['原物料', '#毛需求', '#現有庫存', '#在途', '#淨需求', ''], m.map(r => `<tr class="${r.net ? 'warn' : ''}"><td>${esc(item(r.no).name)}</td><td class="n">${num(r.g)}</td><td class="n">${num(r.oh)}</td><td class="n">${num(r.oo)}</td><td class="n"><b>${num(r.net)}</b></td><td>${r.net ? `<button class="btn sm teal" data-act="mkPo" data-id="${r.no}" data-q="${r.net}">轉採購單</button>` : tag('足夠', 'ok')}</td></tr>`))}<p class="muted">淨需求 ＝ 毛需求 － 現有庫存 － 在途，小於 0 以 0 計。毛需求 ＝ 工單數量 × BOM 用量。</p></div>
  <div class="card"><h2>生產工單</h2>${table(['工單', '來源訂單', '產品', '#數量', '交期', '狀態'], S.workOrders.map(w => `<tr class="${trk(w.no === TR.wo)}"><td>${w.no === TR.wo ? '📍 ' : ''}${w.no}</td><td>${w.so}</td><td>${esc(item(w.item).name)}</td><td class="n">${num(w.qty)}</td><td>${w.due}</td><td>${tag(w.status, w.status === '生產中' ? 'ok' : '')}</td></tr>`))}</div>`;
} };

// ───── APS（第 10 週）
let rule = 'EDD';
const RULES = { FIFO: '先到先做', EDD: '交期最早先做', SPT: '加工最短先做', CR: '緊急比率最小先做' };
const schedule = (jobs, r) => {
  const q = jobs.slice();
  if (r === 'EDD') q.sort((a, b) => a.dueH - b.dueH);
  if (r === 'SPT') q.sort((a, b) => a.hours - b.hours);
  if (r === 'CR') q.sort((a, b) => a.dueH / a.hours - b.dueH / b.hours);
  let t = 0; return q.map(j => { const s = t; t += j.hours; return { ...j, s, e: t, late: Math.max(0, t - j.dueH) }; });
};
const metrics = sch => ({ avg: sch.reduce((a, j) => a + j.e, 0) / (sch.length || 1), late: sch.filter(j => j.late).length, tot: sch.reduce((a, j) => a + j.late, 0), max: Math.max(0, ...sch.map(j => j.late)) });
PAGES.aps = { view() {
  const jobs = S.workOrders.filter(w => w.status !== '已完成');
  const sch = schedule(jobs, rule), m = metrics(sch), end = Math.max(...sch.map(j => j.e), ...sch.map(j => j.dueH)), W = 760, px = (W - 120) / end;
  const gantt = `<svg class="chart" viewBox="0 0 ${W} ${sch.length * 34 + 40}" role="img" aria-label="甘特圖"><g font-family="Noto Sans TC,sans-serif" font-size="12">
  ${sch.map((j, i) => `<text x="0" y="${i * 34 + 26}" fill="#14211f">${j.no === TR.wo ? '📍' : ''}${j.no.slice(-3)} ${esc(item(j.item).name.slice(0, 6))}</text><rect x="${110 + j.s * px}" y="${i * 34 + 10}" width="${Math.max(2, j.hours * px)}" height="22" rx="4" fill="${j.late ? '#e0442c' : '#0e7a6f'}"${j.no === TR.wo ? ' stroke="#ffc83d" stroke-width="4"' : ''}/><path d="M${110 + j.dueH * px} ${i * 34 + 6}v30" stroke="#ffb400" stroke-width="2.5"/>`).join('')}
  ${Array.from({ length: Math.floor(end / 8) + 1 }, (_, k) => `<text x="${110 + k * 8 * px}" y="${sch.length * 34 + 32}" fill="#5b6a67" text-anchor="middle">${k * 8}h</text>`).join('')}</g></svg>`;
  const cmp = Object.keys(RULES).map(r => { const x = metrics(schedule(jobs, r)); return `<tr${r === rule ? ' class="warn"' : ''}><th>${r} ${RULES[r]}</th><td class="n">${x.avg.toFixed(1)}</td><td class="n">${x.late}</td><td class="n">${x.tot}</td><td class="n">${x.max}</td></tr>`; });
  return intro('APS 排程', '瓶頸站微影機前面排了很多張工單，要先做哪一張？換一個派工法則，結果就不一樣。', '第 10 週') +
  `<div class="tabs">${Object.keys(RULES).map(r => `<button data-act="rule" data-k="${r}" aria-pressed="${r === rule}">${r}　${RULES[r]}</button>`).join('')}</div>
  <div class="card"><h2>微影機甘特圖（${rule}）</h2>${gantt}<div class="legend"><span><i style="background:#0e7a6f"></i>準時</span><span><i style="background:#e0442c"></i>會延誤</span><span><i style="background:#ffb400"></i>交期</span></div></div>
  <div class="kpis"><div class="kpi"><span>平均完成時間</span><b>${m.avg.toFixed(1)} h</b></div><div class="kpi"><span>延誤張數</span><b>${m.late}</b></div><div class="kpi"><span>總延誤時數</span><b>${m.tot} h</b></div><div class="kpi"><span>最嚴重延誤</span><b>${m.max} h</b></div></div>
  <div class="card"><h2>四種規則比較</h2>${table(['規則', '#平均完成(h)', '#延誤張數', '#總延誤(h)', '#最嚴重延誤(h)'], cmp)}<p class="muted">沒有一種規則每項都最好：先決定目標（平均等待短？延誤最少？），再選規則。這就是限制理論說的「管好瓶頸」。</p></div>`;
} };

// ───── MES（第 12 週）
let selLot = null;
const STEPCOL = s => S.route[s] ? S.route[s].st : '完成';
const trackOut = (l, bad = 0, defect = '') => {
  l.hist.push({ step: l.step, st: S.route[l.step].st, eq: l.eq, op: role, in: S.today, out: S.today, good: l.qty - bad, bad, defect, mat: l.step === 1 || l.step === 4 ? S.stock.filter(b => b.item === 'RM-PR-0001').sort((a, b) => a.exp.localeCompare(b.exp))[0]?.batch || '' : '' });
  l.qty -= bad; l.step++;
  if (l.step >= S.route.length) { l.status = '完成'; l.eq = ''; toWms(l); return; }
  l.status = '等待'; l.eq = S.route[l.step].eq[0];
};
const toWms = l => {
  const b = S.bins.find(x => !x.lot); if (!b) return;
  Object.assign(b, { lot: l.id, item: l.item, qty: l.qty, sys: l.qty, inDate: S.today });
  log('MES', 'WMS', `批次 ${l.id} 完工，入庫上架 ${b.code}`); log('MES', 'ERP', `批次 ${l.id} 完工 ${l.qty} 片，更新工單 ${l.wo}`);
};
PAGES.mes = { view() {
  const cols = S.route.map((r, i) => `<div class="col"><h3><span>${i + 1}. ${r.st}</span><span class="muted">${S.lots.filter(l => l.step === i).length}</span></h3>${S.lots.filter(l => l.step === i).map(l => `<button class="chip ${l.status === '加工中' ? 'run' : l.status === 'Hold' ? 'hold' : ''} ${selLot === l.id ? 'sel' : ''}${trk(TR.lots.has(l.id))}" data-act="lot" data-id="${l.id}">${l.id}<small>${l.status}${l.eq ? '・' + l.eq : ''}</small></button>`).join('')}</div>`).join('');
  const l = S.lots.find(x => x.id === selLot);
  const detail = l ? `<div class="card"><h2>批次 ${l.id}　${tag(l.status, l.status === 'Hold' ? 'red' : l.status === '加工中' ? 'ok' : '')}</h2>
    <p class="muted">工單 ${l.wo}・${esc(item(l.item).name)}・${l.qty} 片・目前：${STEPCOL(l.step)}${l.eq ? '（' + l.eq + '）' : ''}${l.hold ? '・Hold 原因：' + esc(l.hold) : ''}</p>
    <div class="steps">${S.route.map((r, i) => `<span class="${i < l.step ? 'done' : i === l.step ? 'now' : ''}" title="${r.st}"></span>`).join('')}</div>
    <div class="row">${l.status === '等待' ? `<button class="btn teal" data-act="tin" data-id="${l.id}">Track-in 進站</button>` : ''}${l.status === '加工中' ? `<button class="btn teal" data-act="tout" data-id="${l.id}">Track-out 出站</button>` : ''}${l.status !== 'Hold' && l.status !== '完成' ? `<button class="btn red" data-act="hold" data-id="${l.id}">Hold 暫停</button>` : ''}${l.status === 'Hold' ? `<button class="btn" data-act="release" data-id="${l.id}">工程判定：放行</button>` : ''}</div>
    <h3>批次履歷</h3>${table(['站別', '機台', '操作人員', '#良品', '#不良', '不良類型', '材料批號'], l.hist.map(h => `<tr><td>${h.st}</td><td>${h.eq}</td><td>${esc(h.op)}</td><td class="n">${h.good}</td><td class="n">${h.bad}</td><td>${h.defect || ''}</td><td>${h.mat || ''}</td></tr>`))}</div>` : '<div class="card muted">點一個批次，看它的途程進度、進出站與完整履歷。</div>';
  return intro('MES 製造現場', '每一批晶圓現在在哪一站、哪台機台、做得好不好。進站、出站、Hold 都在這裡。', '第 12 週') +
  `<div class="explain">晶圓會兩次回到微影站（第 2、5 站），這就是重入式流程。啟動右上角的模擬時鐘，批次會自己往前走。</div><div class="board">${cols}</div>${detail}`;
} };

// ───── EAP（第 12 週）
let selEq = 'DP-01';
const spc = e => {
  const ucl = e.mean + 3 * e.sd, lcl = e.mean - 3 * e.sd, s = e.series, out = [];
  s.forEach((v, i) => { if (v > ucl || v < lcl) out.push([i, '超出管制界限']); });
  for (let i = 6; i < s.length; i++) { const w = s.slice(i - 6, i + 1); if (w.every(v => v > e.mean) || w.every(v => v < e.mean)) out.push([i, '連續 7 點在中心線同一側']); }
  for (let i = 5; i < s.length; i++) { const w = s.slice(i - 5, i + 1); if (w.every((v, k) => !k || v > w[k - 1])) out.push([i, '連續 6 點上升']); }
  return { ucl, lcl, out };
};
const oee = e => e.avail * e.perf * e.yield;
PAGES.eap = { view() {
  const tiles = S.equipment.map(e => { const v = e.series[e.series.length - 1]; return `<button class="tile ${selEq === e.id ? 'sel' : ''}" data-act="eq" data-id="${e.id}"><b><span class="dot ${e.state === '故障' ? 'down' : e.state === '保養' ? 'pm' : e.state === '待機' ? 'idle' : ''}"></span>${e.id}</b><div class="muted">${e.name}・${e.state}</div><div>${e.param} <b>${v}</b> ${e.unit}</div></button>`; }).join('');
  const e = S.equipment.find(x => x.id === selEq), c = spc(e), bad = new Set(c.out.map(o => o[0]));
  return intro('EAP 機台', '機台參數由 EAP 自動收集，送進 SPC 管制圖判斷；一出現異常，正在這台機台上的批次會被自動 Hold。', '第 12、13 週') +
  `<div class="tiles">${tiles}</div>
  <div class="card" style="margin-top:14px"><h2>${e.id} ${e.name}：${e.param}（${e.unit}）管制圖</h2>${lineChart([{ name: e.param, c: '#0e7a6f', data: e.series }], e.series.map((_, i) => '#' + (i + 1)), { min: Math.min(c.lcl, ...e.series) - e.sd * 0.5, max: Math.max(c.ucl, ...e.series) + e.sd * 0.5, label: '管制圖', lines: [{ v: c.ucl, c: '#e0442c', t: 'UCL' }, { v: e.mean, c: '#063f3b', t: 'CL' }, { v: c.lcl, c: '#e0442c', t: 'LCL' }], flag: (v, i) => bad.has(i), fmt: v => v.toFixed(1) })}
  <div class="result ${c.out.length ? 'bad' : ''}">${c.out.length ? '偵測到異常：' + [...new Set(c.out.map(o => o[1]))].join('、') + '（紅點）' : '製程穩定，沒有異常規則被觸發。'}</div>
  <div class="row" style="margin-top:10px"><button class="btn red" data-act="drift" data-id="${e.id}">模擬參數慢慢偏移</button><button class="btn" data-act="breakEq" data-id="${e.id}">${e.state === '故障' ? '修復機台' : '模擬機台故障'}</button></div></div>
  <div class="card"><h2>機台效率 OEE</h2>${table(['機台', '狀態', '#可用率', '#效能', '#良率', '#OEE'], S.equipment.map(x => `<tr><td>${x.id} ${x.name}</td><td>${x.state}</td><td class="n">${pct(x.avail)}</td><td class="n">${pct(x.perf)}</td><td class="n">${pct(x.yield)}</td><td class="n"><b>${pct(oee(x))}</b></td></tr>`))}<p class="muted">OEE ＝ 可用率 × 效能 × 良率。三個都不錯，乘起來常常只剩七成多。</p></div>`;
} };
const eapCheck = (e, limitOnly) => {
  const c = spc(e), lastBad = c.out.some(o => o[0] === e.series.length - 1 && (!limitOnly || o[1] === '超出管制界限'));
  if (!lastBad) return;
  const hit = S.lots.filter(l => l.eq === e.id && l.status !== 'Hold' && l.status !== '完成');
  hit.forEach(l => { l.status = 'Hold'; l.hold = `EAP：${e.id} ${e.param}異常（${c.out.filter(o => o[0] === e.series.length - 1).map(o => o[1]).join('、')}）`; });
  log('EAP', 'MES', `${e.id} ${e.param}觸發 SPC 規則，自動 Hold ${hit.length} 批`, '已處理');
  toast(hit.length ? `EAP 偵測 ${e.id} 異常，已自動 Hold ${hit.length} 批` : `EAP 偵測 ${e.id} 異常，已通知工程師（目前沒有批次在這台機台上）`);
};

// ───── WMS（第 11 週）
let pickSel = [], selBin = null;
const age = b => daysBetween(b.inDate, S.today);
PAGES.wms = { view() {
  const map = z => `<h3>${z} 區</h3><div class="map">${S.bins.filter(b => b.code.includes('-' + z + '-')).map(b => `<button class="bin ${b.lot ? 'a' + (age(b) > 120 ? 2 : age(b) > 60 ? 1 : 0) : ''} ${pickSel.includes(b.code) ? 'pick' : ''} ${b.qty !== b.sys ? 'diff' : ''}${trk(TR.bins.has(b.code))}" data-act="bin" data-id="${b.code}" title="${b.code}">${b.code.slice(-4)}${b.lot ? '<br>' + age(b) + '天' : ''}</button>`).join('')}</div>`;
  const b = S.bins.find(x => x.code === selBin);
  const diffs = S.bins.filter(x => x.qty !== x.sys);
  return intro('WMS 晶圓庫', 'ERP 只知道「晶圓庫有幾片」，WMS 知道「哪一盒放在哪一格、放了幾天」。', '第 11 週') +
  `<div class="g2"><div class="card">${map('A')}${map('B')}<div class="legend"><span><i style="background:#cdeedd"></i>60 天內</span><span><i style="background:#fff1c4"></i>60–120 天</span><span><i style="background:#fcd3ca"></i>超過 120 天</span><span><i style="background:#eef1f1"></i>空儲位</span><span><i style="border:2px dashed #e0442c"></i>帳實不符</span></div><p class="muted">儲位碼 WB-A-02-5 ＝ 晶圓庫、A 區、第 2 排、第 5 格。</p></div>
  <div><div class="card"><h2>揀貨出庫（先進先出）</h2><form class="row" id="pickF"><label>產品<select id="pIt">${S.items.filter(i => i.type === 'FG').map(i => `<option value="${i.no}">${esc(i.name)}</option>`).join('')}</select></label><label>盒數<input id="pN" type="number" min="1" max="10" value="3"></label><button class="btn teal">產生揀貨單</button></form>
  ${pickSel.length ? `<div class="result">請到以下儲位取貨（入庫最早的優先）：<b>${pickSel.join('、')}</b><div style="margin-top:8px"><button class="btn sm teal" data-act="doPick">確認出庫</button></div></div>` : ''}</div>
  <div class="card"><h2>儲位資訊</h2>${b ? (b.lot ? `<p><b>${b.code}</b>　批號 ${b.lot}<br>${esc(item(b.item).name)}<br>帳上 ${b.sys} 片、實際 ${b.qty} 片<br>入庫 ${b.inDate}（${age(b)} 天）</p>` : `<p>${b.code}：空儲位</p>`) : '<p class="muted">點地圖上的儲位查看內容。</p>'}</div>
  <div class="card"><h2>循環盤點差異</h2>${diffs.length ? table(['儲位', '#帳上', '#實際', ''], diffs.map(x => `<tr class="warn"><td>${x.code}</td><td class="n">${x.sys}</td><td class="n">${x.qty}</td><td><button class="btn sm" data-act="adjust" data-id="${x.code}">查明後調整</button></td></tr>`)) : '<p class="muted">帳實相符。</p>'}<p class="muted">發現差異先查異動紀錄找原因，再新增一筆「盤點調整」，不能直接改數字。</p></div></div></div>`;
}, after() {
  $('#pickF').addEventListener('submit', e => { e.preventDefault(); const it = $('#pIt').value, n = Math.max(1, +$('#pN').value || 1);
    pickSel = S.bins.filter(b => b.lot && b.item === it).sort((a, b) => a.inDate.localeCompare(b.inDate)).slice(0, n).map(b => b.code);
    if (!pickSel.length) toast('這個產品目前沒有庫存'); rerender(); });
} };

// ───── 一張訂單走到底：從詢價到收款的導覽
const SYS = ['ERP', 'APS', 'MES', 'EAP', 'WMS', 'QM'];
const SYSN = { ERP: '企業資源規劃', APS: '排程', MES: '製造執行', EAP: '機台自動化', WMS: '倉儲', QM: '品質' };
const FQ = 500, FLOSS = 25, FLOTS = (FQ + FLOSS) / 25, FCU = 'C001', FIT = 'FG-WF-0001';
const fNo = (p, list) => p + String(list.length + 1).padStart(3, '0');
const fNew = () => ({ i: 0, done: -1, st: 0, snap: [], docs: [] });
const FS = () => S.flow || (S.flow = fNew());
const kv = rows => `<dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
const FSTEPS = [
  { t: '客戶詢價', who: '業務', sys: ['ERP'], run(F) {
    const c = cust(FCU), it = item(FIT), open = S.orders.filter(o => o.customer === FCU && o.status !== '已結案').reduce((a, o) => a + o.qty * o.price, 0), amt = FQ * it.price;
    F.amt = amt;
    return { plain: `${c.name} 打電話來：「${it.name}，${FQ} 片，越快越好。」業務第一件事不是說好，而是先在 ERP 查這個客戶和這個產品。`,
      body: kv([['客戶', `${c.id} ${esc(c.name)}（主資料有這個客戶 ✓）`], ['付款條件', c.terms], ['信用額度', num(c.credit) + ' 元'], ['未結訂單金額', num(open) + ' 元'], ['這張訂單金額', `${num(FQ)} 片 × ${num(it.price)} ＝ <b>${num(amt)} 元</b>`], ['判斷', open + amt <= c.credit ? tag('額度足夠，可以接', 'ok') : tag('超過額度，需主管核准', 'red')]]),
      flow: '只在 ERP 查詢，還沒有產生任何單據', wk: '第 6、7 週：主資料、信用額度' };
  } },
  { t: '交期試算', who: '業務', sys: ['ERP', 'APS'], run(F) {
    const r = calcCtp(FQ, 1), last = r.alloc[r.alloc.length - 1] || { wk: S.capacity[3].wk, i: 3 };
    F.due = S.today.slice(0, 8) + String(Math.min(28, 7 + last.i * 7 + 3)).padStart(2, '0'); F.capWeek = last.i;
    return { plain: '客戶問「什麼時候能交？」業務不能憑感覺回答。系統會去看未來幾週的產能還剩多少，算出最快能交貨的日子，這叫 CTP（可承諾產能）。',
      body: table(['週次', '#產能', '#已承諾', '#剩餘'], S.capacity.map((w, i) => `<tr${i === last.i ? ' class="warn"' : ''}><td>${w.wk}</td><td class="n">${num(w.cap)}</td><td class="n">${num(w.used)}</td><td class="n">${num(w.cap - w.used)}</td></tr>`)) + `<div class="result">第 1 週已經滿了，所以從第 2 週開始找。${r.alloc.map(a => `${a.wk} 排得進 ${num(a.q)} 片`).join('，')}。業務回覆客戶：<b>${F.due} 交貨</b>。</div>`,
      flow: 'ERP 向 APS 詢問產能', wk: '第 7、10 週：ATP / CTP' };
  } },
  { t: '建立銷售訂單', who: '業務', sys: ['ERP'], run(F) {
    const no = fNo('SO-2703-', S.orders); F.so = no; S.capacity[F.capWeek].used += FQ;
    S.orders.push({ no, customer: FCU, item: FIT, qty: FQ, price: item(FIT).price, due: F.due, status: '已確認', created: S.today, flow: 1 });
    F.docs.push(['銷售訂單', no, 'orders']); S.track = no; audit(`建立訂單 ${no}（導覽）`);
    return { plain: '客戶同意交期，業務在 ERP 建立銷售訂單。從這一刻起，這張訂單有了編號，後面所有系統都會用這個編號追蹤它。',
      body: kv([['訂單編號', `<b>${no}</b>`], ['客戶', esc(cust(FCU).name)], ['產品', `${FIT} ${esc(item(FIT).name)}`], ['數量', FQ + ' 片'], ['單價', num(item(FIT).price) + ' 元'], ['交期', F.due], ['狀態', tag('已確認')]]) + `<p class="muted">狀態接下來會照順序變化：${FLOW.join(' → ')}。產能表同時扣掉 ${FQ} 片，下一個客戶就不會被重複承諾。</p>`,
      flow: '新增一筆訂單資料到 ERP', wk: '第 7 週：銷售訂單、狀態機' };
  } },
  { t: 'MRP 算材料', who: '生管', sys: ['ERP'], run(F) {
    const need = FQ + FLOSS, rows = [], buy = [];
    (S.bom[FIT] || []).forEach(([no, per]) => { const it = item(no), req = Math.ceil(need * per), oh = onHand(no), short = Math.max(0, req - oh);
      rows.push(`<tr${short ? ' class="warn"' : ''}><td>${esc(it.name)}</td><td class="n">${per}</td><td class="n">${num(req)}</td><td class="n">${num(oh)}</td><td class="n">${short ? '<b>' + num(short) + '</b>' : 0}</td></tr>`);
      if (short) buy.push([no, short]); });
    buy.forEach(([no, q]) => { const it = item(no), p = fNo('PO-2703-', S.pos); S.pos.push({ no: p, supplier: it.supplier, item: no, qty: q, price: it.cost, recv: 0, inv: 0, invPrice: 0, status: '已下單' }); F.docs.push(['採購單', p, 'purchase']); log('ERP', supp(it.supplier).name, `採購單 ${p}：${it.name} ${q} ${it.unit}`); });
    return { plain: `要做 ${FQ} 片，但生產過程會有損耗，所以多投 ${FLOSS} 片，共 ${need} 片。MRP 會照 BOM（配方表）算出每種材料要多少，再扣掉倉庫現有的，不夠的自動建議採購。`,
      body: table(['材料', '#每片用量', '#需求', '#現有庫存', '#不足'], rows) + `<div class="result">${buy.length ? `有 ${buy.length} 種材料不夠，系統已建立採購單送給供應商。` : '材料都夠，不用採購。'}</div>`,
      flow: buy.length ? 'ERP 產生採購單送給供應商' : '只在 ERP 計算', wk: '第 8、10 週：BOM、MRP' };
  } },
  { t: '開立工單', who: '生管', sys: ['ERP', 'APS'], run(F) {
    const wo = fNo('WO-2703-', S.workOrders); F.wo = wo;
    S.workOrders.push({ no: wo, so: F.so, item: FIT, qty: FQ + FLOSS, due: F.due, status: '已開立', hours: 10, dueH: 30, flow: 1 });
    const o = S.orders.find(x => x.no === F.so); o.status = '生產中';
    F.docs.push(['生產工單', wo, 'mrp']); log('ERP', 'APS', `工單 ${wo}：${FQ + FLOSS} 片，交期 ${F.due}`);
    return { plain: `訂單是「客戶要什麼」，工單是「工廠要做什麼」。一張訂單變成一張工單，${FQ + FLOSS} 片晶圓每 25 片裝一盒，拆成 ${FLOTS} 個批次（Lot）在產線上跑。`,
      body: kv([['工單編號', `<b>${wo}</b>`], ['來源訂單', F.so], ['生產數量', `${FQ + FLOSS} 片（含 ${FLOSS} 片損耗預留）`], ['批次', `${FLOTS} 批，每批 25 片`], ['訂單狀態', `${tag('已確認')} → ${tag('生產中', 'ok')}`]]),
      flow: `ERP → APS：送出工單 ${wo}`, wk: '第 10 週：工單' };
  } },
  { t: 'APS 排程', who: '生管', sys: ['APS'], run(F) {
    const jobs = S.workOrders.filter(w => w.status !== '已完成'), sch = schedule(jobs, 'EDD'), me = sch.find(j => j.no === F.wo), pos = sch.indexOf(me) + 1;
    return { plain: '最忙的機台（瓶頸）是微影機，前面已經排了好幾張工單。APS 依「交期最早先做」的規則，把這張工單插進排程。',
      body: table(['順序', '工單', '#加工(h)', '#開始(h)', '#完成(h)', '#交期(h)'], sch.map((j, k) => `<tr${j.no === F.wo ? ' class="warn"' : ''}><td>${k + 1}</td><td>${j.no}${j.no === F.wo ? ' ← 這張' : ''}</td><td class="n">${j.hours}</td><td class="n">${j.s}</td><td class="n">${j.e}</td><td class="n">${j.dueH}</td></tr>`)) + `<div class="result ${me.late ? 'bad' : ''}">這張工單排在第 ${pos} 順位，第 ${me.s} 小時開始、第 ${me.e} 小時完成，${me.late ? `會晚 ${me.late} 小時，生管要考慮加班或調整。` : '趕得上交期。'}</div>`,
      flow: `APS → MES：派工 ${F.wo}`, wk: '第 10 週：排程與派工法則' };
  } },
  { t: '倉庫發料', who: '倉管', sys: ['WMS', 'MES'], run(F) {
    const issue = (no, q) => { const out = []; S.stock.filter(b => b.item === no && b.qty > 0).sort((a, b) => a.exp.localeCompare(b.exp)).forEach(b => { if (q <= 0) return; const t = Math.min(q, b.qty); b.qty -= t; q -= t; out.push([b.batch, t]); S.txns.push({ t: S.today, item: no, batch: b.batch, qty: -t, type: '發料', by: '倉管（導覽）' }); }); return out; };
    const wf = issue('RM-WF-0001', FQ + FLOSS), pr = issue('RM-PR-0001', Math.ceil((FQ + FLOSS) * 0.05));
    F.mat = pr[0] ? pr[0][0] : ''; F.docs.push(['發料・光阻批號', F.mat || '—', 'purchase']); log('WMS', 'MES', `發料給工單 ${F.wo}：矽晶圓 ${FQ + FLOSS} 片`);
    return { plain: '倉管照工單把空白晶圓和光阻領出來給產線。先到期的那一批先發（FEFO），每一筆領料都記下批號，將來出問題才查得到。',
      body: table(['材料', '批號', '#發料數量'], [...wf.map(([b, q]) => `<tr><td>矽晶圓</td><td>${b}</td><td class="n">${num(q)} 片</td></tr>`), ...pr.map(([b, q]) => `<tr><td>KrF 光阻</td><td>${b}</td><td class="n">${q} 瓶</td></tr>`)]) + '<p class="muted">庫存同時減少，異動紀錄多了「發料」，ERP 的庫存數字也跟著變。</p>',
      flow: 'WMS → MES：材料到產線；WMS → ERP：庫存減少', wk: '第 8、11 週：FEFO、異動紀錄' };
  } },
  { t: 'MES 生產', who: '工程師', sys: ['MES', 'EAP'], sub: true, run(F) {
    if (F.st === 0) { F.lot = 'LX2703-F01'; F.hist = []; F.good = 25;
      S.lots.push({ id: F.lot, wo: F.wo, item: FIT, qty: 25, step: 0, eq: S.route[0].eq[0], status: '加工中', hold: '', hist: [], flow: 1 }); F.docs.push(['第一批批號', F.lot, 'mes']); }
    const r = S.route[F.st], eq = S.equipment.find(e => e.id === r.eq[0]), v = +(eq.mean + (Math.random() - 0.5) * eq.sd * 2).toFixed(2), bad = Math.random() < 0.25 ? 1 : 0;
    F.good -= bad; const lot = S.lots.find(l => l.id === F.lot);
    const h = { step: F.st, st: r.st, eq: eq.id, op: '工程師（導覽）', in: S.today, out: S.today, good: F.good, bad, defect: bad ? '微粒' : '', mat: (F.st === 1 || F.st === 4) ? F.mat : '' };
    F.hist.push({ ...h, v, unit: eq.unit, param: eq.param, lo: (eq.mean - 3 * eq.sd).toFixed(1), hi: (eq.mean + 3 * eq.sd).toFixed(1) });
    if (lot) { lot.hist.push(h); lot.qty = F.good; lot.step = F.st + 1; lot.eq = S.route[F.st + 1] ? S.route[F.st + 1].eq[0] : ''; lot.status = S.route[F.st + 1] ? '等待' : '完成'; }
    eq.series.push(v); eq.series = eq.series.slice(-30); F.st++;
    const fin = F.st >= S.route.length;
    return { plain: fin ? `第一批走完全部 ${S.route.length} 站，剩 ${F.good} 片良品。另外 ${FLOTS - 1} 批也用同樣的方式走完。注意微影站走了兩次，這就是重入式流程。` : `跟著第一批 ${F.lot}（25 片）走。每到一站：MES 先確認途程和配方對不對（進站），EAP 自動收集機台參數，做完再記錄良品和不良（出站）。`,
      body: `<div class="steps">${S.route.map((x, i) => `<span class="${i < F.st ? 'done' : i === F.st ? 'now' : ''}" title="${x.st}"></span>`).join('')}</div>` +
        table(['站別', '機台', 'EAP 參數', '管制範圍', '#不良', '#剩餘良品'], F.hist.map(x => `<tr${x.bad ? ' class="warn"' : ''}><td>${x.step + 1}. ${x.st}</td><td>${x.eq}</td><td>${x.param} ${x.v} ${x.unit}</td><td>${x.lo}～${x.hi}</td><td class="n">${x.bad}</td><td class="n">${x.good}</td></tr>`)),
      flow: fin ? 'MES → ERP：工單完工回報' : `EAP → MES：${eq.id} 參數 ${v} ${eq.unit}，在管制範圍內`, wk: '第 12 週：MES、EAP、重入式流程', more: !fin };
  } },
  { t: '出貨前檢驗', who: '品保', sys: ['QM'], run(F) {
    const goods = [F.good, ...Array.from({ length: FLOTS - 1 }, () => 25 - (Math.random() < 0.5 ? 1 : 0) - (Math.random() < 0.15 ? 1 : 0))], tot = goods.reduce((a, b) => a + b, 0);
    F.total = tot; const y = tot / (FQ + FLOSS);
    return { plain: `品保把 ${FLOTS} 批的結果加總：投入 ${FQ + FLOSS} 片，最後良品 ${tot} 片。良率夠，而且數量足夠出 ${FQ} 片，才能放行出貨。`,
      body: kv([['投入', (FQ + FLOSS) + ' 片'], ['良品', `<b>${tot} 片</b>`], ['良率', `<b>${pct(y)}</b>（目標 90%）`], ['夠不夠出貨', tot >= FQ ? tag(`夠，多出 ${tot - FQ} 片留在庫存`, 'ok') : tag(`還差 ${FQ - tot} 片，要補投`, 'red')], ['出貨文件', '附上檢驗報告（COA）']]) + `<p class="muted">如果之前在 EAP 發現異常，批次會被 Hold 住，要等工程師判定才能放行。</p>`,
      flow: 'MES 的生產紀錄 → QM 計算良率', wk: '第 13 週：良率、品質管制' };
  } },
  { t: '完工入庫', who: '倉管', sys: ['MES', 'WMS', 'ERP'], run(F) {
    const empties = S.bins.filter(b => !b.lot), boxes = Math.ceil(F.total / 25), used = empties.slice(0, boxes);
    used.forEach((b, k) => Object.assign(b, { lot: k ? `${F.lot.slice(0, -2)}${String(k + 1).padStart(2, '0')}` : F.lot, item: FIT, qty: 25, sys: 25, inDate: S.today, flow: 1 }));
    const wo = S.workOrders.find(w => w.no === F.wo); if (wo) wo.status = '已完成';
    F.bins = used.map(b => b.code); log('MES', 'WMS', `工單 ${F.wo} 完工 ${F.total} 片，入庫 ${boxes} 盒`); log('WMS', 'ERP', `成品入庫 ${F.total} 片`);
    return { plain: '做好的晶圓一盒一盒送進晶圓庫。WMS 會告訴倉管放哪一格，ERP 的成品庫存同時增加。',
      body: kv([['入庫盒數', boxes + ' 盒'], ['放在', used.length ? used.map(b => b.code).join('、') + (used.length < boxes ? `，其餘 ${boxes - used.length} 盒放在出貨暫存區` : '') : '出貨暫存區'], ['工單狀態', tag('已完成', 'ok')]]) + '<p class="muted">到「WMS 晶圓庫」頁可以在地圖上看到剛放進去的格子（綠色、0 天）。</p>',
      flow: 'MES → WMS：入庫；WMS → ERP：成品庫存增加', wk: '第 11 週：儲位管理' };
  } },
  { t: '揀貨出貨', who: '倉管', sys: ['WMS', 'ERP'], run(F) {
    const n = FQ / 25, pick = (F.bins || []).slice(0, n);
    pick.forEach(c => { const b = S.bins.find(x => x.code === c); Object.assign(b, { lot: '', item: '', qty: 0, sys: 0, inDate: '', flow: 0 }); });
    const o = S.orders.find(x => x.no === F.so); if (o) o.status = '已出貨';
    const dn = 'DN-2703-' + F.so.slice(-3); F.dn = dn; F.docs.push(['出貨單', dn, 'wms']); log('WMS', 'ERP', `訂單 ${F.so} 出貨 ${FQ} 片（${dn}）`);
    return { plain: `ERP 通知倉庫出貨 ${FQ} 片。WMS 產生揀貨單告訴倉管去哪幾格拿，掃描條碼確認沒拿錯，裝箱出貨。`,
      body: kv([['出貨單', `<b>${dn}</b>`], ['數量', `${FQ} 片（${n} 盒）`], ['揀貨儲位', pick.join('、') + (pick.length < n ? `，加上出貨暫存區 ${n - pick.length} 盒` : '')], ['訂單狀態', `${tag('生產中')} → ${tag('已出貨', 'ok')}`]]),
      flow: 'ERP → WMS：出貨指示；WMS → ERP：出貨完成、庫存減少', wk: '第 7、11 週：出貨、揀貨' };
  } },
  { t: '開發票與收款', who: '會計', sys: ['ERP'], run(F) {
    const o = S.orders.find(x => x.no === F.so), tax = Math.round(F.amt * 0.05), inv = 'IV-2703-' + F.so.slice(-3);
    if (o) o.status = '已結案'; F.docs.push(['發票', inv, 'orders']); audit(`開立發票 ${inv}、收款，訂單 ${F.so} 結案（導覽）`);
    return { plain: `貨出去了，會計開發票給客戶。${cust(FCU).name} 的付款條件是${cust(FCU).terms}，錢進來之後，這張訂單才算真正結束。`,
      body: kv([['發票號碼', inv], ['未稅金額', num(F.amt) + ' 元'], ['營業稅 5%', num(tax) + ' 元'], ['應收總額', `<b>${num(F.amt + tax)} 元</b>`], ['訂單狀態', `${tag('已出貨')} → ${tag('已開票')} → ${tag('已結案', 'ok')}`]]),
      flow: '出貨資料 → ERP 財務：應收帳款', wk: '第 7 週：訂單到收款' };
  } }
];
const fHist = [];
const fDo = () => { const F = FS(), k = F.done + 1, s = FSTEPS[k]; if (!s) return; fHist.push(JSON.stringify(S));
  const r = s.run(F); F.snap[k] = r; if (!r.more) { F.done = k; } F.i = k; };
const fBack = () => { const F = FS(), lim = F.snap[F.done + 1] ? F.done + 1 : F.done;
  if (F.i >= lim && fHist.length) { S = JSON.parse(fHist.pop()); toast('已回到上一步，資料也一起倒回'); return; }
  F.i = Math.max(0, F.i - 1); };
const fNext = () => { const F = FS(), lim = F.snap[F.done + 1] ? F.done + 1 : F.done; if (F.i < lim) { F.i++; return; } fDo(); };
const fReset = () => {
  S.orders = S.orders.filter(o => !o.flow); S.workOrders = S.workOrders.filter(w => !w.flow); S.lots = S.lots.filter(l => !l.flow);
  S.bins.filter(b => b.flow).forEach(b => Object.assign(b, { lot: '', item: '', qty: 0, sys: 0, inDate: '', flow: 0 }));
  if (S.flow && S.track === S.flow.so) S.track = null;
  S.flow = fNew(); fHist.length = 0;
};
let fTimer = null;
const fStop = () => { clearInterval(fTimer); fTimer = null; };
PAGES.flow = { view() {
  const F = FS(), cur = F.snap[F.i], s = FSTEPS[F.i], over = F.done >= FSTEPS.length - 1;
  const list = FSTEPS.map((x, k) => `<li class="${k <= F.done ? 'done' : ''} ${k === F.i && F.snap[k] ? 'now' : ''}">${k <= F.done || (k === F.done + 1 && F.snap[k]) ? `<button data-act="fGo" data-k="${k}">` : '<span>'}<b>${k + 1}</b>${x.t}<small>${x.who}・${x.sys.join('、')}</small>${k <= F.done || F.snap[k] ? '</button>' : '</span>'}</li>`).join('');
  const lane = `<div class="lane">${SYS.map(x => `<div class="${cur && s.sys.includes(x) ? 'on' : ''}"><b>${x}</b><small>${SYSN[x]}</small></div>`).join('')}</div>`;
  const nextLabel = !cur ? '開始：客戶來詢價' : F.i < F.done ? '下一步' : cur.more ? '做下一站' : over ? '' : `下一步：${FSTEPS[F.done + 1].t}`;
  const main = !cur ? `<div class="card"><h2>跟著一張訂單，從客戶詢價走到收款</h2><p>晨星微電子要買 ${FQ} 片 28 奈米晶圓。按下面的按鈕，一步一步看這張訂單經過哪些人、哪些系統，每一步資料怎麼變。</p><p>總共 ${FSTEPS.length} 步：${FSTEPS.map(x => x.t).join(' → ')}。</p><p class="muted">每一步都會真的寫進示範資料。走完之後到其他頁面，都找得到這張訂單留下的紀錄。</p></div>`
    : `<div class="card"><div class="fhead"><span class="wk">第 ${F.i + 1} 步／共 ${FSTEPS.length} 步</span><h2>${s.t}</h2><span class="muted">負責：${s.who}</span></div>
      <div class="explain">${cur.plain}</div>${cur.body}
      <div class="handoff"><b>資料流向</b>${esc(cur.flow)}</div><p class="muted">對應課程：${esc(cur.wk)}</p></div>`;
  const docs = F.docs.length ? `<div class="card"><h2>這張訂單目前留下的單據</h2><div class="docs">${F.docs.map(([k, v, p]) => `<a href="#${p}"><small>${k}</small><b>${v}</b></a>`).join('<span>→</span>')}</div>${over ? '<p class="muted">每一張單據都帶著前一張的編號，所以從發票可以一路追回是哪張訂單、哪個工單、哪一批晶圓、用了哪一批光阻。這就是系統整合的價值。</p>' : ''}</div>` : '';
  return intro('一張訂單走到底', '第一次使用建議從這裡開始：跟著一張訂單，看它從客戶詢價到收款，經過哪些系統。', '新手導覽') +
  `<div class="flow"><ol class="fsteps">${list}</ol><div>${lane}${main}
  <div class="row fbtns">${cur ? '<button class="btn ghost" style="color:#063f3b" data-act="fBack">← 上一步</button>' : ''}${nextLabel ? `<button class="btn teal" data-act="fNext">${nextLabel} →</button>` : '<span class="tag ok">這張訂單已經走完全程</span>'}${!over ? `<button class="btn" data-act="fAuto">${fTimer ? '⏸ 暫停自動播放' : '▶ 自動播放'}</button>` : ''}${F.done >= 0 || F.snap.length ? '<button class="btn ghost" style="color:#063f3b" data-act="fReset">從頭再走一次</button>' : ''}</div>
  ${docs}</div></div>`;
} };
const FLOW_ACT = {
  fNext: () => { fNext(); },
  fGo: d => { FS().i = +d.k; },
  fBack: () => { fStop(); fBack(); },
  fReset: () => { fStop(); fReset(); },
  fAuto: () => { if (fTimer) { fStop(); return; } fTimer = setInterval(() => { const F = FS(); if (page !== 'flow' || F.done >= FSTEPS.length - 1) { fStop(); rerender(); return; } fNext(); save(); rerender(); }, Math.max(800, +$('#speed').value || 1800)); }
};

// ───── 追蹤訂單：每一頁都標出這張單現在在哪裡、下一步做什麼
const TST = ['接單', '開工單', 'MES 生產', 'WMS 入庫', '出貨', '開發票', '結案'];
const trackSet = () => {
  const o = S.track && S.orders.find(x => x.no === S.track); if (!o) return { lots: new Set(), bins: new Set() };
  const wo = S.workOrders.find(w => w.so === o.no), lots = wo ? S.lots.filter(l => l.wo === wo.no) : [];
  const ids = new Set(lots.map(l => l.id));
  return { o, so: o.no, wo: wo && wo.no, lotList: lots, lots: ids, bins: new Set(S.bins.filter(b => b.lot && ids.has(b.lot)).map(b => b.code)) };
};
const trk = c => c ? ' trk' : '';
const trackBar = () => {
  const T = TR, o = T.o; if (!o) return '';
  const si = FLOW.indexOf(o.status), lots = T.lotList, done = lots.length > 0 && lots.every(l => l.status === '完成');
  const shipped = si >= FLOW.indexOf('已出貨'), billed = si >= FLOW.indexOf('已開票'), closed = o.status === '已結案';
  const holds = lots.filter(l => l.status === 'Hold'), slow = lots.length ? Math.min(...lots.map(l => l.step)) : 0;
  const flags = [true, !!T.wo || shipped, done || shipped, done || shipped, shipped, billed, closed];
  const cur = o.cancel ? -1 : flags.indexOf(false);
  let next = '', go = '', who = '', btn = '';
  if (o.cancel) next = '這張訂單已取消。';
  else if (cur === -1) next = '全部完成！這張訂單從接單走到結案了。可以到「品質與良率」輸入批號，看它完整的生產履歷。';
  else if (cur === 1) { if (o.status === '草稿') { next = '訂單還是草稿，先到「訂單與交期」按「→ 已確認」。'; go = 'orders'; who = '業務'; } else { next = '到「MRP 物料需求」按「開立工單」，把訂單變成工廠要做的工單。'; go = 'mrp'; who = '生管'; } }
  else if (cur === 2 && !lots.length) { next = '工單已經開好，但晶圓還沒投進產線。按右邊「投片」把第一批送進 MES。'; who = '生管'; btn = `<button class="btn sm teal" data-act="tStart">投片</button>`; }
  else if (cur === 2 && holds.length) { next = `有 ${holds.length} 批被 Hold 住了（紅色）。到 MES 點那一批，由工程師判定後按「放行」。`; go = 'mes'; who = '工程師'; }
  else if (cur === 2) { next = `${lots.length} 批晶圓在 MES 生產中，最慢的一批在第 ${slow + 1} 站（共 ${S.route.length} 站）。按上方「⏭ 走一格」或啟動時鐘讓它前進，也可以到 MES 點黃框的批次手動進站、出站。`; go = 'mes'; who = '生管'; }
  else if (cur === 4) { next = '全部批次完工，已經放進晶圓庫（WMS 地圖上黃框的格子）。到「訂單與交期」按「→ 已出貨」。'; go = 'orders'; who = '倉管'; }
  else if (cur === 5) { next = '貨出去了，到「訂單與交期」按「→ 已開票」開立發票。'; go = 'orders'; who = '業務'; }
  else if (cur === 6) { next = '等客戶付款後，到「訂單與交期」按「→ 已結案」。'; go = 'orders'; who = '業務'; }
  const prog = l => l.status === '完成' ? '完成' : `第 ${l.step + 1} 站`;
  return `<section class="trkbar" aria-label="追蹤中的訂單"><div class="trkh"><span>📍 追蹤中</span><b>${o.no}</b><span>${esc(cust(o.customer).name)}・${esc(item(o.item).name)}・${num(o.qty)} 片・${tag(o.status)}</span><button class="btn sm ghost" data-act="tOff">不追蹤</button></div>
  <ol class="trkst">${TST.map((t, i) => `<li class="${flags[i] ? 'done' : i === cur ? 'now' : ''}">${flags[i] ? '✓ ' : ''}${t}${i === 2 && lots.length && !done ? `<small>${lots.map(prog).join('、')}</small>` : ''}</li>`).join('')}</ol>
  <div class="trkn"><span><b>下一步</b>${next}${who ? `<em>該由「${who}」操作${role !== who && role !== '主管' ? `，你現在是「${role}」` : ''}</em>` : ''}</span>${btn}${go && go !== page ? `<a class="btn sm teal" href="#${go}">前往 ${esc(PNAME[go] || go)} →</a>` : ''}${who && role !== who && role !== '主管' ? `<button class="btn sm" data-act="tRole" data-k="${who}">切換成${who}</button>` : ''}</div></section>`;
};
const PNAME = { orders: '訂單與交期', mrp: 'MRP', mes: 'MES', wms: 'WMS', qm: '品質與良率' };
const newLots = (wo, n) => { let max = Math.max(0, ...S.lots.map(l => +(l.id.match(/-(\d+)$/) || [0, 0])[1])); const out = [];
  for (let k = 0; k < n; k++) { const id = 'LX2703-' + String(++max).padStart(3, '0'); S.lots.push({ id, wo: wo.no, item: wo.item, qty: 25, step: 0, eq: S.route[0].eq[0], status: '等待', hold: '', hist: [] }); out.push(id); }
  wo.status = '生產中'; log('MES', 'ERP', `工單 ${wo.no} 投片 ${n} 批：${out.join('、')}`); return out; };
const TRACK_ACT = {
  track: d => { S.track = d.id; toast(`開始追蹤 ${d.id}，每一頁上方都會顯示它的位置`); },
  tOff: () => { S.track = null; },
  tRole: d => { role = d.k; $('#role').value = d.k; toast(`已切換為「${role}」`); },
  tStart: () => { const wo = S.workOrders.find(w => w.no === TR.wo); if (!wo) return; const ids = newLots(wo, 2); toast(`已投片 ${ids.join('、')}（示範只放 2 批代表）`); }
};

// ───── 示範說明：照著做就能 demo
const gNew = () => { const T = TR, sd = window.SEED;
  return {
    so: S.orders.filter(o => !o.flow).length > sd.orders.length,
    wo: S.workOrders.filter(w => !w.flow).length > sd.workOrders.length,
    hold: S.lots.some(l => l.status === 'Hold' && /^EAP/.test(l.hold)) || S.audit.some(a => /放行批次/.test(a.what)),
    wms: T.o && T.lotList.length > 0 && T.lotList.every(l => l.status === '完成'),
    ship: T.o && FLOW.indexOf(T.o.status) >= FLOW.indexOf('已出貨'),
    close: T.o && T.o.status === '已結案'
  }; };
const gStep = (n, title, go, todo, see, say, ok) => `<li class="gstep${ok ? ' ok' : ''}"><div class="gnum">${ok ? '✓' : n}</div><div><h3>${title}${go ? ` <a class="btn sm teal" href="#${go}">前往</a>` : ''}</h3>
  <p><b>操作</b>${todo}</p>${see ? `<p><b>你會看到</b>${see}</p>` : ''}${say ? `<p class="say"><b>可以這樣講</b>${say}</p>` : ''}</div></li>`;
PAGES.guide = { view() {
  const g = gNew();
  return intro('示範說明', '不知道從哪裡開始？照著下面的腳本操作，就能把整套系統完整展示一遍。', '先看這頁') +
  `<div class="gtoc">${[['a', 'A. 5 分鐘快速版'], ['b', 'B. 15 分鐘資料連動示範'], ['c', 'C. 角色權限'], ['d', 'D. 事件卡'], ['e', 'E. 和正式上課的差別']].map(([k, t]) => `<button data-act="gTo" data-k="g-${k}">${t}</button>`).join('')}</div>

  <div class="card" id="g-a"><h2>A. 5 分鐘快速版：給想修課的學生</h2><p class="muted">目的：讓對方一眼看懂「訂單怎麼在五套系統之間流動」。</p><ol class="glist">
  ${gStep(1, '一張訂單走到底', 'flow', '進入後按「▶ 自動播放」，右上角時鐘速度選「每 2.5 秒」。', '上方六個系統方塊輪流亮起，下面慢慢串出單據鏈。', '一張訂單從客戶詢價到收款，要經過業務、生管、倉管、工程師、會計五種人，和 ERP、APS、MES、EAP、WMS 五套系統。這門課就是讓你親手做出這一整套。')}
  ${gStep(2, '工廠平面圖', 'fab', '按右上角「▶ 啟動時鐘」，看晶圓盒在機台之間移動；點一個晶圓盒，看晶片現在的剖面。', '原料倉 → 無塵室各站 → 晶圓庫 → 出貨區，微影站會走兩次。', '這就是 MES 每天在管的事：幾百盒晶圓同時在廠裡跑，每一盒在哪、做到哪一站，系統都要知道。')}
  ${gStep(3, '系統架構導覽', 'arch', '點圖上的任一個方塊，就會跳到那個系統。', '', 'ERP 管「做什麼、做多少」，工廠系統管「怎麼做、做得好不好」。')}
  ${gStep(4, '營運儀表板', 'dash', '指著上面五個數字和警示清單講解。', '', '主管每天早上只看這一頁；這些數字都是從其他系統的資料即時算出來的。')}
  </ol></div>

  <div class="card" id="g-b"><h2>B. 15 分鐘資料連動示範：給老師或第一堂課</h2><p class="muted">目的：證明各系統用的是同一份資料，在一頁做的事，另一頁馬上看得到。做完的步驟會自動打勾。</p><ol class="glist">
  ${gStep(0, '準備', '', '按右上角「重設資料」，角色選「主管」，時鐘速度選「每 1 秒」。', '', '')}
  ${gStep(1, '接單：訂單與交期', 'orders', '在「交期試算」輸入 500 片、最快第 2 週，按「試算」，再按「依此建立訂單」。', '頁面上方出現黃色的追蹤條，之後每一頁都會提示這張訂單在哪裡、下一步做什麼。', '業務接單前要先試算產能，答應客戶的交期才做得到。建單之後產能表就被扣掉了。', g.so)}
  ${gStep(2, '開工單：MRP', 'mrp', '在「已確認、還沒開工單的訂單」找到黃框那一列，按「開立工單」。', '下方生產工單多了一筆，系統也自動投 2 批晶圓到 MES。', '訂單是客戶要什麼，工單是工廠要做什麼。MRP 同時算出材料夠不夠。', g.wo)}
  ${gStep(3, '排程：APS', 'aps', '找到有 📍 的那一條甘特條，再切換上方四種派工規則。', '黃框工單的位置會跟著規則改變，下方比較表顯示延誤張數。', '瓶頸機台前面排了很多工單，先做哪一張，結果差很多。')}
  ${gStep(4, '生產：MES', 'mes', '按右上角「⏭ 走一格」幾次。', '黃框的批次一站一站往右移，追蹤條的「MES 生產」也會顯示現在第幾站。', '每一站都要進站、出站，晶圓會兩次回到微影站，這就是重入式流程。')}
  ${gStep(5, '機台異常：EAP', 'eap', '先在 MES 看黃框批次目前在哪台機台（卡片上有寫，例如 OX-01），到 EAP 點那台機台，按「模擬參數慢慢偏移」。接著回 MES 點紅色批次，按「工程師判定：放行」。', '管制圖出現紅點，那台機台上的批次被自動 Hold（變紅色）。', '機台參數還沒超出規格，系統就從趨勢發現異常，先把貨擋下來，不用等做壞了才知道。', g.hold)}
  ${gStep(6, '入庫：WMS', 'wms', '按「▶ 啟動時鐘」，等追蹤條的「WMS 入庫」打勾後再暫停。', '晶圓庫地圖上多了黃框的格子，就是這張訂單的貨。', 'ERP 只知道有幾片，WMS 知道放在哪一格、放了幾天。', g.wms)}
  ${gStep(7, '出貨與收款：訂單與交期', 'orders', '在黃框那張訂單依序按「→ 已出貨」「→ 已開票」「→ 已結案」。', '追蹤條全部打勾，晶圓庫的那幾格也清空了。', '批次沒全部完工，系統不讓你按出貨，這就是系統幫忙把關。', g.close)}
  ${gStep(8, '追溯：品質與良率', 'qm', '在「批次追溯」輸入剛才的批號（追蹤條上看得到，例如 LX2703-018）。', '這批晶圓走過哪些機台、誰操作、有沒有不良，全部查得到。', '萬一客戶抱怨，可以一路追回是哪台機台、哪批材料出了問題。')}
  ${gStep(9, '回到儀表板', 'dash', '看 WIP、良率、警示有什麼變化。', '', '剛才每一個動作都會反映到主管看的數字上，這就是系統整合。')}
  </ol></div>

  <div class="g2"><div class="card" id="g-c"><h2>C. 角色權限（2 分鐘）</h2><ol class="glist">
  ${gStep(1, '業務不能動生產', 'mes', '右上角角色換成「業務」，到 MES 點任一批次，按「Hold 暫停」。', '跳出「沒有這個權限」。', '')}
  ${gStep(2, '倉管看不到金額', 'orders', '角色換成「倉管」，看訂單清單的金額欄。', '金額變成 🔒。', '')}
  ${gStep(3, '改付款帳戶要核准', 'master', '角色換回「主管」，到主資料的供應商頁，申請修改付款帳戶。', '要另一個動作核准才生效，而且留下稽核紀錄。', '這是防止有人偷改帳戶把貨款匯走的內部控制。')}
  </ol></div>
  <div class="card" id="g-d"><h2>D. 事件卡（每張 1 分鐘）</h2><ol class="glist">
  ${gStep(1, '瓶頸機台故障', 'events', '按「瓶頸微影機故障」的「觸發事件」。', '自動跳到 EAP，LT-01 變紅；到 APS 和 MES 看影響。', '')}
  ${gStep(2, '最大客戶急單', 'events', '按「最大客戶急單插隊」。', '跳到訂單頁，試算 3,000 片排不進第 2 週。', '要不要接？會擠掉誰？這是業務和生管要一起決定的事。')}
  ${gStep(3, '客訴召回', 'events', '按「客訴退貨與召回」。', '跳到品質頁，列出用了同一批光阻的所有批次。', '')}
  </ol></div></div>

  <div class="card" id="g-e"><h2>E. 這個 Demo 和正式上課的差別</h2>${table(['', '這個 Demo', '正式上課（接 Supabase）'], [
    '<tr><th>資料放哪裡</th><td>你這台電腦的瀏覽器裡</td><td>雲端資料庫</td></tr>',
    '<tr><th>各頁是否連動</th><td>是，所有頁面共用同一份資料</td><td>是</td></tr>',
    '<tr><th>多人共用</th><td>不行，每個人各看各的</td><td>可以，業務接單、生管馬上看到</td></tr>',
    '<tr><th>換電腦或瀏覽器</th><td>變成一份全新的資料</td><td>登入後看到同一份資料</td></tr>',
    '<tr><th>重設</th><td>按「重設資料」回到初始狀態</td><td>資料會保留，要另外備份</td></tr>',
    '<tr><th>登入與權限</th><td>右上角直接切換角色</td><td>每個人用自己的帳號登入</td></tr>'])}
  <p class="muted">小技巧：示範前先按「重設資料」，畫面最乾淨。講解時用「⏭ 走一格」最好控制節奏，想讓大家看產線動起來再按「▶ 啟動時鐘」。</p></div>`;
} };
const GUIDE_ACT = { gTo: d => { const el = document.getElementById(d.k); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };

// ───── 工廠平面圖：廠房、機台、晶圓盒流動、晶片剖面
const BAYS = [
  { st: '氧化', x: 230, y: 90, w: 110, h: 180 }, { st: '微影（黃光室）', x: 350, y: 90, w: 190, h: 180, y2: 1 },
  { st: '蝕刻', x: 550, y: 90, w: 170, h: 180 }, { st: '離子植入', x: 730, y: 90, w: 110, h: 180 },
  { st: '薄膜沉積', x: 230, y: 400, w: 190, h: 170 }, { st: 'CMP 研磨', x: 430, y: 400, w: 190, h: 170 }, { st: '量測', x: 630, y: 400, w: 210, h: 170 }];
const MPOS = { 'OX-01': [285, 160, 0], 'LT-01': [400, 160, 0], 'LT-02': [490, 160, 0], 'ET-01': [595, 160, 0], 'ET-02': [675, 160, 0], 'IM-01': [785, 160, 0], 'DP-01': [325, 490, 1], 'CM-01': [525, 490, 1], 'MT-01': [735, 490, 1] };
let fabSel = null, fabPath = true;
const mGlyph = (id, run) => {
  const t = id.slice(0, 2);
  if (t === 'OX') return `<g fill="#f2553d">${[-18, -6, 6, 18].map(x => `<rect x="${x - 4}" y="-22" width="8" height="34" rx="4" opacity="${run ? 1 : .45}" class="${run ? 'glow' : ''}"/>`).join('')}</g>`;
  if (t === 'LT') return `<circle r="13" cy="-6" fill="#063f3b"/><circle r="7" cy="-6" fill="#9ee6d8"/><path d="M-4 8h8l6 16h-20z" fill="#ffc83d" opacity="${run ? .9 : .25}" class="${run ? 'blink' : ''}"/>`;
  if (t === 'ET') return `<circle r="17" cy="-2" fill="#2b2f4a"/><circle r="11" cy="-2" fill="#a78bfa" opacity="${run ? .95 : .3}" class="${run ? 'glow' : ''}"/>`;
  if (t === 'IM') return `<rect x="-28" y="-6" width="40" height="10" rx="5" fill="#063f3b"/><circle cx="18" cy="-1" r="9" fill="#0e7a6f"/><path d="M-26 -1h40" stroke="#ff9f1c" stroke-width="3" stroke-dasharray="4 4" opacity="${run ? 1 : .25}" class="${run ? 'beam' : ''}"/>`;
  if (t === 'DP') return `<path d="M-20 8a20 20 0 0 1 40 0z" fill="#8aa1b1"/><path d="M-16 8a16 14 0 0 1 32 0" fill="none" stroke="#d6e4ea" stroke-width="3" opacity="${run ? 1 : .3}" class="${run ? 'glow' : ''}"/><rect x="-22" y="8" width="44" height="6" fill="#4b5d67"/>`;
  if (t === 'CM') return `<g class="${run ? 'spin' : ''}"><circle r="18" fill="#4b5d67"/><circle r="15" fill="#9db4c0"/><path d="M0 -15V15M-15 0H15" stroke="#4b5d67" stroke-width="2"/></g><circle cx="10" cy="-8" r="6" fill="#063f3b"/>`;
  return `<rect x="-6" y="-22" width="12" height="22" fill="#063f3b"/><circle cy="4" r="9" fill="none" stroke="#063f3b" stroke-width="4"/><rect x="-18" y="14" width="36" height="5" fill="#4b5d67"/>`;
};
const mState = e => e.state === '故障' ? ['down', '#e0442c', '故障'] : e.state === '保養' ? ['pm', '#ffc83d', '保養'] : S.lots.some(l => l.eq === e.id && l.status === '加工中') ? ['run', '#1d9a62', '加工中'] : ['idle', '#9aa5a3', '待機'];
const machineSvg = e => { const [x, y] = MPOS[e.id], [k, c, t] = mState(e);
  return `<g class="mach" data-act="fabSel" data-k="eq:${e.id}" transform="translate(${x} ${y})" role="button" aria-label="${e.id} ${e.name} ${t}"><rect x="-36" y="-34" width="72" height="62" rx="8" fill="#fff" stroke="${fabSel === 'eq:' + e.id ? '#063f3b' : '#b8c7c4'}" stroke-width="${fabSel === 'eq:' + e.id ? 3 : 1.5}"/>
  <g transform="translate(0 -2)">${mGlyph(e.id, k === 'run')}</g><circle id="ml-${e.id}" cx="28" cy="-26" r="5" fill="${c}"/><text y="44" text-anchor="middle" font-size="12" font-weight="700" fill="#14211f">${e.id}</text></g>`; };
const foupPos = (l, idx) => { const m = MPOS[l.eq]; if (!m) return null; const [x, y, b] = m;
  if (l.status === '加工中') return [x - 20 + (idx % 2) * 22, b ? y - 58 - Math.floor(idx / 2) * 16 : y + 50 + Math.floor(idx / 2) * 16];
  const k = idx % 4, row = Math.floor(idx / 4);
  return [x - 40 + k * 21, b ? 362 - row * 16 : 284 + row * 16]; };
const foupList = () => { const q = {}; return S.lots.filter(l => l.status !== '完成' && MPOS[l.eq]).map(l => { const key = l.eq + (l.status === '加工中' ? ':run' : ''); q[key] = (q[key] || 0) + 1; const i = q[key] - 1; const p = foupPos(l, i); return p && { l, p }; }).filter(Boolean); };
const foupSvg = ({ l, p }) => { const tk = TR.lots.has(l.id), c = l.status === 'Hold' ? '#e0442c' : tk ? '#ffc83d' : l.status === '加工中' ? '#1d9a62' : '#0e7a6f';
  return `<g id="f-${l.id}" class="foup" data-act="fabSel" data-k="lot:${l.id}" style="transform:translate(${p[0]}px,${p[1]}px)" role="button" aria-label="批次 ${l.id} ${l.status}"><rect width="18" height="14" rx="3" fill="${c}" stroke="${fabSel === 'lot:' + l.id ? '#063f3b' : '#fff'}" stroke-width="${fabSel === 'lot:' + l.id ? 2.5 : 1}"/><rect x="5" y="-3" width="8" height="3" rx="1" fill="${c}"/><text x="9" y="10.5" text-anchor="middle" font-size="8" font-weight="700" fill="${tk ? '#063f3b' : '#fff'}">${tk ? '📍' : l.id.slice(-2)}</text></g>`; };
const stockerSvg = () => S.bins.map((b, i) => { const x = 893 + (i % 6) * 27, y = 116 + Math.floor(i / 6) * 27, tk = TR.bins.has(b.code);
  return `<rect x="${x}" y="${y}" width="22" height="22" rx="3" fill="${!b.lot ? '#eef1f1' : tk ? '#ffc83d' : age(b) > 120 ? '#fcd3ca' : age(b) > 60 ? '#fff1c4' : '#cdeedd'}" stroke="${tk ? '#063f3b' : '#b8c7c4'}"><title>${b.code} ${b.lot || '空'}</title></rect>`; }).join('');
// 晶片剖面：0＝空白晶圓，k＝做完第 k 站
const XS = ['空白矽晶圓', '長一層氧化膜', '塗光阻、曝光顯影', '蝕刻出開口', '植入離子', '第二次微影', '沉積金屬薄膜', '研磨磨平', '量測確認'];
const xsec = (k, w = 120) => { const h = 64, sub = `<rect x="0" y="30" width="${w}" height="${h - 30}" fill="#8f9aa3"/>`, open = [[w * .22, w * .18], [w * .6, w * .18]];
  let g = sub;
  if (k >= 4) g += open.map(([x, ww]) => `<rect x="${x}" y="30" width="${ww}" height="12" fill="#ff9f1c"/>`).join('');
  if (k >= 1) g += k >= 3 ? `<path d="M0 22H${open[0][0]}V30H0Z M${open[0][0] + open[0][1]} 22H${open[1][0]}V30H${open[0][0] + open[0][1]}Z M${open[1][0] + open[1][1]} 22H${w}V30H${open[1][0] + open[1][1]}Z" fill="#7cc6f2"/>` : `<rect x="0" y="22" width="${w}" height="8" fill="#7cc6f2"/>`;
  if (k === 2 || k === 5) g += `<path d="M0 12H${open[0][0]}V22H0Z M${open[0][0] + open[0][1]} 12H${open[1][0]}V22H${open[0][0] + open[0][1]}Z M${open[1][0] + open[1][1]} 12H${w}V22H${open[1][0] + open[1][1]}Z" fill="#a78bfa"/>`;
  if (k === 6) g += `<path d="M0 14H${w}V22H${open[1][0] + open[1][1]}V30H${open[1][0]}V22H${open[0][0] + open[0][1]}V30H${open[0][0]}V22H0Z" fill="#c9ced3" stroke="#7b8790" stroke-width=".8"/>`;
  if (k >= 7) g += open.map(([x, ww]) => `<rect x="${x}" y="22" width="${ww}" height="8" fill="#c9ced3" stroke="#7b8790" stroke-width=".8"/>`).join('');
  if (k >= 8) g += `<path d="M${w - 20} 6l5 5 9-9" stroke="#1d9a62" stroke-width="3" fill="none"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" class="xs" role="img" aria-label="${XS[k]}">${g}</svg>`; };
const fabPanel = () => {
  const [t, id] = (fabSel || '').split(':');
  if (t === 'eq') { const e = S.equipment.find(x => x.id === id), [, c, st] = mState(e), cur = S.lots.find(l => l.eq === id && l.status === '加工中'), q = S.lots.filter(l => l.eq === id && (l.status === '等待' || l.status === 'Hold')), v = e.series[e.series.length - 1];
    return `<h2>${e.id} ${e.name}　<span class="tag" style="background:${c};color:#fff">${st}</span></h2>${kv([['負責站別', S.route.filter(r => r.eq.includes(id)).map(r => r.st).join('、')], ['EAP 即時參數', `${e.param} <b>${v}</b> ${e.unit}（中心值 ${e.mean}）`], ['OEE', pct(oee(e))], ['正在加工', cur ? cur.id : '—'], ['排隊等待', q.length ? q.map(l => l.id + (l.status === 'Hold' ? '（Hold）' : '')).join('、') : '—']])}<div class="row"><button class="btn sm teal" data-act="fabEap" data-id="${id}">到 EAP 看管制圖</button><button class="btn sm" data-act="breakEq" data-id="${id}">${e.state === '故障' ? '修復機台' : '模擬故障'}</button></div>`; }
  if (t === 'lot') { const l = S.lots.find(x => x.id === id); if (!l) return '<p class="muted">這個批次已經完工入庫。</p>';
    const wo = S.workOrders.find(w => w.no === l.wo);
    return `<h2>批次 ${l.id}${TR.lots.has(l.id) ? '　📍 追蹤中' : ''}</h2>${kv([['工單／訂單', `${l.wo}${wo ? '／' + wo.so : ''}`], ['產品', esc(item(l.item).name)], ['目前', `第 ${Math.min(l.step + 1, S.route.length)} 站 ${STEPCOL(l.step)}・${l.eq || '—'}・${l.status}`], ['良品', l.qty + ' 片']])}
    <div class="steps">${S.route.map((r, i) => `<span class="${i < l.step ? 'done' : i === l.step ? 'now' : ''}" title="${r.st}"></span>`).join('')}</div>
    <p class="muted" style="margin:6px 0 2px">這批晶片現在的剖面：${XS[Math.min(l.step, 8)]}</p>${xsec(Math.min(l.step, 8), 240)}<div class="row" style="margin-top:8px"><button class="btn sm teal" data-act="fabMes" data-id="${l.id}">到 MES 看履歷</button></div>`; }
  return '<h2>點一下看看</h2><p>點圖上的<b>機台</b>可以看即時參數和排隊狀況；點<b>晶圓盒</b>（小方塊）可以看它走到第幾站、晶片現在長什麼樣子。</p><p class="muted">一個晶圓盒（FOUP）裝 25 片晶圓，就是 MES 裡的一個批次。</p>';
};
PAGES.fab = { view() {
  const raw = onHand('RM-WF-0001'), pr = onHand('RM-PR-0001'), shipped = S.orders.filter(o => ['已出貨', '已開票', '已結案'].includes(o.status)).length, wip = S.lots.filter(l => l.status !== '完成').length;
  const path = fabPath ? `<g class="fpath" fill="none" stroke-width="3" marker-end="url(#ar)">
    <path d="M170 180H228" stroke="#0e7a6f"/><path d="M340 205H352" stroke="#0e7a6f"/><path d="M540 205H552" stroke="#0e7a6f"/><path d="M720 205H732" stroke="#0e7a6f"/>
    <path d="M790 92C790 52 450 52 450 88" stroke="#ffb400" stroke-dasharray="7 5"/><path d="M445 272C445 330 330 330 330 398" stroke="#0e7a6f"/>
    <path d="M420 470H432" stroke="#0e7a6f"/><path d="M620 470H632" stroke="#0e7a6f"/><path d="M840 470C870 470 860 330 878 330" stroke="#0e7a6f"/><path d="M970 392V408" stroke="#0e7a6f"/></g>
    <g font-size="11" font-weight="700">${[[198, 172, 1], [346, 196, 2], [546, 196, 3], [726, 196, 4], [620, 50, 5], [388, 330, 6], [426, 462, 7], [626, 462, 8]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="9" fill="${n === 5 ? '#ffb400' : '#063f3b'}"/><text x="${x}" y="${y + 4}" text-anchor="middle" fill="#fff">${n}</text>`).join('')}<text x="640" y="38" fill="#a86f00">重入：第 5 站回到微影</text></g>` : '';
  const svg = `<svg viewBox="0 0 1100 620" class="fabmap" role="img" aria-label="嶺芯半導體廠房平面圖">
  <defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#063f3b"/></marker>
  <pattern id="tile" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#eef8fb"/><path d="M20 0H0V20" fill="none" stroke="#d8eef4"/></pattern></defs>
  <g font-family="Noto Sans TC,sans-serif">
  <rect x="20" y="20" width="1060" height="580" rx="14" fill="#f7faf9" stroke="#063f3b" stroke-width="3"/>
  <rect x="40" y="70" width="130" height="220" rx="8" fill="#fff" stroke="#b8c7c4"/><text x="105" y="94" text-anchor="middle" font-weight="700">原料倉</text>
  ${[0, 1, 2, 3].map(r => `<rect x="54" y="${120 + r * 30}" width="102" height="6" fill="#c7d2d0"/>${[0, 1, 2, 3].map(c => `<rect x="${58 + c * 25}" y="${104 + r * 30}" width="18" height="16" rx="2" fill="${(r * 4 + c) % 3 ? '#9db4c0' : '#a78bfa'}"/>`).join('')}`).join('')}
  <text x="105" y="238" text-anchor="middle" font-size="12">矽晶圓 <tspan font-weight="700">${num(raw)}</tspan> 片</text><text x="105" y="256" text-anchor="middle" font-size="12">KrF 光阻 <tspan font-weight="700">${num(pr)}</tspan> 瓶</text><text x="105" y="276" text-anchor="middle" font-size="11" fill="#5b6a67">WMS・ERP 管庫存</text>
  <rect x="40" y="310" width="130" height="110" rx="8" fill="#fff" stroke="#b8c7c4"/><text x="105" y="334" text-anchor="middle" font-weight="700">收料區</text>
  <g transform="translate(62 350)"><rect width="56" height="34" rx="3" fill="#0e7a6f"/><rect x="56" y="12" width="28" height="22" rx="3" fill="#063f3b"/><circle cx="14" cy="38" r="6" fill="#333"/><circle cx="70" cy="38" r="6" fill="#333"/></g><text x="105" y="410" text-anchor="middle" font-size="11" fill="#5b6a67">供應商送料、三方比對</text>
  <rect x="40" y="440" width="130" height="140" rx="8" fill="#fff" stroke="#b8c7c4"/><text x="105" y="464" text-anchor="middle" font-weight="700">辦公室</text>
  ${[0, 1, 2].map(i => `<g transform="translate(${56 + i * 34} 478)"><rect width="26" height="18" rx="2" fill="#063f3b"/><rect x="2" y="2" width="22" height="13" fill="#57c9b4"/><rect x="9" y="18" width="8" height="5" fill="#063f3b"/></g>`).join('')}
  <text x="105" y="528" text-anchor="middle" font-size="12">業務・生管・會計</text><text x="105" y="548" text-anchor="middle" font-size="12" font-weight="700" fill="#0e7a6f">ERP・APS</text><text x="105" y="566" text-anchor="middle" font-size="11" fill="#5b6a67">接單、排程、開票</text>
  <rect x="200" y="62" width="660" height="520" rx="10" fill="url(#tile)" stroke="#57c9b4" stroke-width="2" stroke-dasharray="8 5"/><text x="212" y="80" font-size="12" fill="#0e7a6f" font-weight="700">無塵室（MES 管生產、EAP 管機台）</text>
  ${BAYS.map(b => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="${b.y2 ? '#fff6cc' : '#ffffffcc'}" stroke="${b.y2 ? '#ffc83d' : '#cfe0dd'}" stroke-width="1.5"/><text x="${b.x + b.w / 2}" y="${b.y < 300 ? b.y + 20 : b.y + b.h - 10}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#063f3b">${b.st}</text>`).join('')}
  <rect x="224" y="300" width="622" height="56" rx="28" fill="none" stroke="#9db4c0" stroke-width="4"/><rect x="224" y="300" width="622" height="56" rx="28" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="10 12" class="amhs"/>
  <text x="535" y="332" text-anchor="middle" font-size="11" fill="#5b6a67">天車軌道（自動搬運晶圓盒）</text>
  <rect x="878" y="70" width="182" height="320" rx="8" fill="#fff" stroke="#b8c7c4"/><text x="969" y="96" text-anchor="middle" font-weight="700">晶圓庫（WMS）</text><g id="stocker">${stockerSvg()}</g>
  <text x="969" y="364" text-anchor="middle" font-size="12">${S.bins.filter(b => b.lot).length} / ${S.bins.length} 格有貨</text><text x="969" y="381" text-anchor="middle" font-size="11" fill="#5b6a67">綠＜60天・黃＜120天・紅＞120天</text>
  <rect x="878" y="410" width="182" height="170" rx="8" fill="#fff" stroke="#b8c7c4"/><text x="969" y="434" text-anchor="middle" font-weight="700">出貨區</text>
  <g transform="translate(920 456)"><rect width="56" height="34" rx="3" fill="#ffc83d"/><rect x="56" y="12" width="28" height="22" rx="3" fill="#063f3b"/><circle cx="14" cy="38" r="6" fill="#333"/><circle cx="70" cy="38" r="6" fill="#333"/></g>
  <text x="969" y="530" text-anchor="middle" font-size="12">已出貨訂單 <tspan font-weight="700">${shipped}</tspan> 張</text><text x="969" y="550" text-anchor="middle" font-size="11" fill="#5b6a67">揀貨、裝箱、開票</text>
  ${path}
  ${S.equipment.map(machineSvg).join('')}
  <g id="foups">${foupList().map(foupSvg).join('')}</g></g></svg>`;
  return intro('工廠平面圖', '把整座晶圓廠畫出來：晶圓從原料倉進無塵室，一站一站加工，最後進晶圓庫、出貨。按 ▶ 啟動時鐘，晶圓盒就會在機台之間移動。', '第 4、11、12 週') +
  `<div class="row fabbar"><label class="chk"><input type="checkbox" id="fabPath" ${fabPath ? 'checked' : ''}> 顯示晶圓流向</label><span class="legend"><span><i style="background:#0e7a6f"></i>排隊中</span><span><i style="background:#1d9a62"></i>加工中</span><span><i style="background:#e0442c"></i>Hold</span><span><i style="background:#ffc83d"></i>追蹤中</span><span><i style="background:#9aa5a3;border-radius:50%"></i>機台待機</span></span><span class="muted">產線上 <b id="fabWip">${wip}</b> 盒</span></div>
  <div class="card fabwrap">${svg}</div>
  <div class="g2"><div class="card" id="fabPanel">${fabPanel()}</div>
  <div class="card"><h2>晶片在每一站的變化</h2><p class="muted">從剖面看，一片晶圓經過 8 站之後長出電路的過程（示意圖）。</p><div class="xsgrid">${XS.map((t, k) => `<figure>${xsec(k)}<figcaption><b>${k ? k + '. ' + S.route[k - 1].st : '投片前'}</b>${t}</figcaption></figure>`).join('')}</div>
  <div class="legend"><span><i style="background:#8f9aa3"></i>矽</span><span><i style="background:#7cc6f2"></i>氧化層</span><span><i style="background:#a78bfa"></i>光阻</span><span><i style="background:#ff9f1c"></i>植入區</span><span><i style="background:#c9ced3"></i>金屬</span></div></div></div>`;
}, after() {
  $('#fabPath').addEventListener('change', e => { fabPath = e.target.checked; rerender(); });
}, update() {
  const box = $('#foups'); if (!box) return;
  const list = foupList(), keep = new Set();
  list.forEach(f => { keep.add('f-' + f.l.id); const el = document.getElementById('f-' + f.l.id);
    if (el) { el.style.transform = `translate(${f.p[0]}px,${f.p[1]}px)`; el.querySelectorAll('rect').forEach(r => r.setAttribute('fill', f.l.status === 'Hold' ? '#e0442c' : TR.lots.has(f.l.id) ? '#ffc83d' : f.l.status === '加工中' ? '#1d9a62' : '#0e7a6f')); }
    else box.insertAdjacentHTML('beforeend', foupSvg(f).replace('<g ', '<g ')); });
  [...box.children].forEach(el => { if (!keep.has(el.id)) el.remove(); });
  S.equipment.forEach(e => { const m = document.getElementById('ml-' + e.id); if (m) m.setAttribute('fill', mState(e)[1]); });
  const st = $('#stocker'); if (st) st.innerHTML = stockerSvg();
  const w = $('#fabWip'); if (w) w.textContent = S.lots.filter(l => l.status !== '完成').length;
  const p = $('#fabPanel'); if (p) p.innerHTML = fabPanel();
} };
const FAB_ACT = {
  fabSel: d => { fabSel = fabSel === d.k ? null : d.k; },
  fabEap: d => { selEq = d.id; location.hash = 'eap'; },
  fabMes: d => { selLot = d.id; location.hash = 'mes'; }
};

// ───── 品質與良率（第 13 週）
let trace = '';
PAGES.qm = { view() {
  const st = S.route.map((r, i) => { let g = 0, t = 0; S.lots.forEach(l => l.hist.filter(h => h.step === i).forEach(h => { g += h.good; t += h.good + h.bad; })); return { k: r.st, v: t ? g / t : 1, t }; });
  const total = st.reduce((a, s) => a * s.v, 1);
  const byEq = {}; S.lots.forEach(l => l.hist.forEach(h => { const e = byEq[h.eq] = byEq[h.eq] || { g: 0, t: 0 }; e.g += h.good; e.t += h.good + h.bad; }));
  const eqRows = Object.entries(byEq).filter(([, e]) => e.t).map(([k, e]) => ({ k, v: e.g / e.t })).sort((a, b) => a.v - b.v);
  const worst = eqRows[0];
  const def = {}; S.lots.forEach(l => l.hist.forEach(h => { if (h.bad) def[h.defect] = (def[h.defect] || 0) + h.bad; }));
  const dRows = Object.entries(def).sort((a, b) => b[1] - a[1]), dTot = dRows.reduce((a, d) => a + d[1], 0) || 1;
  let cum = 0;
  const q = trace.trim().toUpperCase();
  const lot = S.lots.find(l => l.id === q), byMat = q ? S.lots.filter(l => l.hist.some(h => h.mat === q)) : [];
  return intro('品質與良率', '用 MES 和 EAP 收集到的資料，算出良率、找出問題機台、一鍵追溯批次。', '第 13 週') +
  `<div class="kpis"><div class="kpi"><span>總良率（各站相乘）</span><b>${pct(total)}</b><i class="${total >= 0.9 ? 'up' : 'down'}">目標 90%</i></div><div class="kpi"><span>最低良率機台</span><b>${worst ? worst.k : '—'}</b><i class="down">${worst ? pct(worst.v) : ''}</i></div><div class="kpi"><span>不良總數</span><b>${num(dTot)} 片</b></div></div>
  <div class="g2"><div class="card"><h2>各站良率</h2>${bars(st.map(s => ({ k: s.k, v: s.v * 100, c: s.v < 0.97 ? '#e0442c' : '#0e7a6f' })), { max: 100, fmt: v => v.toFixed(1) + '%' })}</div>
  <div class="card"><h2>依機台分組比較</h2>${bars(eqRows.map(r => ({ k: r.k, v: r.v * 100, c: r === worst ? '#e0442c' : '#0e7a6f' })), { max: 100, fmt: v => v.toFixed(1) + '%' })}<p class="muted">分層比較：同一站兩台機台差很多，問題多半出在那台機台。這份模擬資料埋了一個問題，你找到了嗎？</p></div></div>
  <div class="g2"><div class="card"><h2>不良類型柏拉圖</h2>${table(['不良類型', '#數量', '#累積比例'], dRows.map(([k, v]) => { cum += v; return `<tr><td>${esc(k)}</td><td class="n">${v}</td><td class="n">${pct(cum / dTot, 0)}</td></tr>`; }))}<p class="muted">先處理前面一兩項，通常就能解決大部分的不良。</p></div>
  <div class="card"><h2>批次追溯</h2><div class="row"><label>輸入批號或材料批號<input id="tq" value="${esc(trace)}" placeholder="例如 ${S.lots[0].id} 或 PR-B2702-01"></label><button class="btn teal" data-act="trace">查詢</button></div>
  ${lot ? table(['站別', '機台', '人員', '#不良', '材料批號'], lot.hist.map(h => `<tr><td>${h.st}</td><td>${h.eq}</td><td>${esc(h.op)}</td><td class="n">${h.bad}</td><td>${h.mat}</td></tr>`)) : byMat.length ? `<p>用了材料批號 <b>${esc(q)}</b> 的批次共 ${byMat.length} 批：</p>${table(['批號', '工單', '目前狀態'], byMat.map(l => `<tr><td>${l.id}</td><td>${l.wo}</td><td>${l.status}</td></tr>`))}` : q ? '<p class="muted">查無資料。</p>' : '<p class="muted">往回查：這批走過哪些機台、用了哪批材料。往前查：同一批材料還用在哪些批次（客訴召回時最重要）。</p>'}</div></div>`;
} };

// ───── 系統串接紀錄（第 14 週）
PAGES.integ = { view() {
  return intro('系統串接紀錄', '五套系統之間每一筆資料交換都記錄在這裡。重複的訊息會被略過（冪等性），格式錯誤的放進待處理。', '第 14 週') +
  `<div class="row"><button class="btn teal" data-act="sendOrder">模擬平台送一張新訂單</button><button class="btn" data-act="resend">把上一張再送一次（網路重送）</button><button class="btn ghost" style="color:#063f3b" data-act="badFmt">送一張日期格式錯誤的訂單</button></div>
  <div class="card">${table(['訊息編號', '時間', '從', '到', '內容', '處理結果'], S.msgs.slice(0, 40).map(m => `<tr class="${/^待處理/.test(m.status) ? 'warn' : ''}"><td>${m.id}</td><td>${esc(m.t)}</td><td>${esc(m.from)}</td><td>${esc(m.to)}</td><td>${esc(m.what)}</td><td>${/重複/.test(m.status) ? tag(m.status, 'gold') : /^待處理/.test(m.status) ? tag(m.status, 'red') + ` <button class="btn sm" data-act="fixMsg" data-id="${m.id}">人工修正</button>` : tag(m.status, 'ok')}</td></tr>`))}</div>`;
} };

// ───── 事件卡（全學期）
const EVENTS = [
  ['機台', '瓶頸微影機故障', '微影機 LT-01 突然故障，預計修 10 小時。所有晶圓都要經過微影兩次，影響會擴散到整條產線。', 'evBreak'],
  ['訂單', '最大客戶急單插隊', '晨星微電子要求 3,000 片在第 2 週交貨。產能夠嗎？會擠掉誰？', 'evRush'],
  ['供應鏈', '光阻供應商延遲交貨', '瑞光化學通知 KrF 光阻要晚 10 天才能到。現有庫存撐得住嗎？', 'evLate'],
  ['品質', '薄膜沉積參數慢慢偏移', 'DP-01 的膜厚一點一點往上爬，還沒超規格。系統會在什麼時候發現？', 'evDrift'],
  ['資安', '勒索病毒攻擊', '週六凌晨 ERP 主機檔案被加密。備份是什麼時候的？週一能出貨嗎？', 'evRansom'],
  ['法律', '客訴退貨與召回', '客戶退回一批晶片，懷疑材料問題。同一批光阻還用在哪些批次？', 'evRecall']
];
PAGES.events = { view() {
  return intro('事件卡模擬', '真實工廠每天都有意外。按下事件卡，系統會模擬事件發生，帶你去看影響、做決策。', '全學期') +
  `<div class="events">${EVENTS.map(([c, t, d, a]) => `<div class="ev"><span>${c}</span><h3>${t}</h3><p>${d}</p><button class="btn" data-act="${a}">觸發事件</button></div>`).join('')}</div>
  <div class="card" style="margin-top:14px"><h2>事件紀錄</h2><ul class="log">${S.events.map(e => `<li>${esc(e)}</li>`).join('') || '<li class="muted">尚未觸發事件。</li>'}</ul></div>`;
} };
const evLog = t => S.events.unshift(`${now()}　${t}`);

// ───── 所有按鈕動作
const ACT = {
  mTab: d => { mTab = d.k; },
  chgAcct: d => { if (deny('master')) return; const s = supp(d.id); s.pending = '****-' + String(1000 + Math.floor(Math.random() * 9000)); audit(`申請修改 ${s.id} 付款帳戶為 ${s.pending}`); toast('已送出，需另一位主管核准才會生效'); },
  approveAcct: d => { if (deny('master')) return; const s = supp(d.id); audit(`核准 ${s.id} 付款帳戶 ${s.account} → ${s.pending}`); s.account = s.pending; delete s.pending; toast('已核准並留下稽核紀錄'); },
  nextSt: d => { const o = S.orders.find(x => x.no === d.id), i = FLOW.indexOf(o.status), nx = FLOW[i + 1];
    if (o.status === '草稿' ? deny('order') : nx === '生產中' ? !can('mes') && !can('order') && deny('mes') : deny('order')) return;
    if (nx === '生產中' && !S.workOrders.some(w => w.so === o.no)) { toast('要先到 MRP 開立工單，才能進入生產中'); return; }
    const wo = S.workOrders.find(w => w.so === o.no), wl = wo ? S.lots.filter(l => l.wo === wo.no) : [];
    if (nx === '已出貨' && wl.some(l => l.status !== '完成')) { toast(`還有 ${wl.filter(l => l.status !== '完成').length} 批在生產，全部完工入庫後才能出貨`); return; }
    if (nx === '已出貨') { const ids = new Set(wl.map(l => l.id)); S.bins.filter(b => ids.has(b.lot)).forEach(b => Object.assign(b, { lot: '', item: '', qty: 0, sys: 0, inDate: '' })); if (wo) wo.status = '已完成'; }
    o.status = nx; audit(`訂單 ${o.no} 狀態改為 ${nx}`); if (nx === '已出貨') log('WMS', 'ERP', `訂單 ${o.no} 出貨 ${o.qty} 片`); toast(`${o.no} → ${nx}`); },
  cancelSo: d => { if (deny('order')) return; const o = S.orders.find(x => x.no === d.id); o.status = '已結案'; o.cancel = true; audit(`取消訂單 ${o.no}`); toast(`${o.no} 已取消`); },
  mkSo: () => { if (deny('order')) return; const no = 'SO-2703-' + String(S.orders.length + 1).padStart(3, '0'), it = item(ctp.it), last = ctp.alloc[ctp.alloc.length - 1];
    S.orders.push({ no, customer: ctp.cu, item: ctp.it, qty: ctp.qty, price: it.price, due: S.today.slice(0, 8) + String(Math.min(28, 7 + last.i * 7)).padStart(2, '0'), status: '已確認', created: S.today });
    ctp.alloc.forEach(a => { S.capacity[a.i].used += a.q; }); log('ERP', 'ERP', `建立訂單 ${no}，占用產能 ${ctp.qty} 片`); S.track = no; toast(`已建立 ${no}，產能已扣除。上方會一路提示它的進度`); ctp = null; },
  mkPo: d => { if (deny('buy')) return; const it = item(d.id), q = +d.q || Math.ceil(it.daily * it.lead / 10) * 10; const no = 'PO-2703-' + String(S.pos.length + 1).padStart(3, '0');
    S.pos.push({ no, supplier: it.supplier, item: it.no, qty: q, price: it.cost, recv: 0, inv: 0, invPrice: 0, status: '已下單' }); log('ERP', supp(it.supplier).name, `採購單 ${no}：${it.name} ${q} ${it.unit}`); toast(`已建立 ${no}`); },
  recv: d => { if (!can('buy') && deny('buy-recv')) return; const p = S.pos.find(x => x.no === d.id), q = p.qty - p.recv, it = item(p.item);
    p.recv = p.qty; p.inv = p.qty; p.invPrice = p.price; p.status = '待付款';
    const batch = it.no.slice(3, 5) + '-B2703-' + String(Math.floor(Math.random() * 90) + 10); S.stock.push({ item: it.no, batch, qty: q, exp: '2027-09-30' });
    S.txns.push({ t: S.today, item: it.no, batch, qty: q, type: '收料', by: role }); toast(`收料 ${q} ${it.unit}，新增異動紀錄`); },
  pay: d => { if (deny('pay')) return; const p = S.pos.find(x => x.no === d.id); if (match3(p) !== '一致') { toast('三方比對不一致，系統擋下付款。請先和供應商確認數量。'); return; } p.status = '已付款'; audit(`付款 ${p.no}`); toast(`${p.no} 已付款`); },
  mkWo: d => { if (!can('order') && deny('mes')) return; const o = S.orders.find(x => x.no === d.id); const no = 'WO-2703-' + String(S.workOrders.length + 1).padStart(3, '0');
    S.workOrders.push({ no, so: o.no, item: o.item, qty: o.qty, due: o.due, status: '已開立', hours: 4 + (o.qty / 250 | 0), dueH: 12 + Math.floor(Math.random() * 30) }); log('ERP', 'APS', `工單 ${no} 開立，等待排程`); const ids = newLots(S.workOrders[S.workOrders.length - 1], 2); if (o.status === '已確認') o.status = '生產中'; toast(`已開立 ${no}，並投片 ${ids.join('、')} 到 MES（示範只放 2 批代表）`); },
  rule: d => { rule = d.k; },
  lot: d => { selLot = selLot === d.id ? null : d.id; },
  tin: d => { if (deny('mes')) return; const l = S.lots.find(x => x.id === d.id), e = S.equipment.find(x => S.route[l.step].eq.includes(x.id) && x.state !== '故障');
    if (!e) { toast('這一站的機台都停機中，無法進站'); return; } l.eq = e.id; l.status = '加工中'; toast(`${l.id} 進站 ${e.id}，MES 已確認途程與配方`); },
  tout: d => { if (deny('mes')) return; const l = S.lots.find(x => x.id === d.id), bad = Math.random() < 0.3 ? 1 : 0; trackOut(l, bad, bad ? '微粒' : ''); toast(`${l.id} 出站${bad ? '（1 片不良）' : ''}，前往 ${STEPCOL(l.step)}`); },
  hold: d => { if (deny('hold')) return; const l = S.lots.find(x => x.id === d.id); l.status = 'Hold'; l.hold = `${role} 手動暫停`; log('MES', 'MES', `批次 ${l.id} Hold`); },
  release: d => { if (deny('hold')) return; const l = S.lots.find(x => x.id === d.id); l.status = '等待'; audit(`放行批次 ${l.id}（原因：${l.hold}）`); l.hold = ''; toast(`${l.id} 已放行`); },
  eq: d => { selEq = d.id; },
  drift: d => { const e = S.equipment.find(x => x.id === d.id); for (let k = 0; k < 7; k++) e.series.push(+(e.mean + e.sd * (0.6 + k * 0.45) + (Math.random() - 0.5) * e.sd * 0.3).toFixed(2)); e.series = e.series.slice(-30); eapCheck(e); },
  breakEq: d => { const e = S.equipment.find(x => x.id === d.id); e.state = e.state === '故障' ? '生產中' : '故障'; e.avail = e.state === '故障' ? Math.max(0.5, e.avail - 0.2) : e.avail;
    S.lots.filter(l => l.eq === e.id && l.status === '加工中').forEach(l => { l.status = '等待'; }); log('EAP', 'MES', `${e.id} 狀態：${e.state}`); },
  bin: d => { selBin = d.id; },
  doPick: () => { if (deny('wms')) return; pickSel.forEach(c => { const b = S.bins.find(x => x.code === c); log('WMS', 'ERP', `出庫 ${b.lot}（${b.code}）${b.qty} 片`); Object.assign(b, { lot: '', item: '', qty: 0, sys: 0, inDate: '' }); }); toast(`已出庫 ${pickSel.length} 盒`); pickSel = []; },
  adjust: d => { if (deny('wms')) return; const b = S.bins.find(x => x.code === d.id); S.txns.push({ t: S.today, item: b.item, batch: b.lot, qty: b.qty - b.sys, type: '盤點調整', by: role }); audit(`盤點調整 ${b.code}：${b.sys} → ${b.qty}`); b.sys = b.qty; toast('已新增盤點調整紀錄'); },
  trace: () => { trace = $('#tq').value; },
  sendOrder: () => { const n = S.orders.length + 1, id = 'MSG-' + String(S.msgs.length + 1).padStart(4, '0'), it = S.items[n % 3], cu = S.customers[n % 4];
    const no = 'SO-2703-' + String(n).padStart(3, '0'); S.orders.push({ no, customer: cu.id, item: it.no, qty: 500, price: it.price, due: '2027-04-20', status: '已確認', created: S.today });
    S.msgs.unshift({ id, t: now(), from: '模擬平台', to: 'ERP', what: `新訂單 ${no}（${cu.name} ${it.name} 500 片）`, status: '已轉入', raw: no }); toast(`${no} 已自動轉入 ERP`); },
  resend: () => { const m = S.msgs.find(x => x.raw); if (!m) { toast('請先送一張訂單'); return; } S.msgs.unshift({ ...m, t: now(), what: m.what + '（網路重送）', status: '重複，已略過', raw: '' }); toast('同一個訊息編號已處理過，系統略過，不會重複建單'); },
  badFmt: () => { log('模擬平台', 'ERP', '新訂單，日期格式 20/04/2027', '待處理：日期格式錯誤'); toast('格式不符，放進待處理，不會直接寫入'); },
  fixMsg: d => { const m = S.msgs.find(x => x.id === d.id && /^待處理/.test(x.status)); m.status = '已人工修正並轉入'; audit(`人工修正訊息 ${m.id}`); },
  evBreak: () => { ACT.breakEq({ id: 'LT-01' }); const e = S.equipment.find(x => x.id === 'LT-01'); if (e.state !== '故障') ACT.breakEq({ id: 'LT-01' });
    evLog('微影機 LT-01 故障：瓶頸站產能減半，請到 APS 看延誤、到 MES 看排隊的批次'); selEq = 'LT-01'; location.hash = 'eap'; },
  evRush: () => { ctp = { qty: 3000, from: 1, cu: 'C001', it: 'FG-WF-0001', ...calcCtp(3000, 1) }; evLog(`急單 3,000 片：第 2 週只剩 ${num(S.capacity[1].cap - S.capacity[1].used)} 片產能`); location.hash = 'orders'; },
  evLate: () => { const it = item('RM-PR-0001'), oh = onHand(it.no); evLog(`KrF 光阻延遲 10 天：現有 ${oh} 瓶，每天用 ${it.daily} 瓶，約可撐 ${(oh / it.daily).toFixed(1)} 天${oh / it.daily < 10 ? '，撐不到新貨到，需緊急找替代來源或調整排程' : ''}`); location.hash = 'purchase'; },
  evDrift: () => { selEq = 'DP-01'; ACT.drift({ id: 'DP-01' }); evLog('DP-01 膜厚連續上升：SPC 在超規之前就觸發警報並自動 Hold'); location.hash = 'eap'; },
  evRansom: () => { evLog('勒索病毒：依 3-2-1 原則從離線備份還原。若備份是一週前，RPO 就是一週；請依維運手冊補登交易'); toast('請參考第 16 週：隔離 → 保全證據 → 通報 → 復原 → 檢討'); },
  evRecall: () => { trace = 'PR-B2702-01'; evLog('客訴：追溯材料批號 PR-B2702-01 用在哪些批次，決定 Hold 範圍與是否通知其他客戶'); location.hash = 'qm'; }
};
Object.assign(ACT, FLOW_ACT, TRACK_ACT, GUIDE_ACT, FAB_ACT);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const f = ACT[b.dataset.act]; if (!f) return;
  e.preventDefault(); const h = location.hash; f(b.dataset); save();
  if (location.hash === h && b.dataset.act !== 'gTo') rerender();
});

// ───── 模擬時鐘：機台數據與批次自動前進
let timer = null;
const tick = () => {
  const spike = Math.random() < 0.02 ? S.equipment[Math.floor(Math.random() * S.equipment.length)] : null;
  S.equipment.forEach(e => { if (e.state === '故障') return; e.series.push(+(e === spike ? e.mean + e.sd * 3.6 : e.mean + (Math.random() - 0.5) * 2 * e.sd).toFixed(2)); e.series = e.series.slice(-30); eapCheck(e, true); });
  S.lots.forEach(l => { if (l.status === '完成' || l.status === 'Hold') return; const r = Math.random();
    if (l.status === '等待' && r < 0.35) { const e = S.equipment.find(x => S.route[l.step].eq.includes(x.id) && x.state !== '故障'); if (e) { l.eq = e.id; l.status = '加工中'; } }
    else if (l.status === '加工中' && r < 0.25) { const bad = Math.random() < (l.eq === 'ET-02' ? 0.5 : 0.1) ? 1 : 0; trackOut(l, bad, bad ? (l.eq === 'ET-02' ? '微粒' : '刮傷') : ''); if (TR.lots.has(l.id)) toast(`📍 追蹤的批次 ${l.id} ${l.status === '完成' ? '已完工入庫' : '前進到第 ' + (l.step + 1) + ' 站：' + S.route[l.step].st}`); } });
  save(); if (page === 'fab') { TR = trackSet(); PAGES.fab.update(); } else if (['dash', 'mes', 'eap', 'wms', 'qm', 'integ'].includes(page) && !document.activeElement?.matches('input,select')) rerender();
};
let speed = 2500; try { speed = +localStorage.getItem('lingxin-speed') || 2500; } catch {}
$('#speed').value = String(speed);
const startClock = () => { clearInterval(timer); timer = setInterval(tick, speed); $('#clock').textContent = '⏸ 暫停時鐘'; };
$('#clock').addEventListener('click', () => { if (timer) { clearInterval(timer); timer = null; $('#clock').textContent = '▶ 啟動時鐘'; } else { startClock(); tick(); } });
$('#speed').addEventListener('change', e => { speed = +e.target.value; try { localStorage.setItem('lingxin-speed', speed); } catch {} if (timer) startClock(); if (fTimer) { fStop(); FLOW_ACT.fAuto(); } toast(`時鐘速度：每 ${speed / 1000} 秒走一格`); });
$('#step').addEventListener('click', () => { tick(); rerender(); });
$('#reset').addEventListener('click', () => { fStop(); fHist.length = 0; S = clone(window.SEED); ctp = null; selLot = null; pickSel = []; trace = ''; save(); toast('已重設為初始示範資料'); rerender(); });
$('#role').addEventListener('change', e => { role = e.target.value; toast(`已切換為「${role}」`); rerender(); });
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
render();
}
