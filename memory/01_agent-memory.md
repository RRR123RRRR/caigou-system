# memory · 长期记忆（采购系统项目）

## 用户 / 公司
- 用户：深圳市瑞呈礼品有限公司（企业礼品定制，深圳宝安松岗金信中心），中文沟通，习惯按主题分类整理资料。
- 我方信息：税号 91440300MAK6HQ3T9F；联系人 尹鹏途 17788863305；关联公司：深圳市新欧科信息技术服务有限公司（销售/上架主体）。
- 品牌 Logo：用户 2026-12-18 提供的「瑞呈礼」综红底金色印章图，已存 `site/assets/img/logo.jpg`（940×940）。
- 官网项目在 `D:\hermes\wangzhan`（独立项目，别混改）；本采购项目在 `D:\gpt\caigou`。

## 工作区约定
- `D:\gpt\caigou`：`site/`（线上）、`scripts/`（抽取）、`data/`（中间产物）、`docs/`、`memory/`、`github/`。
- 线上：https://rrr123rrrr.github.io/caigou-system/ ；仓库 RRR123RRRR/caigou-system。
- 默认密码 `ruicheng2026`（哈希在 `site/assets/data/config.json`）。

## 环境事实（Windows 11，bash/MSYS）
- gh CLI 在 `%LOCALAPPDATA%\hermes\tools\gh\bin`；git credential 里存有 RRR123RRRR 的 token（`git credential fill` 可取），gh 登录失效时用 `gh auth login --with-token` 重新注入。
- Hermes 自带 python 无 pip，需要 `python -m ensurepip` 后 `pip install -i https://pypi.tuna.tsinghua.edu.cn/simple …`（pypi 偶发 SSL EOF，用清华源）。
- MSYS 路径转换关闭：给 python/node 传路径要用 `cygpath -m` 转成 `D:/...`。
- 已装包：openpyxl, xlrd, pandas, python-calamine（后者的 `CalamineWorkbook` 能读 WPS 生成、openpyxl 打不开的 xlsx）。

## 数据源地图（本机）
- 报价表：`C:/Users/admin/Desktop/采购/采购成本表/12月/`（9 个文件）与 `11月/`（利丰年货节）。
- 销售/对客报价：`…/采购成本表/12月销售表/`（新欧科销售价，未入库）。
- 合同（含税号/联系人）：`D:/礼品/购销合同/` 下 毛巾、POLO衫 汕头、燕罗、大赚顺、CUHKSZ、礼盒、红酒陈皮…
- 付款申请单（供应商编码 S001…）：`C:/Users/admin/Desktop/采购/采购单/样本 采购付款申请表 2026-12-10(1).xlsx`
- 采购成本台账：`D:/礼品/瑞呈采购成本表/成本表/瑞呈礼品成本核算表.xlsx`（订单级采购单价，不用于本系统）
- 采购制度：`D:/礼品/采购流程/`（采购流程表、采购上游方案、管理与薪酬激励制度）
