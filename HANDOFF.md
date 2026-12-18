# HANDOFF.md · 当前状态（2026-12-18）

## 一句话
采购系统已上线：https://rrr123rrrr.github.io/caigou-system/ （GitHub Pages，电脑关机可用）。
密码 `ruicheng2026`。16 家供应商 / 4,916 条采购价，全部来自本机真实报价表与合同。

## 已完成
- [x] 从 `C:/Users/admin/Desktop/采购/采购成本表/12月`（+11月利丰）抽取 4,916 条报价 → `site/assets/data/products.json`
- [x] 从本机合同 / 付款申请单整理 16 家供应商档案 → `site/assets/data/suppliers.json`
- [x] 前端单页应用：搜索、供应商库、价格库筛选、产品详情弹层、询价清单（文本 + CSV）、收藏、管理后台、口令登录
- [x] 综红 + 金视觉，Logo 用用户提供的「瑞呈礼」图
- [x] 多端适配（390 / 768 / 1280 验证），微信浏览器兼容（无外链、无框架）
- [x] GitHub 仓库 `RRR123RRRR/caigou-system` + Actions 自动发布 `site/`
- [x] 管理后台「上传到云端」：填一次 Fine-grained PAT，即可把编辑结果写回仓库

## 已知限制 / 待办
- [ ] 供应商联系方式多数为空（本机合同里只有 6 家有电话）：等用户在「管理 → 供应商管理」补录，或再扫本机合同/微信资料。
- [ ] 价格是 2026-12-18 的报价表快照，无「历史价格 / 比价」功能；后续可加同品多供应商并排比价。
- [ ] 口令门是前端校验（静态站限制），如需强安全需换私有部署或加后端。
- [ ] `上海宸祥` 部分表（立白组合套餐等）价格取的是「一件代发价」，口径已在 priceLabel 标注。
- [ ] 图片未抽取（Excel 里是 WPS DISPIMG 嵌入图），产品卡目前无图；如需要可另写导出图片脚本。

## 下次接手怎么干
1. 看 `README.md` 第 4 节更新数据。
2. 改前端只动 `site/assets/js/app.js` / `style.css`；改完 `node --check` + 本地 `python -m http.server` 点一遍。
3. `git add -A && git commit && git push` → Actions 自动部署（约 1 分钟）。
4. 若 Pages 报 artifact 元数据失败：等 1 分钟，用 `gh workflow run pages.yml` 重新触发。
