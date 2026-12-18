# 02 · 项目上下文速查

## 系统是什么
给瑞呈礼品采购/业务同事用的「查价 + 查供应商」工具：输入关键词 → 出采购价、价格口径、供应商、联系方式、税号。手机/微信/电脑都能开，电脑关机也能用。

## 页面路由（hash 路由，单页）
| 路由 | 视图 |
|---|---|
| `#/search` | 首页：Hero + 搜索 + 热门词 + 按供应商快捷入口 + 最近查看 |
| `#/suppliers` | 供应商库（搜索 + 卡片 + 拨号/复制/编辑） |
| `#/products` | 价格库（搜索 + 供应商/品类/排序 + 分页 40 条） |
| `#/orders` | 订单台账（209 条实采明细 / 88 单：搜索 + 月份 + 排序 + 只看有供应商 + 订单详情弹层） |
| `#/list` | 询价清单（改数量、预估合计、生成文本、CSV） |
| `#/fav` | 收藏 |
| `#/admin` | 管理：☁ 云端同步 / 🏢 供应商管理 / 🏷 产品管理 / 🔐 安全 |

## 前端关键实现（`site/assets/js/app.js`）
- 全局状态 `S`：`baseProducts/baseSuppliers`（云端 JSON）、`custom`（localStorage 的覆盖/新增/删除）、合并后的 `products/suppliers/hay`（搜索索引）。
- `rebuild()` 负责合并：base 去掉 `delProducts/delSuppliers`，再用 `custom.products[id]` 覆盖，最后追加新增。
- 搜索 `searchProducts(q)`：多关键词 AND，扫 `S.hay`（全小写拼接串），按「名称开头命中 > 名称命中 > 其他」再按价格排序。
- 登录：`sha256Hex`（纯 JS）比对 `config.pwHash`；`rc_auth.exp` 30 天。
- 订单台账：`S.orders`（orders.json，只读，不由管理后台上传），`S.orderHay` 搜索索引，`S.ordersByName[orderKey(product)]` 供产品详情显示「实际采购记录」。
- 云端同步 `ghPush()`：GitHub Contents API（先 GET sha 再 PUT base64），依次写 `products.json`、`suppliers.json`、`config.json`，成功后清空本机 custom。
- 所有增删改都走 `document` 上的 `[data-act]` 事件委托，新增按钮只需加 `data-act`。

## 数据规模
31 供应商（9 家有报价、18 家台账实采） / 4,916 条报价 / 209 条实采订单（88 单）。主要：上海宸祥 2531、利丰 809、勿一 431、水晶贵族 371、上海泽洪 314、ZGA 214、富安娜 207、本一物 22、燕之屋 17。
