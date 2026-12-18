# 瑞呈采购系统（深圳市瑞呈礼品有限公司）

> 采购比价 + 供应商档案查询，手机/电脑/微信都能打开，**电脑关机也能用**（纯静态站，托管在 GitHub Pages）。

- 线上地址：https://rrr123rrrr.github.io/caigou-system/
- 默认访问密码：`ruicheng2026`（登录后可在「管理 → 安全」修改，改完再到「云端同步」上传）
- 数据规模：**31 家供应商 · 4,916 条报价 · 88 单 / 209 条实际采购订单**（2026-12-18 从本机报价表与《瑞呈订单台账系统1218.xlsx》抽取）

---

## 1. 功能一览

| 功能 | 说明 |
|---|---|
| 首页搜索 | 输入任意词（产品名 / 品牌 / 条码 / 型号 / 品类，如「保温杯」「四件套 富安娜」）→ 立即出 **采购价 + 价格口径 + 供应商 + 电话** |
| 供应商库 | 16 家供应商档案：公司/品牌、联系人、电话（可直接拨号）、税号（一键复制）、地址、开户行/账号、结算方式、价格口径、备注 |
| 订单台账 | 《瑞呈订单台账系统》实际采购订单 209 条（88 单）：真实成交采购单价、数量、运费、客户、供货商、销售额/毛利、配送进度；按月份/关键词筛选，点卡片看整单成本 |
| 价格库 | 4,916 条报价，可按供应商 / 品类 / 价格排序筛选，支持搜索与分页加载 |
| 询价清单 | 把产品「+ 询价」，改数量，一键生成询价文本（发微信）或导出 CSV |
| 常用收藏 | 星标常查产品，存在本机浏览器 |
| 管理后台 | 新增/编辑/删除供应商与产品；导出/导入 JSON；填 GitHub Token 后一键「上传到云端」，所有设备同步 |
| 访问密码 | 前端口令门（SHA-256 哈希存 `assets/data/config.json`），30 天免登录；`robots.txt` 已禁止收录 |

多端适配：微信内置浏览器、iPhone Safari、Android Chrome、桌面浏览器；手机端底部 Tab 导航，桌面端顶部胶囊导航。

## 2. 目录结构（仓库分类）

```
caigou-system/
├─ site/                         ← 唯一线上交付物（GitHub Pages 发布目录）
│  ├─ index.html                 单页应用外壳
│  ├─ 404.html  robots.txt  manifest.webmanifest
│  └─ assets/
│     ├─ css/style.css           综红 + 金 主题
│     ├─ js/app.js               全部前端逻辑（零依赖原生 JS）
│     ├─ img/logo.jpg favicon.png  品牌 Logo
│     └─ data/                   ★ 数据（改这里 = 改线上内容）
│        ├─ products.json        4,916 条报价
│        ├─ suppliers.json       31 家供应商档案（含实采供应商）
│        ├─ orders.json          209 条实际采购订单（订单台账）
│        ├─ meta.json            站点元信息（统计数字、更新日期）
│        └─ config.json          访问密码哈希
├─ scripts/                      ← 数据抽取脚本（本机跑，结果写入 site/assets/data/）
│  ├─ extract_products.py        Excel 报价表 → products.json
│  ├─ build_suppliers.py         供应商档案 → suppliers.json / meta.json
│  ├─ extract_orders.py          《瑞呈订单台账系统1218.xlsx》→ orders.json / orders_stats.json
│  ├─ probe_xlsx.py  head_xlsx.py  scan_docs.py   巡检/取数辅助
├─ data/                         脚本中间产物（products.json 等，与 site 内同步）
├─ docs/                         需求、数据来源、部署运维、使用说明
├─ memory/                       长期记忆、决策日志、变更日志
├─ github/                       开源项目选型记录
├─ .github/workflows/pages.yml   push 后自动发布 site/ 到 Pages
├─ AI_RULES.md  HANDOFF.md       给其他大模型的接力说明
```

## 3. 本地预览

```bash
cd D:/gpt/caigou
python -m http.server 8777 --directory site
# 浏览器打开 http://localhost:8777/
```

（不要直接双击 `site/index.html`，`file://` 下无法 fetch JSON。）

## 4. 更新数据

**方式 A（推荐，手机也能做）**：打开线上站 → ⚙ 管理 → 新增/编辑供应商或产品 → 「云端同步」填一次 GitHub Token → 点「上传到云端」→ 约 1 分钟全网生效。

**方式 B（有 Excel 报价表更新）**：把新报价表放到 `采购成本表/12月` 目录（路径见 `scripts/extract_products.py` 顶部 `COST_DIR` / `CONFIG`），然后：

```bash
python scripts/extract_products.py     # 生成 data/products.json
python scripts/extract_orders.py       # 生成 data/orders.json + orders_stats.json（订单台账更新时）
python scripts/build_suppliers.py      # 生成 data/suppliers.json + meta.json（会把台账里的实采供应商并入档案）
cp data/products.json data/suppliers.json data/orders.json data/orders_stats.json data/meta.json site/assets/data/
git add -A && git commit -m "data: 更新报价" && git push
```

## 5. 部署

- 仓库：`RRR123RRRR/caigou-system`（public）
- GitHub Pages：Source = **GitHub Actions**，workflow `.github/workflows/pages.yml`，push 到 `main` 自动发布 `site/`。
- 首次发布：Actions 里手动运行一次 `pages.yml`（workflow_dispatch）。
- 部署失败（artifact 元数据报错）时：等 1 分钟，重新 `workflow_dispatch` 一次即可，不要直接 rerun。
