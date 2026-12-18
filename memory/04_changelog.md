# 04 · 变更日志

- 2026-12-18 · 初始化项目 `D:\gpt\caigou`；写 `scripts/probe_xlsx.py`、`head_xlsx.py`、`scan_docs.py` 巡检本机报价表与合同。
- 2026-12-18 · 写 `extract_products.py`（calamine + 表头识别 + 列映射 + 清洗去重）→ 4,916 条报价写入 `data/products.json`、`site/assets/data/products.json`。
- 2026-12-18 · 写 `build_suppliers.py` → 16 家供应商 `suppliers.json` + `meta.json`。
- 2026-12-18 · 建前端：`site/index.html`、`assets/css/style.css`（综红+金）、`assets/js/app.js`（搜索/供应商/价格库/清单/收藏/管理/登录/GitHub 同步）、`manifest`、`favicon`、`robots.txt`、`404.html`；默认密码 `ruicheng2026`（哈希写入 `config.json`）。
- 2026-12-18 · 本地浏览器验证：登录、搜索「保温杯 372 条」「四件套 富安娜 65 条」、供应商搜「毛巾」命中晋州贝恒、价格库按 ZGA 筛选 214 条、加清单生成询价文本、管理后台新增供应商/产品；桌面 1280 + 手机 390 截图检查通过。
- 2026-12-18 · 修 mobile 双清除按钮（隐藏原生 search cancel）、数据日期折行、搜索页供应商卡隐藏「编辑」、清理 `_x005f` 残留与 DISPIMG 伪条码。
- 2026-12-18 · 建仓库 `RRR123RRRR/caigou-system`，Actions 部署 `site/` 到 Pages。
- 2026-12-18 · 追加订单台账：写 `scripts/extract_orders.py` 解析《瑞呈订单台账系统1218.xlsx》→ 209 条实采明细（88 单）写入 `orders.json` + `orders_stats.json`；`build_suppliers.py` 并入 18 家实采供货商（供应商 16 → 31 家）；前端新增 `#/orders` 订单台账页（统计卡 2×2 自适应、搜索/月份/排序/只看有供应商、订单详情弹层）、首页入口卡与统计、产品详情「实际采购记录」、桌面导航与手机 6 Tab；`meta.json` 增加订单数/成本/销售额/毛利。
- 2026-12-18 · 视觉复查：订单统计卡在 390px 下溢出 → 改 `.stats.grid4` 网格（≤560px 2×2）；无单价行显示「未填单价」；供应商卡加「实采 N 笔」标签。
