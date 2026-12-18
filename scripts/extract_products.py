# -*- coding: utf-8 -*-
"""
从本地采购报价表（Excel）抽取「供应商产品价格库」 -> data/products.json
用法: python extract_products.py
数据源目录: SRC_DIRS 中配置的本地文件夹（本机路径，换电脑需改）。
每行输出字段:
  id, supplier(供应商), category(品类/系列), name(产品名), brand, model(型号/货号),
  spec(规格/配置), barcode, price(采购价), priceLabel(价格口径说明), price2(第二价格,如一件代发),
  price2Label, retail(零售/市场参考价), unit, link, note(备注/卖点,截断)
"""
import os, re, json, glob, time
from python_calamine import CalamineWorkbook

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "data", "products.json")

COST_DIR = "C:/Users/admin/Desktop/采购/采购成本表/12月"
COST_DIR_NOV = "C:/Users/admin/Desktop/采购/采购成本表/11月"

# 每个文件 -> (供应商名, 默认品类, 价格口径说明)
CONFIG = [
    ("(已瘦身)勿一产品目录表（货盘）(1).xlsx", "勿一", "礼盒/商务礼", "含税价(勿一货盘)"),
    ("27年春节新品价格表-20(1).xlsx", "本一物", "年货节礼盒", "集采价(本一物)"),
    ("7水晶贵族保温杯产品表（2026）(1).xlsx", "水晶贵族", "保温杯", "单价/元(水晶贵族)"),
    ("8水晶贵族玻璃杯产品表(2026)(3).xlsx", "水晶贵族", "玻璃杯", "单价/元(水晶贵族)"),
    ("9水晶贵族钛杯产品表(2026.)(1).xlsx", "水晶贵族", "钛杯", "单价/元(水晶贵族)"),
    ("ZGA全品类报价单经销商12-8.xlsx", "ZGA", "3C数码配件", "经销价(ZGA)"),
    ("【上海宸祥】2026全年产品表（常更新,请收藏）.xlsx", "上海宸祥", "食品/粮油/家清", "宸祥一件代发(含税运)"),
    ("上海泽洪货盘表-飞剑 太可 膳魔师钛杯 泰福高 禾器 小黑杯 尚明 希诺 先行 DM-8.23.xlsx", "上海泽洪", "杯壶/钛杯", "集采价(含税不含运)"),
    ("富安娜报价 - 2026-最新.xlsx", "富安娜", "家纺床品", "采购价(富安娜)"),
    ("燕之屋产品介绍表(2).xlsx", "燕之屋", "燕窝滋补", "采购价参考"),
]

NAME_KEYS = ["产品名称", "商品名称", "品名", "礼盒名称", "套餐名称", "名称", "产品", "商品", "货号"]
COST_KEYS = ["含税供货价", "集采含税不含运", "集采含税", "集采价含税", "集采价格", "供货价", "经销价",
             "含税价格", "含税价", "出厂价", "含税供货价（不含运）", "合作商价", "核心经销价", "成本价", "采购价", "报价", "单价", "价格"]
DAIFA_KEYS = ["一件代发", "代发价", "代发价格"]
RETAIL_KEYS = ["零售价", "市场价", "市场零售价", "建议零售价", "统一终端零售价", "统一售价", "电商参考价格",
               "电商参考价", "电商主流价格", "电商价格", "京东价", "吊牌价", "市场参考价", "主流电商价", "网店"]
SKIP_COLS = ["图片", "图", "展示", "序号", "编码", "装箱", "箱规", "保质期", "毛重", "外箱", "净重", "重量", "税"]
NUM_RE = re.compile(r"-?\d+(?:\.\d+)?")


def norm(s):
    if s is None:
        return ""
    s = str(s).replace("\n", " ").replace("\r", " ").strip()
    # 清理 Excel/WPS 转义残留（形如 _x005f）与控制字符
    s = re.sub("_x[0-9A-Fa-f]{4}_?", "", s)
    s = "".join(ch for ch in s if ord(ch) >= 32 or ch == " ")
    return re.sub(r"\s+", " ", s)

def to_num(v):
    """把 '38.0' / '¥1,280' / '58【下架】' 转成 float，失败返回 None"""
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v) if v > 0 else None
    s = norm(v).replace(",", "").replace("¥", "").replace("元", "")
    m = NUM_RE.search(s)
    if not m:
        return None
    try:
        n = float(m.group(0))
        return n if n > 0 else None
    except Exception:
        return None


BAD_HEADER = ("图片", "图样", "展示", "运费", "重量", "毛重", "净重", "保质期", "尺寸", "箱规", "装箱", "价格段", "段位", "档位", "档", "序号")


def pick_col(headers, keys, exclude=(), bad=BAD_HEADER):
    """按 keys 优先级选列；返回 (idx, header) 或 None"""
    for k in keys:
        for i, h in enumerate(headers):
            if not h or i in exclude:
                continue
            if k in h and not any(x in h for x in bad):
                return i, h
    return None


def parse_sheet(rows):
    """返回 (headers, colmap, data_rows)"""
    # 找表头行：前 8 行里，命中名称关键词且命中价格关键词的行
    best = None
    for ri in range(min(8, len(rows))):
        cells = [norm(c) for c in rows[ri]]
        joined = "|".join(cells)
        n_hit = sum(1 for k in NAME_KEYS if k in joined)
        p_hit = sum(1 for k in (COST_KEYS + DAIFA_KEYS + RETAIL_KEYS) if k in joined)
        score = n_hit * 2 + p_hit
        if n_hit and p_hit and (best is None or score > best[0]):
            best = (score, ri, cells)
    if not best:
        return None
    _, hri, headers = best
    headers = [h[:30] for h in headers]

    ex = set()
    name_col = pick_col(headers, ["产品名称", "商品名称", "品名", "礼盒名称", "套餐名称", "名称"])
    name_is_code = False
    if not name_col:
        name_col = pick_col(headers, ["产品", "商品"])
    if not name_col:
        # 水晶贵族类表：只有 货号 + 容量，没有名称列
        name_col = pick_col(headers, ["货号", "型号"])
        name_is_code = True
    if not name_col:
        return None
    ex.add(name_col[0])

    brand_col = pick_col(headers, ["品牌", "系列"], ex)
    model_col = pick_col(headers, ["产品型号", "型号", "货号", "产品编码", "商品编码", "料号", "宸祥编码", "商品条码"], ex)
    if model_col:
        ex.add(model_col[0])
    barcode_col = pick_col(headers, ["条形码", "69码", "商品条码", "条码", "69条码"], ex)
    if barcode_col:
        ex.add(barcode_col[0])
    spec_col = pick_col(headers, ["规格", "净含量", "容量", "配置", "内配", "产品参数", "参数"], ex)
    retail_col = pick_col(headers, RETAIL_KEYS, ex, BAD_HEADER + ("进货", "供货", "经销", "集采", "代发"))
    if retail_col:
        ex.add(retail_col[0])
    cost_col = pick_col(headers, COST_KEYS, ex, BAD_HEADER + ("销售", "零售", "市场", "电商", "京东", "吊牌", "建议", "代发"))
    daifa_col = pick_col(headers, DAIFA_KEYS, ex)
    if not cost_col and daifa_col:
        cost_col, daifa_col = daifa_col, None
    if not cost_col:
        return None
    ex.add(cost_col[0])
    if daifa_col:
        ex.add(daifa_col[0])
    link_col = pick_col(headers, ["京东链接", "电商链接", "链接", "官方链接", "网址"], ex)
    note_col = pick_col(headers, ["卖点", "参数", "产品介绍", "描述", "内配明细", "配置", "备注", "推荐理由", "推荐"], ex)
    unit_col = pick_col(headers, ["单位"], ex)

    colmap = dict(name=name_col[0], name_is_code=name_is_code, brand=brand_col[0] if brand_col else None,
                  model=model_col[0] if model_col else None, barcode=barcode_col[0] if barcode_col else None,
                  spec=spec_col[0] if spec_col else None, price=cost_col[0],
                  price_label=norm(headers[cost_col[0]]),
                  price2=daifa_col[0] if daifa_col else None,
                  price2_label=norm(headers[daifa_col[0]]) if daifa_col else "",
                  retail=retail_col[0] if retail_col else None,
                  link=link_col[0] if link_col else None, note=note_col[0] if note_col else None,
                  unit=unit_col[0] if unit_col else None)
    return colmap, rows[hri + 1:]


def clean_barcode(v):
    s = re.sub(r"\.0$", "", norm(v))
    if not s or "DISPIMG" in s or "=" in s:
        return ""
    return s[:30]


def clean_name(s):
    s = norm(s)
    s = re.sub(r"^[#*·\-\s]+", "", s)
    if len(s) < 2 or len(s) > 90:
        return ""
    if s in ("合计", "小计", "产品名称", "商品名称", "品名", "名称"):
        return ""
    return s


def extract_file(path, supplier, default_cat, price_label, stats):
    wb = CalamineWorkbook.from_path(path)
    out = []
    for sname in wb.sheet_names:
        try:
            rows = wb.get_sheet_by_name(sname).to_python(skip_empty_area=False)
        except Exception as e:
            stats["errors"].append(f"{os.path.basename(path)}/{sname}: {e}")
            continue
        if not rows or len(rows) < 2:
            continue
        parsed = parse_sheet(rows)
        if not parsed:
            continue
        cm, data = parsed
        cat = norm(sname)
        if cat in ("Sheet1", "Sheet2", "Sheet3", "报价表", "目录", "返回目录"):
            cat = default_cat
        carry = {}
        last_brand = ""
        last_model = ""
        for r in data:
            def cell(i):
                return r[i] if (i is not None and i < len(r)) else None

            name = clean_name(cell(cm["name"]))
            price = to_num(cell(cm["price"]))
            if not name:
                # 名称是合并单元格时，可能延续上一行的系列名，但价格为空则跳过
                continue
            if price is None:
                continue
            if cm.get("name_is_code"):
                # 货号 + 容量 组成名称
                cap = norm(cell(cm["spec"]))
                code = name
                name = (supplier + " " + name + (" " + cap if cap and cap not in name else ""))[:90]
                if not norm(cell(cm["model"])):
                    cm["_code"] = code
            rec = {
                "supplier": supplier,
                "category": cat or default_cat,
                "name": name,
                "brand": norm(cell(cm["brand"]))[:24],
                "model": re.sub(r"\.0$", "", norm(cell(cm["model"])) or cm.get("_code", ""))[:40],
                "spec": norm(cell(cm["spec"]))[:60],
                "barcode": clean_barcode(cell(cm["barcode"])),
                "price": price,
                "priceLabel": cm["price_label"] or price_label,
                "retail": to_num(cell(cm["retail"])),
                "unit": norm(cell(cm["unit"]))[:6],
                "link": norm(cell(cm["link"]))[:160],
                "note": norm(cell(cm["note"]))[:120],
            }
            p2 = to_num(cell(cm["price2"])) if cm["price2"] is not None else None
            if p2 and abs(p2 - price) > 0.001:
                rec["price2"] = p2
                rec["price2Label"] = cm["price2_label"]
            if not rec["brand"]:
                rec["brand"] = last_brand or supplier
            else:
                last_brand = rec["brand"]
            if not rec["model"]:
                rec["model"] = last_model
            else:
                last_model = rec["model"]
            # 去重键
            key = (rec["name"], rec["model"], rec["barcode"], rec["price"], rec["spec"][:20])
            if key in carry:
                continue
            carry[key] = 1
            out.append(rec)
    stats["files"].append((os.path.basename(path), supplier, len(out)))
    return out


def main():
    t0 = time.time()
    stats = {"files": [], "errors": []}
    allp = []
    for fn, sup, cat, lbl in CONFIG:
        p = os.path.join(COST_DIR, fn)
        if not os.path.exists(p):
            print("!! missing", p)
            continue
        try:
            allp += extract_file(p, sup, cat, lbl, stats)
        except Exception as e:
            stats["errors"].append(f"{fn}: {e}")
    # 11 月补：利丰年货节报价表
    for p in glob.glob(os.path.join(COST_DIR_NOV, "*利丰年货节报价表*.xls")):
        try:
            allp += extract_file(p, "利丰", "年货节礼盒", "利丰年货节报价", stats)
        except Exception as e:
            stats["errors"].append(f"{os.path.basename(p)}: {e}")
        break

    # 生成稳定 id 并去重
    seen = set()
    final = []
    for r in allp:
        k = (r["supplier"], r["name"], r["model"], r["barcode"], r["price"], r["spec"][:24])
        if k in seen:
            continue
        seen.add(k)
        final.append(r)
    final.sort(key=lambda x: (x["supplier"], x["category"], -x["price"], x["name"]))
    for i, r in enumerate(final):
        r["id"] = "P%05d" % (i + 1)
        # 字段顺序整理
        ordered = {k: r[k] for k in ["id", "supplier", "category", "name", "brand", "model", "spec", "barcode",
                                     "price", "priceLabel", "price2", "price2Label", "retail", "unit", "link", "note"] if k in r}
        final[i] = ordered
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(final, f, ensure_ascii=False, separators=(",", ":"))
    print("total products:", len(final), "size KB:", round(os.path.getsize(OUT) / 1024))
    for x in stats["files"]:
        print("  %-45s %-8s %5d" % (x[0][:45], x[1], x[2]))
    for e in stats["errors"][:15]:
        print("  ERR", e[:160])
    print("elapsed %.1fs" % (time.time() - t0))


if __name__ == "__main__":
    main()
