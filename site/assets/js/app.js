/* 瑞呈采购系统 · 前端逻辑（零依赖，原生 JS；兼容微信内置浏览器 / iOS Safari / Android Chrome）
 * 数据: assets/data/products.json（价格库） suppliers.json（供应商档案） meta.json（元信息） config.json（访问密码哈希）
 * 本地改动: localStorage 的 rc_custom（覆盖/新增/删除），可在「管理」里上传到 GitHub 永久保存
 */
(function () {
  'use strict';

  /* ================= 基础工具 ================= */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function reEsc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function money(n) {
    if (n == null || isNaN(n)) return '—';
    var v = Math.round(n * 100) / 100;
    return v % 1 === 0 ? String(v) : v.toFixed(2).replace(/0$/, '');
  }
  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, ms || 1800);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制：' + text.slice(0, 24)); }, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text;
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); toast('已复制：' + text.slice(0, 24)); } catch (e) { toast('复制失败，请长按选择'); }
      document.body.removeChild(ta);
    }
  }
  function store(k, v) {
    try { if (v === undefined) { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; }
  }

  /* SHA-256（纯 JS，file:// 与 http 环境均可用） */
  // 标准 SHA-256（返回 hex），输入为字符串
  function sha256Hex(str) {
    function rr(v, n) { return (v >>> n) | (v << (32 - n)); }
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var bytes = utf8Bytes(str);
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    // 64-bit big-endian length
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var w = new Array(64), a, b, c, d, e, f, g, h;
    for (var off = 0; off < bytes.length; off += 64) {
      for (var i = 0; i < 16; i++) w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      for (i = 16; i < 64; i++) {
        var s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      a = H[0]; b = H[1]; c = H[2]; d = H[3]; e = H[4]; f = H[5]; g = H[6]; h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function b64(str) {
    var bytes = utf8Bytes(str), bin = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.slice(i, i + chunk));
    return btoa(bin);
  }

  /* ================= 常量 / 状态 ================= */
  var K_AUTH = 'rc_auth', K_PW = 'rc_pw', K_FAV = 'rc_fav', K_LIST = 'rc_list', K_CUSTOM = 'rc_custom', K_GH = 'rc_gh', K_RECENT = 'rc_recent';
  var AUTH_DAYS = 30;
  var PAGE_SIZE = 40;

  var S = {
    loaded: false, authed: false,
    meta: {}, config: { pwHash: '' },
    baseProducts: [], baseSuppliers: [],
    products: [], suppliers: [], supByName: {}, hay: [],
    orders: [], orderHay: [], ordersByName: {},
    custom: { suppliers: {}, products: {}, delSuppliers: [], delProducts: [] },
    fav: [], list: [], recent: [],
    route: 'search', q: '', showN: PAGE_SIZE,
    supQ: '', show: { sup: '', category: '' }, sort: 'default', pageN: 1, prodQ: '',
    adminTab: 'sync', adminProdQ: '',
    ordQ: '', ordMonth: '', ordSort: 'date', ordOnlySup: false, ordN: 1,
    pendingSheet: null
  };

  /* ================= 数据加载 ================= */
  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
      return r.json();
    });
  }
  function loadAll() {
    return Promise.all([
      fetchJSON('assets/data/products.json'),
      fetchJSON('assets/data/suppliers.json'),
      fetchJSON('assets/data/meta.json').catch(function () { return {}; }),
      fetchJSON('assets/data/config.json').catch(function () { return { pwHash: '' }; }),
      fetchJSON('assets/data/orders.json').catch(function () { return []; })
    ]).then(function (arr) {
      S.baseProducts = arr[0]; S.baseSuppliers = arr[1]; S.meta = arr[2] || {}; S.config = arr[3] || { pwHash: '' };
      S.orders = arr[4] || [];
      S.custom = store(K_CUSTOM) || { suppliers: {}, products: {}, delSuppliers: [], delProducts: [] };
      S.fav = store(K_FAV) || []; S.list = store(K_LIST) || []; S.recent = store(K_RECENT) || [];
      rebuild();
      S.loaded = true;
    });
  }
  function rebuild() {
    var c = S.custom, i;
    var delS = {}; (c.delSuppliers || []).forEach(function (id) { delS[id] = 1; });
    var delP = {}; (c.delProducts || []).forEach(function (id) { delP[id] = 1; });
    // 供应商: 先覆盖再追加
    var sups = [];
    S.baseSuppliers.forEach(function (s) { if (!delS[s.id]) sups.push(s); });
    S.suppliers = sups;
    Object.keys(c.suppliers || {}).forEach(function (id) {
      var s = c.suppliers[id];
      var idx = -1; for (var k = 0; k < sups.length; k++) if (sups[k].id === id) { idx = k; break; }
      if (idx >= 0) sups[idx] = s; else sups.push(s);
    });
    // 产品
    var prods = [];
    S.baseProducts.forEach(function (p) { if (!delP[p.id]) prods.push(c.products[p.id] ? c.products[p.id] : p); });
    Object.keys(c.products || {}).forEach(function (id) {
      var p = c.products[id], found = false;
      for (var k = 0; k < prods.length; k++) if (prods[k].id === id) { prods[k] = p; found = true; break; }
      if (!found) prods.push(p);
    });
    S.products = prods;
    S.supByName = {};
    sups.forEach(function (s) { S.supByName[s.name] = s; s.productCount = 0; });
    S.hay = new Array(prods.length);
    for (i = 0; i < prods.length; i++) {
      var p = prods[i];
      S.hay[i] = (p.name + ' ' + (p.brand || '') + ' ' + (p.model || '') + ' ' + (p.barcode || '') + ' ' + (p.spec || '') + ' ' + (p.category || '') + ' ' + (p.supplier || '') + ' ' + (p.note || '').slice(0, 40)).toLowerCase();
      if (S.supByName[p.supplier]) S.supByName[p.supplier].productCount++;
    }
    sups.forEach(function (s) { if (!s.productCount) { var n = 0; prods.forEach(function (p) { if (p.supplier === s.name) n++; }); s.productCount = n; } });
    // 订单台账索引
    S.orderHay = new Array(S.orders.length); S.ordersByName = {};
    for (i = 0; i < S.orders.length; i++) {
      var o = S.orders[i];
      S.orderHay[i] = [o.product, o.customer, o.orderNo, o.supplier || '', o.date || '', o.month ? (o.month + '月') : ''].join(' ').toLowerCase();
      var key = orderKey(o.product);
      if (key) { (S.ordersByName[key] = S.ordersByName[key] || []).push(o); }
    }
  }
  function orderKey(s) {
    var t = String(s || '').toLowerCase();
    var drop = ' 　（）()【】[]·,，.。/-_';
    var out = '';
    for (var i = 0; i < t.length; i++) { if (drop.indexOf(t.charAt(i)) < 0) out += t.charAt(i); }
    return out.replace(/([×x*]?[0-9]+)$/, '');
  }

  /* ================= 登录 ================= */
  function currentHash() { return store(K_PW) || S.config.pwHash || ''; }
  function checkAuth() {
    var a = store(K_AUTH);
    S.authed = !!(a && a.exp > Date.now());
    return S.authed;
  }
  function showGate(show) {
    $('#gate').classList.toggle('hide', !show);
    if (show) setTimeout(function () { var el = $('#gatePw'); if (el) el.focus(); }, 120);
  }
  function initGate() {
    $('#gateForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var pw = $('#gatePw').value.trim();
      var err = $('#gateErr');
      if (!pw) { err.textContent = '请输入密码'; return; }
      var h = sha256Hex(pw);
      var expect = currentHash();
      if (expect && h === expect) {
        store(K_AUTH, { exp: Date.now() + AUTH_DAYS * 864e5 });
        S.authed = true; err.textContent = ''; $('#gatePw').value = '';
        showGate(false); render();
      } else {
        err.textContent = '密码不正确，请重试';
        $('#gatePw').select();
      }
    });
  }

  /* ================= 搜索 / 过滤 ================= */
  function tokens(q) { return q.toLowerCase().trim().split(/\s+/).filter(Boolean); }
  function searchProducts(q, limit, offset) {
    var tk = tokens(q); if (!tk.length) return { total: 0, items: [] };
    var hits = [];
    for (var i = 0; i < S.hay.length; i++) {
      var h = S.hay[i], ok = true;
      for (var j = 0; j < tk.length; j++) if (h.indexOf(tk[j]) < 0) { ok = false; break; }
      if (ok) hits.push(i);
    }
    // 相关度：名称开头命中优先，其次名称命中
    hits.sort(function (a, b) {
      var na = S.products[a].name.toLowerCase(), nb = S.products[b].name.toLowerCase();
      var sa = na.indexOf(tk[0]) === 0 ? 0 : (na.indexOf(tk[0]) >= 0 ? 1 : 2);
      var sb = nb.indexOf(tk[0]) === 0 ? 0 : (nb.indexOf(tk[0]) >= 0 ? 1 : 2);
      return sa - sb || (S.products[a].price - S.products[b].price);
    });
    var items = hits.slice(offset || 0, (offset || 0) + limit).map(function (i) { return S.products[i]; });
    return { total: hits.length, items: items };
  }
  function searchSuppliers(q) {
    var tk = tokens(q);
    return S.suppliers.filter(function (s) {
      if (!tk.length) return true;
      var hay = [s.name, s.short, s.type, s.category, s.contact, s.phone, s.taxNo, s.address, s.note, s.priceNote].join(' ').toLowerCase();
      for (var j = 0; j < tk.length; j++) if (hay.indexOf(tk[j]) < 0) return false;
      return true;
    });
  }
  function highlight(text, q) {
    var out = esc(text || ''), tk = tokens(q);
    tk.forEach(function (t) {
      try { out = out.replace(new RegExp('(' + reEsc(esc(t)) + ')', 'gi'), '<mark>$1</mark>'); } catch (e) { }
    });
    return out;
  }

  /* ================= 渲染：通用片段 ================= */
  function tag(txt, cls) { return txt ? '<span class="tag ' + (cls || '') + '">' + esc(txt) + '</span>' : ''; }

  function productCard(p, q) {
    var sup = S.supByName[p.supplier] || {};
    var isFav = S.fav.indexOf(p.id) >= 0, inList = S.list.some(function (x) { return x.id === p.id; });
    var html = '<div class="card pcard" data-id="' + esc(p.id) + '">' +
      '<div class="pcard-head">' +
        '<div class="pcard-name">' + highlight(p.name, q || '') + '</div>' +
        '<div class="pricebox">' +
          '<div class="p">¥<small></small>' + money(p.price) + '</div>' +
          '<div class="lbl">' + esc(p.priceLabel || '采购价') + '</div>' +
          (p.retail ? '<div class="retail">零售 ¥' + money(p.retail) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="meta">' +
        tag(p.supplier, 'gold') +
        (p.category ? tag(p.category, '') : '') +
        (p.brand && p.brand !== p.supplier ? tag(p.brand, 'gray') : '') +
        (p.model ? tag(p.model, 'gray') : '') +
        (p.price2 ? tag('代发 ¥' + money(p.price2), 'ok') : '') +
      '</div>' +
      (p.spec ? '<div class="kv"><b>规格/配置：</b><span class="ell">' + esc(p.spec) + '</span></div>' : '') +
      (p.note ? '<div class="kv" style="font-size:12px;color:#94806f"><span class="ell">' + esc(p.note) + '</span></div>' : '') +
      (p.barcode ? '<div class="kv"><span class="barcode">条码 ' + esc(p.barcode) + '</span></div>' : '') +
      '<div class="actions">' +
        (sup.phone ? '<a class="btn red sm" href="tel:' + esc(sup.phone) + '" data-act="stop">📞 ' + esc(sup.contact || '联系') + ' ' + esc(sup.phone) + '</a>' : '<button class="btn gold sm" data-act="sup" data-sup="' + esc(p.supplier) + '">🏢 供应商资料</button>') +
        '<span class="spacer"></span>' +
        '<button class="btn sm" data-act="copy">复制</button>' +
        '<button class="btn sm' + (isFav ? ' on' : '') + '" data-act="fav">' + (isFav ? '★ 已收藏' : '☆ 收藏') + '</button>' +
        '<button class="btn sm' + (inList ? ' on' : '') + '" data-act="list">' + (inList ? '✓ 已加入' : '+ 询价') + '</button>' +
      '</div>' +
    '</div>';
    return html;
  }

  function supplierCard(s, q, compact) {
    var cnt = s.productCount || 0;
    var html = '<div class="card scard" data-sup="' + esc(s.id) + '">' +
      '<div style="display:flex;align-items:flex-start;gap:8px">' +
        '<div style="flex:1;min-width:0">' +
          '<div class="sname">' + highlight(s.name, q || '') + '</div>' +
          '<div class="meta" style="margin-top:6px">' + tag(s.type || '供应商', 'gold') + (s.category ? tag(s.category, '') : '') + (s.taxType ? tag(s.taxType, 'gray') : '') + (s.ordersCount ? tag('实采 ' + s.ordersCount + ' 笔', 'ok') : '') + '</div>' +
        '</div>' +
        (cnt ? '<button class="btn gold sm" data-act="supProducts" data-sup="' + esc(s.name) + '">' + cnt + ' 条报价 ›</button>' : '') +
      '</div>' +
      (s.contact || s.phone ? '<div class="srow"><span class="k">联系人</span><span class="v">' + esc(s.contact || '—') + (s.phone ? ' <a href="tel:' + esc(s.phone) + '" style="color:#8c1c13;font-weight:700;margin-left:6px">' + esc(s.phone) + '</a>' : '') + '</span></div>' : '') +
      (s.taxNo ? '<div class="srow"><span class="k">税号</span><span class="v mono">' + esc(s.taxNo) + '<button class="copy-inline" data-act="copyText" data-text="' + esc(s.taxNo) + '">复制</button></span></div>' : '') +
      (s.address ? '<div class="srow"><span class="k">地址</span><span class="v">' + esc(s.address) + '</span></div>' : '') +
      (s.bank || s.account ? '<div class="srow"><span class="k">开户行</span><span class="v mono">' + esc(s.bank || '—') + (s.account ? '<br>账号 ' + esc(s.account) + '<button class="copy-inline" data-act="copyText" data-text="' + esc(s.account) + '">复制</button>' : '') + '</span></div>' : '') +
      (s.terms ? '<div class="srow"><span class="k">结算</span><span class="v">' + esc(s.terms) + '</span></div>' : '') +
      (s.priceNote ? '<div class="srow"><span class="k">价格口径</span><span class="v">' + esc(s.priceNote) + '</span></div>' : '') +
      (s.note && !compact ? '<div class="kv" style="margin-top:8px;color:#5b443c"><span class="ell" style="-webkit-line-clamp:3">' + esc(s.note) + '</span></div>' : '') +
      '<div class="actions">' +
        (s.phone ? '<a class="btn red sm" href="tel:' + esc(s.phone) + '" data-act="stop">📞 拨打 ' + esc(s.phone) + '</a>' : '') +
        (cnt ? '<button class="btn gold sm" data-act="supProducts" data-sup="' + esc(s.name) + '">查看报价 →</button>' : '') +
        '<span class="spacer"></span>' +
        (S.route === 'suppliers' || S.route === 'admin' ? '<button class="btn sm" data-act="supEdit" data-sid="' + esc(s.id) + '">编辑</button>' : '') +
      '</div>' +
    '</div>';
    return html;
  }

  /* ================= 视图：搜索（首页） ================= */
  function viewSearch() {
    var m = S.meta || {};
    var q = S.q;
    var html = '';
    html += '<section class="hero">' +
      '<div class="hero-top">' +
        '<img class="hero-logo" src="assets/img/logo.jpg" alt="瑞呈">' +
        '<div>' +
          '<h1>瑞呈采购系统</h1>' +
          '<div class="slogan">瑞气盈门 · 呈献祥福</div>' +
          '<div class="sub">深圳市瑞呈礼品有限公司 · 采购比价 / 供应商查询 · 数据更新 ' + esc(m.updatedAt || '—') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="stats">' +
        '<div class="stat"><b>' + S.suppliers.length + '</b><span>供应商</span></div>' +
        '<div class="stat"><b>' + S.products.length.toLocaleString() + '</b><span>条报价</span></div>' +
        '<div class="stat"><b>' + (S.orders.length ? (m.orderCount || S.orders.length) : 0) + '</b><span>实采订单</span></div>' +
      '</div>' +
      '<div class="searchwrap"><div class="searchbox">' +
        '<span class="si">⌕</span>' +
        '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="搜产品 / 品牌 / 条码 / 型号 / 品类…" value="' + esc(q) + '">' +
        '<button class="clear' + (q ? '' : ' hide') + '" id="qClear" aria-label="清空">✕</button>' +
        '<button class="go" id="qGo">搜索</button>' +
      '</div></div>' +
      '<div class="chips">' +
        ['保温杯', '钛杯', '四件套', '毛巾', '礼盒', '坚果', '充电宝', '旅行茶具'].map(function (k) { return '<button class="chip" data-act="kw" data-kw="' + k + '">' + k + '</button>'; }).join('') +
      '</div>' +
    '</section>';

    if (q.trim()) {
      var res = searchProducts(q, S.showN, 0);
      var matchSup = searchSuppliers(q).slice(0, 2);
      html += '<div class="section-title">产品报价<span class="count">' + res.total + ' 条' + (res.total > res.items.length ? ' · 已显示 ' + res.items.length : '') + '</span></div>';
      if (matchSup.length) {
        html += matchSup.map(function (s) { return supplierCard(s, q, true); }).join('');
      }
      if (!res.total) {
        html += '<div class="empty"><span class="big">🔍</span>没有找到「' + esc(q) + '」相关报价<br>试试更短的关键词（如「保温杯」「燕窝」「四件套」）</div>';
      } else {
        html += res.items.map(function (p) { return productCard(p, q); }).join('');
        if (res.total > res.items.length) {
          html += '<div class="more-wrap"><button class="btn gold block" data-act="more">加载更多（还有 ' + (res.total - res.items.length) + ' 条）</button></div>';
        }
      }
    } else {
      // 快捷入口
      html += '<div class="section-title">按供应商查价格<span class="count">点进去看该供应商全部报价</span></div>';
      html += '<div class="chips">' + S.suppliers.filter(function (s) { return s.productCount > 0; }).map(function (s) {
        return '<button class="chip plain" data-act="supProducts" data-sup="' + esc(s.name) + '">' + esc(s.short || s.name) + ' · ' + s.productCount + '</button>';
      }).join('') + '</div>';
      if (S.orders.length) {
        html += '<div class="card" style="margin-top:14px;background:linear-gradient(135deg,#fffaf0,#fdf2df);border-color:#ead7a6">' +
          '<div style="display:flex;align-items:center;gap:10px">' +
            '<div style="flex:1;min-width:0"><b style="color:#7c1710;font-size:15px">🧾 订单台账 · 实际采购订单</b>' +
            '<div style="font-size:12px;color:#8a6a1c;margin-top:3px">' + (m.orderCount || 0) + ' 单 · 采购成本 ¥' + money((m.orderCost || 0) / 10000) + '万 · 毛利 ¥' + money((m.orderProfit || 0) / 10000) + '万 · 查真实成交价与供货商</div></div>' +
            '<button class="btn red sm" data-act="goOrders">查看 ›</button>' +
          '</div></div>';
      }
      html += '<div class="section-title">热门搜索</div>';
      html += '<div class="chips">' + ['保温杯', '钛杯', '四件套', '月饼', '坚果', '茶叶', '充电宝', '行李箱', '毛巾', '燕窝', '大米', '食用油', '蓝牙耳机', '电风扇', '家清', '立白'].map(function (c) {
        return '<button class="chip plain" data-act="kw" data-kw="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>';

      if (S.recent.length) {
        html += '<div class="section-title">最近查看</div>';
        html += S.recent.map(function (id) { var p = findProduct(id); return p ? productCard(p, '') : ''; }).join('');
      }
      html += '<div class="section-title">使用提示</div>' +
        '<div class="card" style="font-size:13px;color:#5b443c;line-height:1.8">' +
        '① 首页输入任意关键词（产品名 / 品牌 / 条码 / 型号 / 「钛杯」「坚果」）即可同时搜到 <b>采购价 + 供应商 + 联系方式</b>。' +
        '<br>② 卡片上的 📞 按钮可直接拨打供应商电话；「供应商资料」可查税号、开户行、地址。' +
        '<br>③ 点「+ 询价」把产品加入清单，底部「清单」可一键生成询价文本并发微信。' +
        '<br>④ 价格随报价表更新，以「价格口径」标注为准（含税 / 不含运 / 一件代发）。' +
        '</div>';
    }
    return html;
  }

  /* ================= 视图：供应商 ================= */
  function viewSuppliers() {
    var list = searchSuppliers(S.supQ);
    var html = '<div class="toolbar">' +
      '<input type="search" id="supQ" placeholder="搜供应商 / 联系人 / 电话 / 税号 / 主营…" value="' + esc(S.supQ) + '" style="flex:1;min-width:180px">' +
      '<button class="btn gold" data-act="supNew">+ 新增供应商</button>' +
    '</div>' +
    '<div class="list-head">共 <b>' + list.length + '</b> 家供应商（含报价表供应商 ' + S.suppliers.filter(function (s) { return s.productCount > 0; }).length + ' 家）</div>';
    if (!list.length) html += '<div class="empty"><span class="big">🏢</span>没有匹配的供应商</div>';
    html += '<div class="grid2-desktop">' + list.map(function (s) { return supplierCard(s, S.supQ); }).join('') + '</div>';
    return html;
  }

  /* ================= 视图：价格库 ================= */
  function filteredProducts() {
    var q = S.prodQ.trim();
    var tk = tokens(q);
    var out = S.products.filter(function (p) {
      if (S.show.sup && p.supplier !== S.show.sup) return false;
      if (S.show.category && p.category !== S.show.category) return false;
      if (tk.length) {
        var hay = (p.name + ' ' + (p.brand || '') + ' ' + (p.model || '') + ' ' + (p.barcode || '') + ' ' + (p.category || '')).toLowerCase();
        for (var j = 0; j < tk.length; j++) if (hay.indexOf(tk[j]) < 0) return false;
      }
      return true;
    });
    if (S.sort === 'priceAsc') out.sort(function (a, b) { return a.price - b.price; });
    else if (S.sort === 'priceDesc') out.sort(function (a, b) { return b.price - a.price; });
    else if (S.sort === 'name') out.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-Hans-CN'); });
    return out;
  }
  function viewProducts() {
    var supNames = []; var seen = {};
    S.products.forEach(function (p) { if (!seen[p.supplier]) { seen[p.supplier] = 1; supNames.push(p.supplier); } });
    var cats = []; var seenC = {};
    S.products.forEach(function (p) { if ((!S.show.sup || p.supplier === S.show.sup) && !seenC[p.category]) { seenC[p.category] = 1; cats.push(p.category); } });
    cats.sort();
    var all = filteredProducts();
    var shown = all.slice(0, S.pageN * PAGE_SIZE);
    var html = '<div class="toolbar">' +
      '<input type="search" id="prodQ" placeholder="在价格库里搜…" value="' + esc(S.prodQ) + '" style="flex:1;min-width:160px">' +
      '<select id="fSup"><option value="">全部供应商</option>' + supNames.map(function (n) { return '<option value="' + esc(n) + '"' + (S.show.sup === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>' +
      '<select id="fCat"><option value="">全部品类</option>' + cats.map(function (c) { return '<option value="' + esc(c) + '"' + (S.show.category === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
      '<select id="fSort">' +
        '<option value="default"' + (S.sort === 'default' ? ' selected' : '') + '>默认排序</option>' +
        '<option value="priceAsc"' + (S.sort === 'priceAsc' ? ' selected' : '') + '>价格 低→高</option>' +
        '<option value="priceDesc"' + (S.sort === 'priceDesc' ? ' selected' : '') + '>价格 高→低</option>' +
        '<option value="name"' + (S.sort === 'name' ? ' selected' : '') + '>按名称</option>' +
      '</select>' +
      ((S.show.sup || S.show.category || S.prodQ) ? '<button class="btn sm" data-act="resetFilter">清空筛选</button>' : '') +
    '</div>' +
    '<div class="list-head">共 <b>' + all.length + '</b> 条报价' + (S.show.sup ? ' · 供应商：' + esc(S.show.sup) : '') + (S.show.category ? ' · 品类：' + esc(S.show.category) : '') + '</div>';
    if (!all.length) html += '<div class="empty"><span class="big">🏷</span>没有符合条件的报价</div>';
    html += shown.map(function (p) { return productCard(p, S.prodQ); }).join('');
    if (all.length > shown.length) html += '<div class="more-wrap"><button class="btn gold block" data-act="moreProd">加载更多（还有 ' + (all.length - shown.length) + ' 条）</button></div>';
    return html;
  }

  /* ================= 视图：订单台账（实际采购订单） ================= */
  function filteredOrders() {
    var q = S.ordQ || '', m = S.ordMonth || '', onlySup = S.ordOnlySup;
    var tk = tokens(q);
    var out = [];
    for (var i = 0; i < S.orders.length; i++) {
      var o = S.orders[i];
      if (m && String(o.month) !== String(m)) continue;
      if (onlySup && !o.supplier) continue;
      if (tk.length) {
        var h = S.orderHay[i], ok = true;
        for (var j = 0; j < tk.length; j++) if (h.indexOf(tk[j]) < 0) { ok = false; break; }
        if (!ok) continue;
      }
      out.push(o);
    }
    if (S.ordSort === 'priceDesc') out.sort(function (a, b) { return (b.price || 0) - (a.price || 0); });
    else if (S.ordSort === 'priceAsc') out.sort(function (a, b) { return (a.price || 0) - (b.price || 0); });
    else out.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    return out;
  }
  function orderCard(o, q) {
    var sup = o.supplier ? (S.supByName[o.supplier] || { name: o.supplier }) : null;
    var margin = (o.saleAmount != null && o.totalCost) ? (o.saleAmount - o.totalCost) : null;
    return '<div class="card pcard ocard" data-oid="' + esc(o.id) + '">' +
      '<div class="pcard-head">' +
        '<div class="pcard-name">' + highlight(o.product, q || '') + '</div>' +
        '<div class="pricebox">' +
          (o.price != null ? '<div class="p">¥<small></small>' + money(o.price) + '</div><div class="lbl">采购单价</div>' : '<div class="p" style="font-size:14px;color:#94806f">未填单价</div>') +
          (o.salePrice != null ? '<div class="retail" style="text-decoration:none">售价 ¥' + money(o.salePrice) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="meta">' +
        (o.date ? tag(o.date, 'gray') : '') +
        (o.orderNo ? tag('单号 ' + o.orderNo, 'gray') : '') +
        (o.customer ? tag(o.customer, '') : '') +
        (sup ? tag('供货 ' + sup.name, 'gold') : '') +
      '</div>' +
      '<div class="kv" style="display:flex;flex-wrap:wrap;gap:4px 14px">' +
        (o.qty != null ? '<span><b>数量</b> ' + money(o.qty) + '</span>' : '') +
        (o.amount != null ? '<span><b>采购额</b> ¥' + money(o.amount) + '</span>' : '') +
        (o.freight ? '<span><b>运费</b> ¥' + money(o.freight) + '</span>' : '') +
        (o.saleAmount != null ? '<span><b>销售额</b> ¥' + money(o.saleAmount) + '</span>' : '') +
        (margin != null ? '<span style="color:#2f7d4f"><b>毛利</b> ¥' + money(margin) + '</span>' : '') +
        (o.delivery ? '<span><b>配送</b> ' + esc(o.delivery) + '</span>' : '') +
      '</div>' +
      '<div class="actions">' +
        (sup && sup.phone ? '<a class="btn red sm" href="tel:' + esc(sup.phone) + '" data-act="stop">📞 ' + esc(sup.contact || '联系') + ' ' + esc(sup.phone) + '</a>'
          : (sup ? '<button class="btn gold sm" data-act="sup" data-sup="' + esc(sup.name) + '">🏢 ' + esc(sup.short || sup.name) + '</button>' : '<span class="tag gray">供应商待补</span>')) +
        '<span class="spacer"></span>' +
        '<button class="btn sm" data-act="copyOrder">复制</button>' +
        '<button class="btn sm" data-act="orderToProd" data-pname="' + esc(o.product) + '">查同类报价</button>' +
      '</div>' +
    '</div>';
  }
  function viewOrders() {
    var m = S.meta || {};
    var list = filteredOrders();
    var months = [];
    S.orders.forEach(function (o) { if (o.month && months.indexOf(String(o.month)) < 0) months.push(String(o.month)); });
    months.sort(function (a, b) { return (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0); });
    var html = '<div class="card" style="background:linear-gradient(135deg,#7c1710,#a8261b);border:0;color:#fff8e8">' +
      '<div style="display:flex;align-items:center;gap:8px"><div style="flex:1"><b style="font-size:16px">订单台账 · 实际采购订单</b>' +
      '<div style="font-size:11.5px;color:#f7e7bd;margin-top:2px">来源：《瑞呈订单台账系统1218.xlsx》成本明细表 / 销售明细表</div></div></div>' +
      '<div class="stats grid4" style="margin-top:12px">' +
        '<div class="stat"><b>' + (m.orderCount || 0) + '</b><span>订单数</span></div>' +
        '<div class="stat"><b>' + money((m.orderCost || 0) / 10000) + '万</b><span>采购成本</span></div>' +
        '<div class="stat"><b>' + money((m.orderSale || 0) / 10000) + '万</b><span>销售额(已关联)</span></div>' +
        '<div class="stat"><b>' + money((m.orderProfit || 0) / 10000) + '万</b><span>毛利(已关联)</span></div>' +
      '</div></div>' +
      '<div class="toolbar">' +
        '<input type="search" id="ordQ" placeholder="搜产品 / 客户 / 订单号 / 供应商…" value="' + esc(S.ordQ || '') + '" style="flex:1;min-width:160px">' +
        '<select id="ordMonth"><option value="">全部月份</option>' + months.map(function (x) { return '<option value="' + x + '"' + (String(S.ordMonth) === x ? ' selected' : '') + '>' + x + ' 月</option>'; }).join('') + '</select>' +
        '<select id="ordSort">' +
          '<option value="date"' + (S.ordSort === 'date' ? ' selected' : '') + '>按日期</option>' +
          '<option value="priceDesc"' + (S.ordSort === 'priceDesc' ? ' selected' : '') + '>采购单价 高→低</option>' +
          '<option value="priceAsc"' + (S.ordSort === 'priceAsc' ? ' selected' : '') + '>采购单价 低→高</option>' +
        '</select>' +
        '<button class="chip plain' + (S.ordOnlySup ? ' on' : '') + '" data-act="ordOnlySup" style="padding:8px 12px">只看有供应商</button>' +
      '</div>' +
      '<div class="list-head">共 <b>' + list.length + '</b> 条采购明细' + (S.ordQ ? ' · 关键词「' + esc(S.ordQ) + '」' : '') + '</div>';
    if (!list.length) html += '<div class="empty"><span class="big">🧾</span>没有匹配的采购订单</div>';
    var shown = list.slice(0, S.ordN * PAGE_SIZE);
    html += shown.map(function (o) { return orderCard(o, S.ordQ); }).join('');
    if (list.length > shown.length) html += '<div class="more-wrap"><button class="btn gold block" data-act="moreOrd">加载更多（还有 ' + (list.length - shown.length) + ' 条）</button></div>';
    return html;
  }

  /* ================= 视图：常用 / 清单 ================= */
  function findProduct(id) { for (var i = 0; i < S.products.length; i++) if (S.products[i].id === id) return S.products[i]; return null; }
  function viewFav() {
    var items = S.fav.map(findProduct).filter(Boolean);
    var html = '<div class="section-title">我的常用<span class="count">' + items.length + ' 条</span></div>';
    if (!items.length) html += '<div class="empty"><span class="big">★</span>还没有收藏，在搜索结果里点「☆ 收藏」即可</div>';
    html += items.map(function (p) { return productCard(p, ''); }).join('');
    return html;
  }
  function viewList() {
    var items = S.list.map(function (x) { var p = findProduct(x.id); return p ? { p: p, qty: x.qty || 1 } : null; }).filter(Boolean);
    var total = items.reduce(function (a, it) { return a + it.p.price * it.qty; }, 0);
    var html = '<div class="section-title">询价清单<span class="count">' + items.length + ' 项 · 预估 ¥' + money(total) + '</span></div>';
    if (!items.length) {
      return html + '<div class="empty"><span class="big">📋</span>清单是空的<br>在搜索结果里点「+ 询价」加入产品</div>';
    }
    html += '<div class="card">' + items.map(function (it) {
      var p = it.p;
      return '<div class="litem" data-id="' + esc(p.id) + '">' +
        '<div class="nm">' + esc(p.name) + '<div class="s">' + esc(p.supplier) + ' · ¥' + money(p.price) + (p.spec ? ' · ' + esc(p.spec.slice(0, 22)) : '') + '</div></div>' +
        '<div class="qty"><button data-act="qtyMinus">−</button><input type="number" min="1" inputmode="numeric" value="' + it.qty + '" data-act="qtyInput"><button data-act="qtyPlus">+</button></div>' +
        '<div class="pr">¥' + money(p.price * it.qty) + '</div>' +
      '</div>';
    }).join('') + '</div>' +
    '<div class="row" style="margin-top:10px">' +
      '<button class="btn red" data-act="genList" style="flex:1;justify-content:center">生成询价文本</button>' +
      '<button class="btn gold" data-act="csvList" style="flex:1;justify-content:center">导出 CSV</button>' +
      '<button class="btn" data-act="clearList">清空</button>' +
    '</div>' +
    '<div class="note-box mt14">清单只保存在本机浏览器（换手机不同步）。导出 CSV 后可用微信/WPS 打开，或复制文本发给供应商询价。</div>';
    return html;
  }

  function buildListText() {
    var items = S.list.map(function (x) { var p = findProduct(x.id); return p ? { p: p, qty: x.qty || 1 } : null; }).filter(Boolean);
    var lines = ['瑞呈礼品 · 询价清单（' + new Date().toLocaleDateString() + '）', ''];
    var total = 0;
    items.forEach(function (it, i) {
      var p = it.p; total += p.price * it.qty;
      lines.push((i + 1) + '. ' + p.name + (p.spec ? '（' + p.spec.slice(0, 40) + '）' : ''));
      lines.push('   供应商：' + p.supplier + '｜参考价 ¥' + money(p.price) + (p.price2 ? ' / 代发 ¥' + money(p.price2) : '') + ' × ' + it.qty + ' = ¥' + money(p.price * it.qty));
    });
    lines.push('', '合计参考：¥' + money(total), '（价格为报价表参考价，最终以供应商报价为准）');
    return lines.join('\n');
  }
  function csvCell(v) { v = String(v == null ? '' : v).replace(/"/g, '""'); return '"' + v + '"'; }
  function listCSV() {
    var rows = [['序号', '产品名称', '供应商', '规格/配置', '型号', '条码', '参考单价', '价格口径', '数量', '小计']];
    S.list.map(function (x) { var p = findProduct(x.id); return p ? { p: p, qty: x.qty || 1 } : null; }).filter(Boolean).forEach(function (it, i) {
      var p = it.p;
      rows.push([i + 1, p.name, p.supplier, p.spec || '', p.model || '', p.barcode || '', p.price, p.priceLabel || '', it.qty, (p.price * it.qty).toFixed(2)]);
    });
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  /* ================= 视图：管理 ================= */
  function viewAdmin() {
    var html = '<div class="tabs">' +
      [['sync', '☁ 云端同步'], ['sup', '🏢 供应商管理'], ['prod', '🏷 产品管理'], ['sec', '🔐 安全']].map(function (t) {
        return '<button class="' + (S.adminTab === t[0] ? 'on' : '') + '" data-act="adminTab" data-tab="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>';
    if (S.adminTab === 'sync') html += adminSync();
    else if (S.adminTab === 'sup') html += adminSup();
    else if (S.adminTab === 'prod') html += adminProd();
    else html += adminSec();
    return html;
  }
  function ghCfg() { return store(K_GH) || { token: '', owner: 'RRR123RRRR', repo: 'caigou-system', branch: 'main', path: 'site/assets/data/' }; }
  function adminSync() {
    var g = ghCfg();
    return '<div class="card">' +
      '<div class="section-title" style="margin-top:0">数据概况</div>' +
      '<div class="kv">供应商 <b>' + S.suppliers.length + '</b> 家 · 产品报价 <b>' + S.products.length + '</b> 条 · 本地未上传改动 <b>' + (Object.keys(S.custom.suppliers).length + Object.keys(S.custom.products).length + (S.custom.delProducts || []).length + (S.custom.delSuppliers || []).length) + '</b> 处</div>' +
      '<div class="note-box mt8">在本页做的增删改只保存在当前浏览器。点下面「上传到云端」会写回 GitHub 仓库的 <code>site/assets/data/*.json</code>，约 1 分钟后所有手机/电脑打开都是最新数据，电脑关机也不影响。</div>' +
      '<div class="row mt14">' +
        '<button class="btn red" data-act="ghPush"' + (g.token ? '' : ' disabled') + '>☁ 上传到云端（GitHub）</button>' +
        '<button class="btn gold" data-act="exportAll">导出全部数据 JSON</button>' +
        '<button class="btn" data-act="importAll">导入 JSON</button>' +
        '<button class="btn" data-act="resetCustom">丢弃本地改动</button>' +
      '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="section-title" style="margin-top:0">GitHub 写入配置</div>' +
      '<div class="field"><label>Personal Access Token（Fine-grained，需该仓库 Contents 读写权限）</label><input id="ghToken" type="password" placeholder="github_pat_…" value="' + esc(g.token) + '"></div>' +
      '<div class="grid2"><div class="field"><label>Owner</label><input id="ghOwner" value="' + esc(g.owner) + '"></div><div class="field"><label>Repo</label><input id="ghRepo" value="' + esc(g.repo) + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>Branch</label><input id="ghBranch" value="' + esc(g.branch) + '"></div><div class="field"><label>数据目录</label><input id="ghPath" value="' + esc(g.path) + '"></div></div>' +
      '<button class="btn gold block" data-act="ghSave">保存配置</button>' +
      '<div class="note-box mt8">Token 只保存在本机浏览器 localStorage，不会上传到别处。<br>生成方法见 <code>docs/04_使用说明.md</code> 第 4 节（GitHub → Settings → Developer settings → Fine-grained tokens → 只勾选本仓库 Contents: Read and write）。</div>' +
    '</div>';
  }
  function adminSup() {
    return '<div class="row"><button class="btn red" data-act="supNew">+ 新增供应商</button><button class="btn gold" data-act="exportSup">导出供应商 JSON</button></div>' +
      '<div class="section-title">供应商列表<span class="count">' + S.suppliers.length + ' 家</span></div>' +
      S.suppliers.map(function (s) {
        return '<div class="card" style="padding:11px 13px"><div style="display:flex;align-items:center;gap:8px">' +
          '<div style="flex:1;min-width:0"><b>' + esc(s.name) + '</b><div style="font-size:12px;color:#94806f">' + esc(s.category || '') + (s.contact ? ' · ' + esc(s.contact) : '') + (s.phone ? ' · ' + esc(s.phone) : '') + ' · ' + (s.productCount || 0) + ' 条报价</div></div>' +
          '<button class="btn sm" data-act="supEdit" data-sid="' + esc(s.id) + '">编辑</button>' +
          '<button class="btn sm" data-act="supDel" data-sid="' + esc(s.id) + '">删除</button>' +
        '</div></div>';
      }).join('');
  }
  function adminProd() {
    var q = S.adminProdQ.trim().toLowerCase();
    var list = S.products.filter(function (p) {
      if (!q) return true;
      return (p.name + ' ' + p.supplier + ' ' + (p.model || '') + ' ' + (p.barcode || '')).toLowerCase().indexOf(q) >= 0;
    });
    var shown = list.slice(0, 30);
    return '<div class="row"><button class="btn red" data-act="prodNew">+ 新增产品</button><input id="adminProdQ" placeholder="搜产品名/型号/条码" value="' + esc(S.adminProdQ) + '" style="flex:1;min-width:140px;border:1px solid #ecdfc9;border-radius:999px;padding:8px 12px"></div>' +
      '<div class="list-head">匹配 <b>' + list.length + '</b> 条' + (list.length > shown.length ? '（仅显示前 30 条，请输入关键词缩小范围）' : '') + '</div>' +
      shown.map(function (p) {
        return '<div class="card" style="padding:11px 13px"><div style="display:flex;align-items:center;gap:8px">' +
          '<div style="flex:1;min-width:0"><b style="font-size:13.5px">' + esc(p.name) + '</b><div style="font-size:12px;color:#94806f">' + esc(p.supplier) + ' · ¥' + money(p.price) + ' · ' + esc(p.priceLabel || '') + (p.model ? ' · ' + esc(p.model) : '') + '</div></div>' +
          '<button class="btn sm" data-act="prodEdit" data-id="' + esc(p.id) + '">编辑</button>' +
          '<button class="btn sm" data-act="prodDel" data-id="' + esc(p.id) + '">删除</button>' +
        '</div></div>';
      }).join('');
  }
  function adminSec() {
    return '<div class="card">' +
      '<div class="section-title" style="margin-top:0">修改访问密码</div>' +
      '<div class="field"><label>新密码（至少 6 位）</label><input id="pwNew" type="password" autocomplete="new-password"></div>' +
      '<div class="field"><label>再输一次</label><input id="pwNew2" type="password" autocomplete="new-password"></div>' +
      '<button class="btn red block" data-act="pwChange">保存新密码</button>' +
      '<div class="note-box mt8">新密码先保存在本机；到「云端同步」点一次「上传到云端」后，所有设备都生效（会同时写入 <code>site/assets/data/config.json</code>）。</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="section-title" style="margin-top:0">登录状态</div>' +
      '<div class="kv">本设备已登录，有效期至 ' + (function () { var a = store(K_AUTH); return a ? new Date(a.exp).toLocaleString() : '—'; })() + '</div>' +
      '<button class="btn block mt8" data-act="logout">退出登录</button>' +
    '</div>';
  }

  /* ================= 主渲染 ================= */
  function parseRoute() {
    var h = (location.hash || '#/search').replace(/^#\/?/, '');
    var parts = h.split('?')[0].split('/');
    var r = parts[0] || 'search';
    if (['search', 'suppliers', 'products', 'orders', 'list', 'fav', 'admin'].indexOf(r) < 0) r = 'search';
    return r;
  }
  function render() {
    if (!S.loaded) return;
    var app = $('#app');
    var view, html = '';
    S.route = parseRoute();
    if (S.route === 'search') view = viewSearch();
    else if (S.route === 'suppliers') view = viewSuppliers();
    else if (S.route === 'products') view = viewProducts();
    else if (S.route === 'orders') view = viewOrders();
    else if (S.route === 'fav') view = viewFav();
    else if (S.route === 'list') view = viewList();
    else view = viewAdmin();
    app.innerHTML = '<div class="view">' + view + '</div>';
    $$('[data-nav]').forEach(function (a) {
      var on = a.getAttribute('data-nav') === S.route;
      if (a.parentNode.classList.contains('nav')) a.classList.toggle('active', on);
      if (a.parentNode.classList.contains('tabbar')) {
        a.classList.toggle('active', on || (S.route === 'admin' && false));
        // 清单数量角标
        var old = a.querySelector('.badge'); if (old) old.remove();
        if (a.getAttribute('data-nav') === 'list' && S.list.length) {
          var b = document.createElement('span'); b.className = 'badge'; b.textContent = S.list.length; a.appendChild(b);
        }
      }
    });
    // 搜索框焦点恢复
    var qEl = $('#q'); if (qEl && document.activeElement === document.body && S.q) { }
    restoreScrollAnchor();
  }
  var _keepFocus = null;
  function restoreScrollAnchor() {
    if (_keepFocus) {
      var el = document.getElementById(_keepFocus.id);
      if (el) {
        el.focus();
        try { el.setSelectionRange(_keepFocus.pos, _keepFocus.pos); } catch (e) { }
      }
      _keepFocus = null;
    }
  }
  function rerenderKeep(sel) {
    var el = document.querySelector(sel);
    if (el && el.tagName === 'INPUT') _keepFocus = { id: el.id, pos: el.selectionStart || el.value.length };
    render();
  }

  /* ================= 交互：全局事件委托 ================= */
  function openSheet(html) {
    $('#sheetRoot').innerHTML = '<div class="sheet-mask" data-act="closeMask"><div class="sheet" data-stop="1"><div class="sheet-handle"></div>' + html + '</div></div>';
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() { $('#sheetRoot').innerHTML = ''; document.body.style.overflow = ''; }

  function sheetSupInfo(name) {
    var s = S.supByName[name];
    if (!s) { toast('未找到该供应商档案'); return; }
    var cnt = s.productCount || 0;
    openSheet(
      '<h3>' + esc(s.name) + '</h3><div class="sub">' + esc(s.type || '供应商') + ' · ' + esc(s.category || '') + '</div>' +
      (s.contact ? line('联系人', esc(s.contact)) : '') +
      (s.phone ? line('电话', '<a href="tel:' + esc(s.phone) + '" style="color:#8c1c13;font-weight:700">' + esc(s.phone) + '</a> <button class="copy-inline" data-act="copyText" data-text="' + esc(s.phone) + '">复制</button>') : '') +
      (s.taxNo ? line('税号', '<span class="mono">' + esc(s.taxNo) + '</span> <button class="copy-inline" data-act="copyText" data-text="' + esc(s.taxNo) + '">复制</button>') : '') +
      (s.address ? line('地址', esc(s.address)) : '') +
      (s.bank ? line('开户行', esc(s.bank)) : '') +
      (s.account ? line('账号', '<span class="mono">' + esc(s.account) + '</span> <button class="copy-inline" data-act="copyText" data-text="' + esc(s.account) + '">复制</button>') : '') +
      (s.terms ? line('结算', esc(s.terms)) : '') +
      (s.taxType ? line('纳税人', esc(s.taxType)) : '') +
      (s.priceNote ? line('价格口径', esc(s.priceNote)) : '') +
      (s.note ? line('备注', esc(s.note)) : '') +
      (!s.contact && !s.phone ? '<div class="note-box mt8">该供应商联系方式待补充，可点下方「编辑」补录。</div>' : '') +
      '<div class="row-btns">' +
        (s.phone ? '<a class="btn red" style="flex:1;justify-content:center" href="tel:' + esc(s.phone) + '">📞 拨打电话</a>' : '') +
        (cnt ? '<button class="btn gold" style="flex:1;justify-content:center" data-act="supProducts" data-sup="' + esc(s.name) + '">看 ' + cnt + ' 条报价</button>' : '') +
        '<button class="btn" data-act="supEdit" data-sid="' + esc(s.id) + '">编辑</button>' +
      '</div>'
    );
  }
  function line(k, vHtml) { return '<div class="info-line"><span class="k">' + k + '</span><span class="v">' + vHtml + '</span></div>'; }

  function sheetProduct(id) {
    var p = findProduct(id); if (!p) return;
    var s = S.supByName[p.supplier] || {};
    openSheet(
      '<h3 style="font-size:16px">' + esc(p.name) + '</h3><div class="sub">' + esc(p.supplier) + ' · ' + esc(p.category || '') + '</div>' +
      line('采购价', '<b style="color:#8c1c13;font-size:18px">¥' + money(p.price) + '</b> <span style="color:#94806f;font-size:12px">' + esc(p.priceLabel || '') + '</span>') +
      (p.price2 ? line('第二价', '¥' + money(p.price2) + ' <span style="color:#94806f;font-size:12px">' + esc(p.price2Label || '') + '</span>') : '') +
      (p.retail ? line('零售参考', '¥' + money(p.retail)) : '') +
      (p.brand ? line('品牌', esc(p.brand)) : '') +
      (p.model ? line('型号/货号', esc(p.model)) : '') +
      (p.spec ? line('规格/配置', esc(p.spec)) : '') +
      (p.barcode ? line('条码', '<span class="mono">' + esc(p.barcode) + '</span> <button class="copy-inline" data-act="copyText" data-text="' + esc(p.barcode) + '">复制</button>') : '') +
      (p.note ? line('说明', esc(p.note)) : '') +
      (p.link ? line('商品链接', '<a href="' + esc(p.link) + '" target="_blank" rel="noopener" style="color:#8c1c13;word-break:break-all">打开链接 ↗</a>') : '') +
      (function () {
        var recs = S.ordersByName[orderKey(p.name)] || [];
        if (!recs.length) return '';
        return '<div class="info-line" style="display:block"><div style="color:#94806f;font-size:12px;margin-bottom:4px">实际采购记录（订单台账，' + recs.length + ' 笔）</div>' +
          recs.slice(0, 6).map(function (o) {
            return '<div style="font-size:12.5px;padding:3px 0;color:#5b443c">' + esc(o.date || '') + ' · ' + esc(o.customer || '') + ' · <b style="color:#8c1c13">¥' + money(o.price) + '</b> × ' + money(o.qty) +
              (o.supplier ? ' · ' + esc(o.supplier) : '') + '</div>';
          }).join('') + '</div>';
      })() +
      '<div class="info-line"><span class="k">供应商</span><span class="v">' + esc(s.name || p.supplier) + (s.contact ? ' · ' + esc(s.contact) : '') + (s.phone ? ' · <a href="tel:' + esc(s.phone) + '" style="color:#8c1c13;font-weight:700">' + esc(s.phone) + '</a>' : '') + '</span></div>' +
      '<div class="row-btns">' +
        (s.phone ? '<a class="btn red" style="flex:1;justify-content:center" href="tel:' + esc(s.phone) + '">📞 联系供应商</a>' : '<button class="btn gold" style="flex:1;justify-content:center" data-act="sup" data-sup="' + esc(p.supplier) + '">供应商资料</button>') +
        '<button class="btn" data-act="listFromSheet" data-id="' + esc(p.id) + '">+ 询价</button>' +
        '<button class="btn" data-act="closeSheet">关闭</button>' +
      '</div>'
    );
  }

  function findOrder(id) { for (var i = 0; i < S.orders.length; i++) if (S.orders[i].id === id) return S.orders[i]; return null; }
  function sheetOrder(id) {
    var o = findOrder(id); if (!o) return;
    var sup = o.supplier ? (S.supByName[o.supplier] || { name: o.supplier }) : null;
    openSheet(
      '<h3 style="font-size:16px">' + esc(o.product) + '</h3>' +
      '<div class="sub">' + esc(o.customer || '') + ' · 订单号 ' + esc(o.orderNo || '—') + ' · ' + esc(o.date || '') + '</div>' +
      line('采购单价', '<b style="color:#8c1c13;font-size:18px">¥' + money(o.price) + '</b> <span style="color:#94806f;font-size:12px">实际成交</span>') +
      (o.qty != null ? line('数量', money(o.qty)) : '') +
      (o.amount != null ? line('采购金额', '¥' + money(o.amount)) : '') +
      (o.freight ? line('运费', '¥' + money(o.freight)) : '') +
      (o.extra ? line('附加杂费', '¥' + money(o.extra)) : '') +
      (o.totalCost != null ? line('整单总成本', '¥' + money(o.totalCost)) : '') +
      line('供货商', sup ? esc(sup.name) + (sup.phone ? ' · <a href="tel:' + esc(sup.phone) + '" style="color:#8c1c13;font-weight:700">' + esc(sup.phone) + '</a>' : ' <span style="color:#94806f;font-size:12px">（联系方式待补充）</span>') : '<span style="color:#94806f">台账未填写供货商</span>') +
      (o.salePrice != null ? line('销售单价', '¥' + money(o.salePrice) + (o.saleAmount != null ? '（销售额 ¥' + money(o.saleAmount) + '）' : '')) : '') +
      ((o.saleAmount != null && o.totalCost != null) ? line('订单毛利', '<b style="color:#2f7d4f">¥' + money(o.saleAmount - o.totalCost) + '</b>') : '') +
      (o.delivery ? line('配送进度', esc(o.delivery)) : '') +
      '<div class="row-btns">' +
        (sup && sup.phone ? '<a class="btn red" style="flex:1;justify-content:center" href="tel:' + esc(sup.phone) + '">📞 联系供货商</a>' : '') +
        '<button class="btn gold" style="flex:1;justify-content:center" data-act="orderToProd" data-pname="' + esc(o.product) + '">查同类报价</button>' +
        '<button class="btn" data-act="closeSheet">关闭</button>' +
      '</div>'
    );
  }

  function sheetSupEdit(sid) {
    var s = sid ? S.suppliers.filter(function (x) { return x.id === sid; })[0] : null;
    var v = s || { id: '', name: '', short: '', type: '供应商', category: '', contact: '', phone: '', taxNo: '', address: '', bank: '', account: '', terms: '', taxType: '', priceNote: '', note: '', src: '' };
    openSheet(
      '<h3>' + (s ? '编辑供应商' : '新增供应商') + '</h3>' +
      '<div class="sub">留空的字段在页面显示为「待补充」</div>' +
      '<div class="field"><label>公司/品牌名称 *</label><input id="f_name" value="' + esc(v.name) + '"></div>' +
      '<div class="grid2"><div class="field"><label>简称</label><input id="f_short" value="' + esc(v.short) + '"></div><div class="field"><label>类型</label><input id="f_type" value="' + esc(v.type) + '" placeholder="品牌方/厂家/贸易商"></div></div>' +
      '<div class="field"><label>主营品类</label><input id="f_category" value="' + esc(v.category) + '"></div>' +
      '<div class="grid2"><div class="field"><label>联系人</label><input id="f_contact" value="' + esc(v.contact) + '"></div><div class="field"><label>联系电话</label><input id="f_phone" value="' + esc(v.phone) + '" inputmode="tel"></div></div>' +
      '<div class="field"><label>税号（统一社会信用代码）</label><input id="f_taxNo" value="' + esc(v.taxNo) + '"></div>' +
      '<div class="field"><label>地址</label><input id="f_address" value="' + esc(v.address) + '"></div>' +
      '<div class="grid2"><div class="field"><label>开户行</label><input id="f_bank" value="' + esc(v.bank) + '"></div><div class="field"><label>银行账号</label><input id="f_account" value="' + esc(v.account) + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>结算/付款条件</label><input id="f_terms" value="' + esc(v.terms) + '" placeholder="月结30天/货到付款"></div><div class="field"><label>纳税人类型</label><input id="f_taxType" value="' + esc(v.taxType) + '" placeholder="一般纳税人/小规模"></div></div>' +
      '<div class="field"><label>价格口径说明</label><input id="f_priceNote" value="' + esc(v.priceNote) + '"></div>' +
      '<div class="field"><label>备注</label><textarea id="f_note" rows="2">' + esc(v.note) + '</textarea></div>' +
      '<div class="row-btns"><button class="btn red" style="flex:1;justify-content:center" data-act="supSave" data-sid="' + esc(sid || '') + '">保存</button><button class="btn" data-act="closeSheet">取消</button></div>'
    );
  }

  function sheetProdEdit(pid) {
    var p = pid ? findProduct(pid) : null;
    var v = p || { id: '', name: '', supplier: S.suppliers[0] ? S.suppliers[0].name : '', category: '', brand: '', model: '', spec: '', barcode: '', price: '', priceLabel: '采购价', retail: '', link: '', note: '' };
    openSheet(
      '<h3>' + (p ? '编辑产品' : '新增产品') + '</h3>' +
      '<div class="field"><label>产品名称 *</label><input id="p_name" value="' + esc(v.name) + '"></div>' +
      '<div class="grid2"><div class="field"><label>供应商</label><select id="p_supplier">' + S.suppliers.map(function (s) { return '<option' + (s.name === v.supplier ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>品类</label><input id="p_category" value="' + esc(v.category) + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>采购价 *</label><input id="p_price" type="number" step="0.01" inputmode="decimal" value="' + esc(v.price) + '"></div><div class="field"><label>价格口径</label><input id="p_priceLabel" value="' + esc(v.priceLabel) + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>品牌</label><input id="p_brand" value="' + esc(v.brand) + '"></div><div class="field"><label>型号/货号</label><input id="p_model" value="' + esc(v.model) + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>规格/配置</label><input id="p_spec" value="' + esc(v.spec) + '"></div><div class="field"><label>条码</label><input id="p_barcode" value="' + esc(v.barcode) + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>零售参考价</label><input id="p_retail" type="number" step="0.01" value="' + esc(v.retail || '') + '"></div><div class="field"><label>商品链接</label><input id="p_link" value="' + esc(v.link || '') + '"></div></div>' +
      '<div class="field"><label>备注/卖点</label><textarea id="p_note" rows="2">' + esc(v.note || '') + '</textarea></div>' +
      '<div class="row-btns"><button class="btn red" style="flex:1;justify-content:center" data-act="prodSave" data-id="' + esc(pid || '') + '">保存</button><button class="btn" data-act="closeSheet">取消</button></div>'
    );
  }

  function sheetListOutput() {
    openSheet('<h3>询价文本</h3><div class="sub">可直接复制发微信 / 企业微信</div>' +
      '<textarea class="out" id="listOut" readonly>' + esc(buildListText()) + '</textarea>' +
      '<div class="row-btns"><button class="btn red" style="flex:1;justify-content:center" data-act="copyListOut">复制全部</button><button class="btn" data-act="closeSheet">关闭</button></div>');
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'application/json;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ================= GitHub 写入 ================= */
  function ghGetSha(g, file) {
    var url = 'https://api.github.com/repos/' + g.owner + '/' + g.repo + '/contents/' + g.path + file + '?ref=' + encodeURIComponent(g.branch) + '&t=' + Date.now();
    return fetch(url, { headers: { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.sha ? j.sha : null; })
      .catch(function () { return null; });
  }
  function ghPut(g, file, content, msg) {
    return ghGetSha(g, file).then(function (sha) {
      var body = { message: msg, branch: g.branch, content: b64(content) };
      if (sha) body.sha = sha;
      return fetch('https://api.github.com/repos/' + g.owner + '/' + g.repo + '/contents/' + g.path + file, {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(file + ' 上传失败 HTTP ' + r.status + ' ' + t.slice(0, 120)); });
        return r.json();
      });
    });
  }
  function ghPush() {
    var g = ghCfg();
    if (!g.token) { toast('请先填写并保存 GitHub Token'); return; }
    toast('正在上传到 GitHub…', 4000);
    var msg = 'data: 更新采购数据（' + new Date().toLocaleString() + '）';
    var pwHash = store(K_PW) || S.config.pwHash || '';
    ghPut(g, 'products.json', JSON.stringify(S.products), msg)
      .then(function () { return ghPut(g, 'suppliers.json', JSON.stringify(S.suppliers, null, 1), msg); })
      .then(function () { return ghPut(g, 'config.json', JSON.stringify({ pwHash: pwHash }, null, 1), msg); })
      .then(function () {
        // 已写入仓库 → 清掉本地覆盖，避免重复叠加
        S.custom = { suppliers: {}, products: {}, delSuppliers: [], delProducts: [] }; store(K_CUSTOM, S.custom);
        S.config.pwHash = pwHash;
        toast('已上传成功，约 1 分钟后各设备生效', 3500);
        render();
      })
      .catch(function (e) { alert('上传失败：' + e.message + '\n请检查 Token 权限（需 Contents: Read and write）与仓库名。'); });
  }

  /* ================= 事件处理 ================= */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'stop') return; // 让 tel: 链接正常跳转
    if (act === 'closeMask') { if (ev.target === t) closeSheet(); return; }
    if (act === 'closeSheet') { closeSheet(); return; }
    var card = t.closest('.card');
    var pid = t.getAttribute('data-id') || (card ? card.getAttribute('data-id') : null);

    if (act === 'goOrders') { location.hash = '#/orders'; return; }
    if (act === 'moreOrd') { S.ordN++; render(); return; }
    if (act === 'ordOnlySup') { S.ordOnlySup = !S.ordOnlySup; S.ordN = 1; render(); return; }
    if (act === 'copyOrder') {
      var oc = t.closest('.ocard'); var oo = oc ? findOrder(oc.getAttribute('data-oid')) : null;
      if (oo) copyText([oo.product, oo.customer, oo.date, '单号 ' + (oo.orderNo || ''), '¥' + money(oo.price) + ' × ' + money(oo.qty), oo.supplier ? '供货 ' + oo.supplier : ''].filter(Boolean).join(' | '));
      return;
    }
    if (act === 'orderToProd') {
      var nm = t.getAttribute('data-pname') || '';
      S.show = { sup: '', category: '' }; S.pageN = 1; S.sort = 'default'; S.prodQ = nm;
      if (!filteredProducts().length) S.prodQ = nm.slice(0, 2);
      closeSheet();
      if (S.route !== 'products') location.hash = '#/products'; else render();
      scrollTo(0, 0); return;
    }
    if (act === 'kw') { S.q = t.getAttribute('data-kw'); S.showN = PAGE_SIZE; if (S.route !== 'search') location.hash = '#/search'; else { render(); scrollTo(0, 0); } return; }
    if (act === 'more') { S.showN += PAGE_SIZE; render(); return; }
    if (act === 'moreProd') { S.pageN++; render(); return; }
    if (act === 'resetFilter') { S.show = { sup: '', category: '' }; S.prodQ = ''; S.pageN = 1; render(); return; }
    if (act === 'copy') { var p = findProduct(pid); if (p) copyText([p.name, p.supplier, '¥' + money(p.price) + '（' + (p.priceLabel || '') + '）', p.spec, p.barcode].filter(Boolean).join(' | ')); return; }
    if (act === 'copyText') { copyText(t.getAttribute('data-text')); return; }
    if (act === 'fav') {
      var i = S.fav.indexOf(pid);
      if (i >= 0) S.fav.splice(i, 1); else S.fav.push(pid);
      store(K_FAV, S.fav); render(); toast(i >= 0 ? '已取消收藏' : '已收藏'); return;
    }
    if (act === 'list' || act === 'listFromSheet') {
      var idx = -1; S.list.forEach(function (x, k) { if (x.id === pid) idx = k; });
      if (idx >= 0) { S.list.splice(idx, 1); toast('已移出询价清单'); } else { S.list.push({ id: pid, qty: 1 }); toast('已加入询价清单'); }
      store(K_LIST, S.list);
      if (act === 'listFromSheet') closeSheet();
      render(); return;
    }
    if (act === 'sup') { sheetSupInfo(t.getAttribute('data-sup')); return; }
    if (act === 'supProducts') {
      closeSheet();
      S.show = { sup: t.getAttribute('data-sup'), category: '' }; S.prodQ = ''; S.pageN = 1; S.sort = 'default';
      if (S.route !== 'products') location.hash = '#/products'; else render();
      scrollTo(0, 0); return;
    }
    if (act === 'catProducts') {
      S.show = { sup: '', category: t.getAttribute('data-cat') }; S.prodQ = ''; S.pageN = 1;
      if (S.route !== 'products') location.hash = '#/products'; else render();
      scrollTo(0, 0); return;
    }
    if (act === 'supEdit') { sheetSupEdit(t.getAttribute('data-sid') || ''); return; }
    if (act === 'prodEdit') { sheetProdEdit(t.getAttribute('data-id')); return; }
    if (act === 'supNew') { sheetSupEdit(''); return; }
    if (act === 'prodNew') { sheetProdEdit(''); return; }

    if (act === 'supSave') {
      var sid = t.getAttribute('data-sid');
      var name = $('#f_name').value.trim(); if (!name) { toast('请填写供应商名称'); return; }
      var old = sid ? S.suppliers.filter(function (x) { return x.id === sid; })[0] : null;
      var obj = {
        id: sid || ('C' + Date.now().toString(36).toUpperCase()),
        name: name, short: $('#f_short').value.trim() || name.slice(0, 6), type: $('#f_type').value.trim() || '供应商',
        category: $('#f_category').value.trim(), contact: $('#f_contact').value.trim(), phone: $('#f_phone').value.trim(),
        taxNo: $('#f_taxNo').value.trim(), address: $('#f_address').value.trim(), bank: $('#f_bank').value.trim(),
        account: $('#f_account').value.trim(), terms: $('#f_terms').value.trim(), taxType: $('#f_taxType').value.trim(),
        priceNote: $('#f_priceNote').value.trim(), note: $('#f_note').value.trim(),
        productCount: old ? old.productCount : 0, productCategories: old ? old.productCategories : [], src: old ? old.src : '管理后台新增'
      };
      S.custom.suppliers[obj.id] = obj;
      // 如果改的是报价表供应商名称，产品归属也要跟着改
      if (old && old.name && old.name !== obj.name) {
        S.products.forEach(function (p) { if (p.supplier === old.name) { var np = JSON.parse(JSON.stringify(p)); np.supplier = obj.name; S.custom.products[np.id] = np; } });
      }
      store(K_CUSTOM, S.custom); rebuild(); closeSheet(); render(); toast('供应商已保存（本机，记得上传云端）'); return;
    }
    if (act === 'supDel') {
      var ssid = t.getAttribute('data-sid');
      if (!confirm('确定删除该供应商档案？（不影响其产品报价）')) return;
      if (S.custom.suppliers[ssid]) delete S.custom.suppliers[ssid];
      if (S.baseSuppliers.some(function (x) { return x.id === ssid; }) && S.custom.delSuppliers.indexOf(ssid) < 0) S.custom.delSuppliers.push(ssid);
      store(K_CUSTOM, S.custom); rebuild(); render(); toast('已删除'); return;
    }
    if (act === 'prodSave') {
      var oldId = t.getAttribute('data-id');
      var pname = $('#p_name').value.trim(), pprice = parseFloat($('#p_price').value);
      if (!pname) { toast('请填写产品名称'); return; }
      if (!(pprice > 0)) { toast('请填写正确的采购价'); return; }
      var oldP = oldId ? findProduct(oldId) : null;
      var np = {
        id: oldId || ('CP' + Date.now().toString(36).toUpperCase()),
        supplier: $('#p_supplier').value, category: $('#p_category').value.trim() || '未分类', name: pname,
        brand: $('#p_brand').value.trim(), model: $('#p_model').value.trim(), spec: $('#p_spec').value.trim(),
        barcode: $('#p_barcode').value.trim(), price: pprice, priceLabel: $('#p_priceLabel').value.trim() || '采购价',
        unit: oldP ? (oldP.unit || '') : '', link: $('#p_link').value.trim(), note: $('#p_note').value.trim()
      };
      var retail = parseFloat($('#p_retail').value); if (retail > 0) np.retail = retail;
      if (oldP && oldP.price2) { np.price2 = oldP.price2; np.price2Label = oldP.price2Label; }
      S.custom.products[np.id] = np; store(K_CUSTOM, S.custom); rebuild(); closeSheet(); render(); toast('产品已保存（本机，记得上传云端）'); return;
    }
    if (act === 'prodDel') {
      var did = t.getAttribute('data-id');
      if (!confirm('确定删除这条报价？')) return;
      if (S.custom.products[did]) delete S.custom.products[did];
      if (S.baseProducts.some(function (x) { return x.id === did; }) && S.custom.delProducts.indexOf(did) < 0) S.custom.delProducts.push(did);
      store(K_CUSTOM, S.custom); rebuild(); render(); toast('已删除'); return;
    }
    if (act === 'qtyPlus' || act === 'qtyMinus') {
      var row = t.closest('.litem'); var id = row.getAttribute('data-id');
      S.list.forEach(function (x) { if (x.id === id) { x.qty = Math.max(1, (x.qty || 1) + (act === 'qtyPlus' ? 1 : -1)); } });
      store(K_LIST, S.list); render(); return;
    }
    if (act === 'genList') { sheetListOutput(); return; }
    if (act === 'copyListOut') { copyText(buildListText()); return; }
    if (act === 'csvList') { download('瑞呈询价清单_' + new Date().toISOString().slice(0, 10) + '.csv', listCSV(), 'text/csv;charset=utf-8'); return; }
    if (act === 'clearList') { if (!confirm('清空询价清单？')) return; S.list = []; store(K_LIST, S.list); render(); return; }

    if (act === 'adminTab') { S.adminTab = t.getAttribute('data-tab'); render(); return; }
    if (act === 'ghSave') {
      var g = ghCfg();
      g.token = $('#ghToken').value.trim(); g.owner = $('#ghOwner').value.trim(); g.repo = $('#ghRepo').value.trim(); g.branch = $('#ghBranch').value.trim() || 'main'; g.path = $('#ghPath').value.trim() || 'site/assets/data/';
      if (g.path.slice(-1) !== '/') g.path += '/';
      store(K_GH, g); toast('GitHub 配置已保存'); render(); return;
    }
    if (act === 'ghPush') { ghPush(); return; }
    if (act === 'exportAll') { download('ruicheng-data_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ suppliers: S.suppliers, products: S.products, custom: S.custom }, null, 1)); toast('已导出'); return; }
    if (act === 'exportSup') { download('suppliers.json', JSON.stringify(S.suppliers, null, 1)); return; }
    if (act === 'importAll') {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        var fr = new FileReader();
        fr.onload = function () {
          try {
            var j = JSON.parse(fr.result);
            if (j.custom) { S.custom = j.custom; }
            else if (j.suppliers || j.products) {
              (j.suppliers || []).forEach(function (s) { S.custom.suppliers[s.id] = s; });
              (j.products || []).forEach(function (p) { S.custom.products[p.id] = p; });
            } else { toast('文件格式不正确'); return; }
            store(K_CUSTOM, S.custom); rebuild(); render(); toast('已导入到本机，记得上传云端');
          } catch (e) { toast('JSON 解析失败：' + e.message); }
        };
        fr.readAsText(f);
      };
      inp.click(); return;
    }
    if (act === 'resetCustom') { if (!confirm('丢弃本机未上传的增删改？')) return; S.custom = { suppliers: {}, products: {}, delSuppliers: [], delProducts: [] }; store(K_CUSTOM, S.custom); rebuild(); render(); toast('已恢复为云端数据'); return; }
    if (act === 'pwChange') {
      var a1 = $('#pwNew').value, a2 = $('#pwNew2').value;
      if (a1.length < 6) { toast('密码至少 6 位'); return; }
      if (a1 !== a2) { toast('两次输入不一致'); return; }
      store(K_PW, sha256Hex(a1)); toast('新密码已生效（本机），请到「云端同步」上传');
      render(); return;
    }
    if (act === 'logout') { localStorage.removeItem(K_AUTH); S.authed = false; showGate(true); return; }
  });

  // 输入事件
  document.addEventListener('input', function (ev) {
    var el = ev.target, id = el.id;
    if (id === 'q') {
      S.q = el.value; S.showN = PAGE_SIZE;
      $('#qClear').classList.toggle('hide', !S.q);
      clearTimeout(window._qt);
      window._qt = setTimeout(function () {
        // 不整页重绘筛选栏，只重绘结果区：简化处理 → 保存光标后重绘
        _keepFocus = { id: 'q', pos: el.selectionStart || el.value.length };
        render();
      }, 260);
      return;
    }
    if (id === 'supQ') { S.supQ = el.value; clearTimeout(window._st); window._st = setTimeout(function () { _keepFocus = { id: 'supQ', pos: el.selectionStart }; render(); }, 220); return; }
    if (id === 'prodQ') { S.prodQ = el.value; S.pageN = 1; clearTimeout(window._pt); window._pt = setTimeout(function () { _keepFocus = { id: 'prodQ', pos: el.selectionStart }; render(); }, 220); return; }
    if (id === 'ordQ') { S.ordQ = el.value; S.ordN = 1; clearTimeout(window._ot); window._ot = setTimeout(function () { _keepFocus = { id: 'ordQ', pos: el.selectionStart }; render(); }, 220); return; }
    if (id === 'adminProdQ') { S.adminProdQ = el.value; clearTimeout(window._at); window._at = setTimeout(function () { _keepFocus = { id: 'adminProdQ', pos: el.selectionStart }; render(); }, 220); return; }
    if (el.getAttribute('data-act') === 'qtyInput') {
      var row = el.closest('.litem'); var pid2 = row.getAttribute('data-id'); var v = Math.max(1, parseInt(el.value, 10) || 1);
      S.list.forEach(function (x) { if (x.id === pid2) x.qty = v; });
      store(K_LIST, S.list); return;
    }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target, id = el.id;
    if (id === 'fSup') { S.show.sup = el.value; S.show.category = ''; S.pageN = 1; render(); }
    if (id === 'fCat') { S.show.category = el.value; S.pageN = 1; render(); }
    if (id === 'fSort') { S.sort = el.value; render(); }
    if (id === 'ordMonth') { S.ordMonth = el.value; S.ordN = 1; render(); }
    if (id === 'ordSort') { S.ordSort = el.value; render(); }
    if (el.getAttribute('data-act') === 'qtyInput') { render(); }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeSheet();
    if (ev.key === 'Enter' && ev.target.id === 'q') { ev.preventDefault(); S.showN = PAGE_SIZE; _keepFocus = null; render(); ev.target.blur(); }
  });
  // 卡片点击 → 产品详情（避开按钮/链接）
  document.addEventListener('click', function (ev) {
    if (ev.target.closest('[data-act]') || ev.target.closest('a')) return;
    var card = ev.target.closest('.pcard');
    if (!card) return;
    var oid = card.getAttribute('data-oid');
    if (oid) { S.recentOrder = oid; sheetOrder(oid); return; }
    var id = card.getAttribute('data-id'); if (!id) return;
    S.recent = [id].concat(S.recent.filter(function (x) { return x !== id; })).slice(0, 6); store(K_RECENT, S.recent);
    sheetProduct(id);
  });

  window.addEventListener('hashchange', function () {
    S.showN = PAGE_SIZE; S.pageN = 1;
    render(); scrollTo(0, 0);
  });
  $('#btnAdmin').addEventListener('click', function () { location.hash = '#/admin'; });

  /* ================= 启动 ================= */
  initGate();
  loadAll().then(function () {
    if (!checkAuth()) showGate(true);
    render();
  }).catch(function (e) {
    $('#app').innerHTML = '<div class="empty"><span class="big">⚠️</span>数据加载失败：' + esc(e.message) +
      '<br><br>请通过网址访问（不要在本地双击 index.html 打开）。<br>本地预览可运行：<code>python -m http.server 8080</code> 后打开 http://localhost:8080</div>';
  });
})();
