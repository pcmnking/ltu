/* 嶺芯半導體 Demo 模擬資料：全部為虛構的教學示範數字，不連接任何資料庫 */
'use strict';
window.SEED = (() => {
  let s = 20270215;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const pad = (n, w = 3) => String(n).padStart(w, '0');
  const day = d => { const t = new Date(2027, 2, 1); t.setDate(t.getDate() + d); return `${t.getFullYear()}-${pad(t.getMonth() + 1, 2)}-${pad(t.getDate(), 2)}`; };

  const items = [
    { no: 'FG-WF-0001', name: '28 奈米邏輯晶圓 A', type: 'FG', unit: '片', cost: 38000, price: 52000 },
    { no: 'FG-WF-0002', name: '40 奈米 MCU 晶圓 B', type: 'FG', unit: '片', cost: 26000, price: 36000 },
    { no: 'FG-WF-0003', name: '電源管理 IC 晶圓 C', type: 'FG', unit: '片', cost: 18000, price: 25000 },
    { no: 'RM-WF-0001', name: '12 吋矽晶圓', type: 'RM', unit: '片', cost: 3200, supplier: 'S01', lead: 21, daily: 260, sd: 40 },
    { no: 'RM-PR-0001', name: 'KrF 光阻', type: 'RM', unit: '瓶', cost: 5000, supplier: 'S02', lead: 16, daily: 40, sd: 8, shelf: 180 },
    { no: 'RM-PR-0002', name: 'ArF 光阻', type: 'RM', unit: '瓶', cost: 9000, supplier: 'S02', lead: 20, daily: 18, sd: 5, shelf: 150 },
    { no: 'RM-GS-0001', name: '特殊氣體 NF3', type: 'RM', unit: '鋼瓶', cost: 12000, supplier: 'S03', lead: 10, daily: 6, sd: 2 },
    { no: 'RM-CH-0001', name: 'CMP 研磨液', type: 'RM', unit: '桶', cost: 7000, supplier: 'S02', lead: 14, daily: 12, sd: 3, shelf: 120 },
    { no: 'RM-CH-0002', name: '顯影液', type: 'RM', unit: '桶', cost: 2500, supplier: 'S02', lead: 7, daily: 20, sd: 4, shelf: 240 }
  ];
  const bom = {
    'FG-WF-0001': [['RM-WF-0001', 1], ['RM-PR-0002', 0.08], ['RM-PR-0001', 0.05], ['RM-GS-0001', 0.01], ['RM-CH-0001', 0.03]],
    'FG-WF-0002': [['RM-WF-0001', 1], ['RM-PR-0001', 0.1], ['RM-GS-0001', 0.01], ['RM-CH-0001', 0.02], ['RM-CH-0002', 0.04]],
    'FG-WF-0003': [['RM-WF-0001', 1], ['RM-PR-0001', 0.06], ['RM-CH-0002', 0.05]]
  };
  const customers = [
    { id: 'C001', name: '晨星微電子', terms: '月結 60 天', credit: 300000000 },
    { id: 'C002', name: '青嵐科技', terms: '月結 45 天', credit: 150000000 },
    { id: 'C003', name: '海岳車電', terms: '月結 90 天', credit: 200000000 },
    { id: 'C004', name: '北辰通訊', terms: '月結 60 天', credit: 120000000 }
  ];
  const suppliers = [
    { id: 'S01', name: '森和晶材', items: '矽晶圓', lead: 21, account: '****-1028' },
    { id: 'S02', name: '瑞光化學', items: '光阻、化學品', lead: 16, account: '****-5531' },
    { id: 'S03', name: '恆氣特用氣體', items: '特殊氣體', lead: 10, account: '****-7764' }
  ];
  // 途程：微影重複兩次（重入式流程）
  const route = [
    { st: '氧化', eq: ['OX-01'], h: 3 }, { st: '微影一', eq: ['LT-01', 'LT-02'], h: 2 },
    { st: '蝕刻', eq: ['ET-01', 'ET-02'], h: 2 }, { st: '離子植入', eq: ['IM-01'], h: 2 },
    { st: '微影二', eq: ['LT-01', 'LT-02'], h: 2 }, { st: '薄膜沉積', eq: ['DP-01'], h: 3 },
    { st: '化學機械研磨', eq: ['CM-01'], h: 2 }, { st: '量測', eq: ['MT-01'], h: 1 }
  ];
  const equipment = [
    ['OX-01', '氧化爐', '溫度', '°C', 1000, 3], ['LT-01', '微影機', '對準偏移', 'nm', 0, 1.2], ['LT-02', '微影機', '對準偏移', 'nm', 0, 1.2],
    ['ET-01', '蝕刻機', '腔體壓力', 'mTorr', 50, 0.8], ['ET-02', '蝕刻機', '腔體壓力', 'mTorr', 50, 0.8], ['IM-01', '離子植入機', '劑量偏差', '%', 0, 0.6],
    ['DP-01', '薄膜沉積機', '膜厚', 'nm', 120, 1.5], ['CM-01', 'CMP 研磨機', '研磨速率', 'nm/min', 300, 4], ['MT-01', '量測機', '量測重複性', 'nm', 0, 0.3]
  ].map(([id, name, param, unit, mean, sd]) => ({ id, name, param, unit, mean, sd, state: '生產中', series: Array.from({ length: 30 }, () => +(mean + (rnd() - 0.5) * 2 * sd * 1.3).toFixed(2)), avail: 0.86 + rnd() * 0.1, perf: 0.85 + rnd() * 0.1, yield: 0.95 + rnd() * 0.04 }));

  const orders = [], lines = [];
  const status = ['已結案', '已出貨', '生產中', '生產中', '生產中', '已確認', '已確認', '草稿'];
  for (let i = 1; i <= 14; i++) {
    const it = pick(items.slice(0, 3)), cu = pick(customers), st = i <= 3 ? status[i - 1] : pick(status.slice(2));
    const qty = (Math.floor(rnd() * 8) + 2) * 250;
    orders.push({ no: 'SO-2703-' + pad(i), customer: cu.id, item: it.no, qty, price: it.price, due: day(14 + i * 3), status: st, created: day(-20 + i) });
  }
  const workOrders = orders.filter(o => ['生產中', '已確認'].includes(o.status)).map((o, i) => ({ no: 'WO-2703-' + pad(i + 1), so: o.no, item: o.item, qty: o.qty, due: o.due, status: o.status === '生產中' ? '生產中' : '已開立', hours: 4 + Math.round(rnd() * 10), dueH: 8 + Math.round(rnd() * 44) }));

  const lots = [];
  let ln = 1;
  workOrders.filter(w => w.status === '生產中').forEach(w => {
    const n = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
      const step = Math.floor(rnd() * route.length);
      const eq = pick(route[step].eq);
      const hist = [];
      for (let j = 0; j < step; j++) hist.push({ step: j, st: route[j].st, op: pick(['王小明', '陳怡君', '林志豪', '張雅婷']), in: day(-14 + j), out: day(-14 + j), ...(() => { const e = pick(route[j].eq), b = rnd() < (e === 'ET-02' ? 0.7 : 0.18) ? 1 + Math.floor(rnd() * (e === 'ET-02' ? 3 : 2)) : 0; return { eq: e, good: 25 - b, bad: b, defect: b ? pick(e === 'ET-02' ? ['微粒', '微粒', '蝕刻殘留'] : ['微粒', '刮傷', '圖形偏移', '膜厚異常']) : '' }; })(), mat: j === 1 || j === 4 ? 'PR-B2702-0' + (1 + Math.floor(rnd() * 3)) : '' });
      lots.push({ id: 'LX2703-' + pad(ln++), wo: w.no, item: w.item, qty: 25, step, eq, status: rnd() < 0.5 ? '加工中' : '等待', hold: '', hist });
    }
  });
  lots[3].status = 'Hold'; lots[3].hold = '量測膜厚接近上限，待工程判定';

  const stock = [
    ['RM-WF-0001', 'WF-B2702-11', 4200, 400], ['RM-WF-0001', 'WF-B2702-15', 2600, 400],
    ['RM-PR-0001', 'PR-B2702-01', 380, 120], ['RM-PR-0001', 'PR-B2702-02', 260, 40], ['RM-PR-0001', 'PR-B2702-03', 90, 150],
    ['RM-PR-0002', 'PR-B2702-21', 150, 90], ['RM-GS-0001', 'GS-B2702-04', 52, 999],
    ['RM-CH-0001', 'CH-B2702-08', 210, 60], ['RM-CH-0002', 'CH-B2702-12', 75, 200]
  ].map(([item, batch, qty, exp]) => ({ item, batch, qty, exp: day(exp) }));
  const txns = [];
  stock.forEach(b => { txns.push({ t: day(-30), item: b.item, batch: b.batch, qty: Math.round(b.qty * 1.6), type: '收料', by: '倉管 李美華' }); txns.push({ t: day(-6), item: b.item, batch: b.batch, qty: -Math.round(b.qty * 0.6), type: '生產領用', by: '倉管 李美華' }); });

  const pos = [
    { no: 'PO-2703-001', supplier: 'S02', item: 'RM-PR-0001', qty: 300, price: 5000, recv: 300, inv: 300, invPrice: 5000, status: '已付款' },
    { no: 'PO-2703-002', supplier: 'S01', item: 'RM-WF-0001', qty: 5000, price: 3200, recv: 5000, inv: 5000, invPrice: 3200, status: '待付款' },
    { no: 'PO-2703-003', supplier: 'S02', item: 'RM-PR-0002', qty: 100, price: 9000, recv: 95, inv: 100, invPrice: 9000, status: '待付款' },
    { no: 'PO-2703-004', supplier: 'S03', item: 'RM-GS-0001', qty: 40, price: 12000, recv: 0, inv: 0, invPrice: 0, status: '已下單' }
  ];

  const bins = [];
  const zones = ['A', 'B'];
  zones.forEach(z => { for (let r = 1; r <= 3; r++) for (let c = 1; c <= 8; c++) {
    const filled = rnd() < 0.62;
    bins.push({ code: `WB-${z}-0${r}-${c}`, lot: filled ? 'WB' + pad(bins.length + 1, 4) : '', item: filled ? pick(items.slice(0, 3)).no : '', qty: filled ? 25 : 0, inDate: filled ? day(-Math.floor(rnd() * 160)) : '', sys: filled ? 25 : 0 });
  } });
  bins[5].sys = 25; bins[5].qty = 23; bins[5].lot = bins[5].lot || 'WB0006'; bins[5].item = bins[5].item || 'FG-WF-0002'; bins[5].inDate = bins[5].inDate || day(-40);

  const kpi = Array.from({ length: 8 }, (_, i) => ({ wk: 'W' + (i + 3), otd: 86 + Math.round(rnd() * 10), yld: +(88 + rnd() * 5).toFixed(1), wip: 380 + Math.round(rnd() * 140), ct: 0 }));
  kpi.forEach(k => k.ct = +(k.wip / 50).toFixed(1));
  const capacity = [{ wk: '第 1 週', cap: 7000, used: 7000 }, { wk: '第 2 週', cap: 7000, used: 6200 }, { wk: '第 3 週', cap: 7000, used: 5100 }, { wk: '第 4 週', cap: 7000, used: 3400 }];

  return { today: day(0), items, bom, customers, suppliers, route, equipment, orders, workOrders, lots, stock, txns, pos, bins, kpi, capacity,
    msgs: [
      { id: 'MSG-0001', t: day(-1) + ' 09:12', from: '模擬平台', to: 'ERP', what: '新訂單 SO-2703-012', status: '已轉入' },
      { id: 'MSG-0002', t: day(-1) + ' 10:40', from: 'MES', to: 'ERP', what: '工單完工回報 WO-2703-001 250 片', status: '已處理' },
      { id: 'MSG-0002', t: day(-1) + ' 10:41', from: 'MES', to: 'ERP', what: '工單完工回報 WO-2703-001 250 片（網路重送）', status: '重複，已略過' },
      { id: 'MSG-0003', t: day(0) + ' 08:05', from: '模擬平台', to: 'ERP', what: '新訂單，日期格式 15/03/2027', status: '待處理：日期格式錯誤' }
    ],
    audit: [{ t: day(-3) + ' 14:22', who: '主管 吳建國', what: '核准修改供應商 S02 付款帳戶' }],
    events: [] };
})();
