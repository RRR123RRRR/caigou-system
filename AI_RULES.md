# AI_RULES.md · 接力规则（任何大模型接手先读）

本工作区 `D:\gpt\caigou` 是「深圳市瑞呈礼品有限公司 · 采购系统」。接手顺序：

1. `AI_RULES.md`（本文件）
2. `HANDOFF.md` —— 当前状态、线上地址、下一步
3. `docs/02_数据来源与抽取.md` —— 数据从哪来、怎么再抽
4. `memory/03_decisions-log.md` —— 已做的决策，不要推翻已验证的结论

## 硬性规则

**必须**
- 只改 `site/` 里的线上代码；文档放 `docs/`，记忆放 `memory/`，选型放 `github/`，脚本放 `scripts/`。
- 技术栈保持 **纯静态 HTML + CSS + 原生 JS，零 npm、零构建、零 CDN**（微信内置浏览器、低端安卓、电脑关机可用）。
- 视觉色系保持 **综红（#8c1c13 系）+ 金（#c19a3d / #e2bd6b 系）**，Logo 用 `site/assets/img/logo.jpg`。
- 手机优先：底部 Tab 导航 + 桌面顶部胶囊导航；任何改动都要在 390px 宽下不横向溢出。
- 改完 JS 至少 `node --check site/assets/js/app.js`，并在浏览器里实际点一遍主要流程（搜索 → 详情 → 加清单 → 管理）。
- 数据相关字段缺失时写「待补充」或留空，**绝不编造电话 / 税号 / 价格**。
- 每次改动在 `memory/04_changelog.md` 追加一行；有新决策写进 `memory/03_decisions-log.md`。

**禁止**
- 不引入框架（React/Vue/jQuery）、不引 CDN 字体或脚本。
- 不把供应商真实电话/税号写进公开文档正文（可以写在 `site/assets/data/suppliers.json`，站点本身已有密码门）。
- 不在前端直连除 GitHub Contents API 之外的任何后端（没有服务器，也不打算要）。
- 不删除 `docs/` 下的来源说明（数据可追溯）。

## 密码与安全
- 访问密码哈希在 `site/assets/data/config.json`（SHA-256）；默认密码见 `docs/04_使用说明.md`。
- 站点是公开仓库上的前端口令门，能挡住搜索引擎和路人，但**不是强安全**；敏感报价不要放进来。
- GitHub Token 只存在用户自己浏览器的 localStorage，绝不写进仓库或文档。
