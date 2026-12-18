# -*- coding: utf-8 -*-
"""生成 data/suppliers.json（供应商档案）+ data/meta.json（站点元信息）。
供应商信息全部来自本机合同/报价表/付款申请单，未找到的字段留空（前端显示「待补充」），不编造。
用法: python build_suppliers.py
"""
import os, json, collections

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(BASE, "data")

# 供应商档案。src = 信息来源（本地文件），方便复核。
SUPPLIERS = [
    dict(id="S001", name="上海宸祥", short="宸祥", type="品牌供应链", category="食品/粮油/家清个护/家纺/小家电（一件代发）",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="供货价（含税不含运）/ 宸祥一件代发（含税运、非偏远）；以报价表价格口径为准",
         note="宸祥福礼货盘：粮油、月饼、坚果零食、家清、洗护、家纺、小家电等，品类最全，支持一件代发。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/【上海宸祥】2026全年产品表（常更新,请收藏）.xlsx"),
    dict(id="S002", name="上海泽洪", short="泽洪", type="品牌代理商", category="杯壶/钛杯",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="集采价含税（不含运）/ 一件代发价（含税运）/ 出厂价",
         note="代理：飞剑、太可、膳魔师钛杯、泰福高、禾器、小黑杯、尚明、希诺、先行钛杯等杯壶。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/上海泽洪货盘表-飞剑 太可 膳魔师钛杯 泰福高 禾器 小黑杯 尚明 希诺 先行 DM-8.23.xlsx"),
    dict(id="S003", name="勿一", short="勿一", type="品牌方", category="商务礼盒/节庆礼盒",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="不含税价格 / 含税价格 / 一件代发价格（广东省内、省外）",
         note="自有品牌礼盒，含 SKG、飞利浦、永丰源等联名款；按系列分类（见山、福盈门、繁花、2027 新年等）。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/(已瘦身)勿一产品目录表（货盘）(1).xlsx"),
    dict(id="S004", name="ZGA", short="ZGA", type="品牌方", category="3C数码配件/小家电",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="经销价 / 零售价",
         note="钢化膜、充电宝、耳机、数据线、支架、智能穿戴、键鼠保护套等 3C 配件。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/ZGA全品类报价单经销商12-8.xlsx"),
    dict(id="S005", name="富安娜", short="富安娜", type="品牌方", category="家纺床品",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="价格（采购价）/ 销售单价（新欧科销售价）",
         note="四件套、被芯等家纺产品，含 69 条码、厂家型号、京东链接。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/富安娜报价 - 2026-最新.xlsx"),
    dict(id="S006", name="燕之屋", short="燕之屋", type="品牌方", category="燕窝滋补",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="600 份采购价参考 / 原价",
         note="碗装燕窝、干燕窝礼盒；价格为大批量（600 份）采购参考价。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/燕之屋产品介绍表(2).xlsx"),
    dict(id="S007", name="水晶贵族", short="水晶贵族", type="品牌方", category="保温杯/玻璃杯/钛杯",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="单价/元（采购单价）",
         note="保温杯、玻璃杯、钛杯三大产品表；燕罗项目通过大赚顺（S013）采购过水晶贵族产品。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/7-9水晶贵族产品表(2026).xlsx"),
    dict(id="S008", name="利丰", short="利丰", type="品牌经销商", category="年货节礼盒/休闲食品",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="核心经销价 / 合作商价（含税不含运）；一件代发运费另计",
         note="2027 年货节：百草味、徐福记、西麦、德芙、奥利奥等品牌华南经销。",
         src="D:/Users/admin/Desktop/采购/采购成本表/11月/(已瘦身)（HXS）2027年利丰年货节报价表11-27.xls"),
    dict(id="S009", name="本一物", short="本一物", type="品牌方", category="年货节礼盒",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="集采价格参照表（1-199 套约 48 折档）/ 网店标价",
         note="2027 春节新品：梅兰芳系列、羊羊得亿系列等（钛杯、茶具、香道礼盒）。",
         src="D:/Users/admin/Desktop/采购/采购成本表/12月/27年春节新品价格表-20(1).xlsx"),
    dict(id="S010", name="晋州市贝恒纺织有限公司", short="贝恒纺织", type="生产厂家", category="毛巾/毛巾套装",
         contact="张金玉", phone="18352560405", taxNo="92220284MAD1NB0QXQ",
         address="河北省晋州市", bank="河北晋州农村商业银行股份有限公司陈家庄支行", account="12517200000004899554",
         terms="", taxType="", priceNote="4080 套毛巾合同价 81600 元（含税）",
         note="定制毛巾套装供应商；合同见 D:/礼品/购销合同/毛巾/。", src="D:/礼品/购销合同/毛巾/4080套毛巾购销合同_合同（初稿）(2)(1).docx"),
    dict(id="S011", name="汕头市宝狼服饰有限公司", short="宝狼服饰", type="生产厂家", category="POLO衫/T恤/文化衫",
         contact="", phone="", taxNo="", address="浙江金华义乌凌云一区28栋一楼", bank="", account="730281631664",
         terms="", taxType="", priceNote="按合同",
         note="富德产险理赔作业中心文化衫等 POLO 衫项目；基本存款账户编号 J9033662905001。",
         src="D:/礼品/购销合同/POLO衫 汕头/宝狼合同.1docx.docx"),
    dict(id="S012", name="温州亦衡包装有限公司", short="亦衡包装", type="生产厂家", category="台历/对联/窗贴/冰箱贴/红包",
         contact="张安潘", phone="13185811333", taxNo="91330383MAKP2T7F3T",
         address="浙江省温州市龙港市海西路88-154号", bank="", account="", terms="", taxType="",
         priceNote="按合同（例如：台历 2.3 元/本，烫金 +0.1，套袋 +0.1；运费另计）",
         note="印刷品定制：2026 台历合同（现货礼盒 800 套）、温州对联/窗贴/红包等。",
         src="C:/Users/admin/Desktop/采购/采购合同-台历合同20261113现货礼盒800(4).docx"),
    dict(id="S013", name="惠州大赚顺文化创意发展有限公司", short="大赚顺", type="贸易/集成商", category="综合礼品/水晶贵族授权产品",
         contact="丘志华", phone="19042498668", taxNo="91441302MAKHNJ591H",
         address="惠州市惠城区江北文明一路十巷10号D栋2层232室", bank="", account="", terms="", taxType="",
         priceNote="燕罗黄精/水晶贵族项目合同价",
         note="水晶贵族品牌授权经销；燕罗、大赚顺等客户项目供货。", src="D:/礼品/购销合同/燕罗/燕罗黄精礼盒采购合同-燕罗-大赚顺.docx"),
    dict(id="S014", name="南昌市桓兴商贸有限公司", short="桓兴商贸", type="贸易商", category="粮油/日化",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="货到付款", taxType="小规模纳税人",
         priceNote="按付款申请单（例：金龙鱼大豆油 1.8L 20.5 元）",
         note="付款申请表供应商编号 S002（新欧科）；富德江西项目。",
         src="C:/Users/admin/Desktop/采购/采购单/样本 采购付款申请表 2026-12-10(1).xlsx"),
    dict(id="S015", name="深圳市利隆酒业有限公司", short="利隆酒业", type="贸易商", category="酒水",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="按付款申请单",
         note="付款申请单 PVR-2612001：199500 元（富德项目）。", src="C:/Users/admin/Desktop/采购/采购单/样本 采购付款申请表 2026-12-10(1).xlsx"),
    dict(id="S016", name="郑州吉品包装有限公司", short="吉品包装", type="生产厂家", category="包装/礼盒",
         contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
         priceNote="待补充", note="礼盒包装供应商（本一物相关档案）。", src="D:/礼品/购销合同/本一物/"),
]


def merge_ledger_suppliers():
    """把《瑞呈订单台账系统1218.xlsx》里实际下单的供应商（供应商公司列）并入档案。"""
    op = os.path.join(DATA, "orders.json")
    if not os.path.exists(op):
        return
    orders = json.load(open(op, encoding="utf-8"))
    agg = {}
    for o in orders:
        name = (o.get("supplier") or "").strip()
        if not name:
            continue
        a = agg.setdefault(name, {"n": 0, "cost": 0.0, "prods": []})
        a["n"] += 1
        a["cost"] += (o.get("amount") or 0)
        if o.get("product") and o["product"] not in a["prods"]:
            a["prods"].append(o["product"])
    existing = {s["name"]: s for s in SUPPLIERS}
    nxt = 17
    for name, a in sorted(agg.items(), key=lambda kv: -kv[1]["cost"]):
        tail = "台账实采 %d 笔，累计采购 ¥%s；涉及：%s" % (a["n"], format(round(a["cost"]), ","), "、".join(a["prods"][:6]))
        if name in existing:
            s0 = existing[name]
            s0["note"] = ((s0.get("note") or "") + " " + tail).strip()
            s0["ordersCount"] = a["n"]
            s0["ordersCost"] = round(a["cost"], 2)
            continue
        sid = "S%03d" % nxt
        nxt += 1
        SUPPLIERS.append(dict(id=sid, name=name, short=name[:6], type="实际下单供应商", category="台账实采（见订单台账）",
                              contact="", phone="", taxNo="", address="", bank="", account="", terms="", taxType="",
                              priceNote="实际成交采购价见「订单台账」",
                              note=tail, src="D:/gpt/caigou/瑞呈订单台账系统1218.xlsx（成本明细表·供应商公司列）",
                              ordersCount=a["n"], ordersCost=round(a["cost"], 2)))


def main():
    merge_ledger_suppliers()
    products = json.load(open(os.path.join(DATA, "products.json"), encoding="utf-8"))
    cnt = collections.Counter(p["supplier"] for p in products)
    cats = collections.defaultdict(set)
    for p in products:
        cats[p["supplier"]].add(p["category"])

    # 品牌/品牌方 与产品表中 supplier 字段对应
    for s in SUPPLIERS:
        s["productCount"] = cnt.get(s["name"], 0)
        s["productCategories"] = sorted(cats.get(s["name"], []))

    with open(os.path.join(DATA, "suppliers.json"), "w", encoding="utf-8") as f:
        json.dump(SUPPLIERS, f, ensure_ascii=False, indent=1)

    company = {
        "name": "深圳市瑞呈礼品有限公司",
        "taxNo": "91440300MAK6HQ3T9F",
        "contact": "尹鹏途",
        "phone": "17788863305",
        "address": "广东省深圳市宝安区松岗街道金信中心",
        "note": "企业礼品定制（瑞气盈门 · 呈献祥福）",
    }
    suppliers_names = sorted(c for c in cnt)
    catsAll = collections.Counter(p["category"] for p in products)
    os_path = os.path.join(DATA, "orders_stats.json")
    ost = json.load(open(os_path, encoding="utf-8")) if os.path.exists(os_path) else {}
    meta = {
        "siteTitle": "瑞呈采购系统",
        "orderCount": ost.get("orderCount", 0),
        "orderCost": ost.get("totalCost", 0),
        "orderSale": ost.get("totalSale", 0),
        "orderProfit": ost.get("grossProfit", 0),
        "company": company,
        "productCount": len(products),
        "supplierCount": len(SUPPLIERS),
        "priceSuppliers": suppliers_names,
        "topCategories": [c for c, _ in [(c, n) for c, n in catsAll.most_common(60) if len(c) <= 8 and not c.endswith("表")]][:16],
        "updatedAt": "2026-12-18",
        "dataFiles": ["assets/data/products.json", "assets/data/suppliers.json", "assets/data/orders.json"],
        "repo": "RRR123RRRR/caigou-system",
        "dataFiles": ["assets/data/products.json", "assets/data/suppliers.json"],
    }
    with open(os.path.join(DATA, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print("suppliers:", len(SUPPLIERS), "products:", len(products))
    print("top categories:", meta["topCategories"][:12])


if __name__ == "__main__":
    main()
