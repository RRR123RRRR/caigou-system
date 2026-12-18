# 04 · 变更日志

- 2026-12-18 · 初始化项目 `D:\gpt\caigou`；写 `scripts/probe_xlsx.py`、`head_xlsx.py`、`scan_docs.py` 巡检本机报价表与合同。
- 2026-12-18 · 写 `extract_products.py`（calamine + 表头识别 + 列映射 + 清洗去重）→ 4,916 条报价写入 `data/products.json`、`site/assets/data/products.json`。
- 2026-12-18 · 写 `build_suppliers.py` → 16 家供应商 `suppliers.json` + `meta.json`。
- 2026-12-18 · 建前端：`site/index.html`、`assets/css/style.css`（综红+金）、`assets/js/app.js`（搜索/供应商/价格库/清单/收藏/管理/登录/GitHub 同步）、`manifest`、`favicon`、`robots.txt`、`404.html`；默认密码 `ruicheng2026`（哈希写入 `config.json`）。
- 2026-12-18 · 本地浏览器验证：登录、搜索「保温杯 372 条」「四件套 富安娜 65 条」、供应商搜「毛巾」命中晋州贝恒、价格库按 ZGA 筛选 214 条、加清单生成询价文本、管理后台新增供应商/产品；桌面 1280 + 手机 390 截图检查通过。
- 2026-12-18 · 修 mobile 双清除按钮（隐藏原生 search cancel）、数据日期折行、搜索页供应商卡隐藏「编辑」、清理 `_x005f` 残留与 DISPIMG 伪条码。
- 2026-12-18 · 建仓库 `RRR123RRRR/caigou-system`，Actions 部署 `site/` 到 Pages。
