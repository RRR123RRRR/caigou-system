# -*- coding: utf-8 -*-
"""抽取《瑞呈订单台账系统1218.xlsx》→ data/orders.json（实际采购订单 + 对应销售 + 毛利）。
合并规则：以「成本明细表」为主表（每条 = 一次实际采购），按 订单号 + 产品名 关联「销售明细表」取客户售价/收款/配送进度。
用法: python extract_orders.py [源文件]
"""
import os, re, json, sys, datetime
from python_calamine import CalamineWorkbook

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, "瑞呈订单台账系统1218.xlsx")
OUT = os.path.join(BASE, "data", "orders.json")


def s(v):
    if v is None:
        return ""
    if isinstance(v, datetime.datetime):
        return v.strftime("%Y-%m-%d")
    if isinstance(v, datetime.date):
        return v.strftime("%Y-%m-%d")
    if isinstance(v, datetime.time):
        return v.strftime("%H:%M")
    if isinstance(v, float):
        return str(int(v)) if v == int(v) else str(v)
    t = str(v).replace("\n", " ").strip()
    t = re.sub(r"_x[0-9A-Fa-f]{4}_?", "", t)
    return re.sub(r"\s+", " ", t)


def num(v):
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return float(v)
    t = s(v).replace(",", "").replace("¥", "").replace("元", "")
    m = re.search(r"-?\d+(?:\.\d+)?", t)
    return float(m.group(0)) if m else None


def order_no(v):
    t = s(v)
    return re.sub(r"\.0$", "", t)


def rows_of(wb, name):
    return wb.get_sheet_by_name(name).to_python(skip_empty_area=False)


def main():
    wb = CalamineWorkbook.from_path(SRC)

    # ---------- 销售明细表 ----------
    sr = rows_of(wb, "销售明细表")
    shdr = [s(c) for c in sr[0]]
    # 列位置按表头名定位
    def idx(hdr, *names):
        for n in names:
            for i, h in enumerate(hdr):
                if h == n:
                    return i
        return None
    S_MONTH, S_DATE, S_NO, S_COMPANY, S_CUST, S_PROD, S_QTY, S_PRICE, S_AMT, S_SUB, S_GOT, S_UNPAID, _S_X, S_DELIV = range(14)
    sales = []
    for r in sr[1:]:
        r = list(r) + [""] * 20
        if not s(r[S_PROD]):
            continue
        sales.append({
            "month": s(r[S_MONTH]), "date": s(r[S_DATE]), "orderNo": order_no(r[S_NO]), "company": s(r[S_COMPANY]),
            "customer": s(r[S_CUST]), "product": s(r[S_PROD]), "qty": num(r[S_QTY]), "price": num(r[S_PRICE]),
            "amount": num(r[S_AMT]), "subtotal": num(r[S_SUB]), "paid": s(r[S_GOT]), "unpaid": s(r[S_UNPAID]),
            "delivery": s(r[S_DELIV]),
        })

    # ---------- 成本明细表 ----------
    cr = rows_of(wb, "成本明细表")
    chdr = [s(c) for c in cr[0]]
    C_MONTH, C_DATE, C_NO, C_COMPANY, C_CUST, C_PROD, C_QTY, C_PRICE, C_AMT, C_FREIGHT, C_EXTRA, C_TOTAL, C_SUP = range(13)  # 13 列
    orders = []
    last = {}
    for r in cr[1:]:
        r = list(r) + [""] * 20
        if not any(s(c) for c in r[:13]):
            continue
        # 跳过表头重复行
        if s(r[C_PROD]) in ("订单产品", "产品", "订单名称") or s(r[C_NO]) in ("订单号", "订单编号"):
            continue
        if s(r[C_NO]) == "订单号" or s(r[C_MONTH]) in ("107", "月份"):
            # 107 是公式填充无数据的月；若同行有产品则继续处理
            if not s(r[C_PROD]):
                continue
        month = s(r[C_MONTH])
        date = s(r[C_DATE])
        no = order_no(r[C_NO])
        cust = s(r[C_CUST])
        # 承接上一行的订单信息（合并单元格 / 107 行）
        if date in ("", "107"):
            date = last.get("date", "")
        if no in ("", "107"):
            no = last.get("orderNo", "")
        if not cust:
            cust = last.get("customer", "")
        if date and date != "107":
            last["date"] = date
        if no and no != "107":
            last["orderNo"] = no
        if cust:
            last["customer"] = cust
        prod = s(r[C_PROD])
        if not prod:
            continue
        rec = {
            "month": month if month != "107" else (date[5:7].lstrip("0") if len(date) >= 7 else ""),
            "date": date, "orderNo": no, "customer": cust, "product": prod,
            "qty": num(r[C_QTY]), "price": num(r[C_PRICE]), "amount": num(r[C_AMT]),
            "freight": num(r[C_FREIGHT]), "extra": num(r[C_EXTRA]), "totalCost": num(r[C_TOTAL]),
            "supplier": s(r[C_SUP]),
        }
        orders.append(rec)

    # ---------- 关联销售 ----------
    by_no = {}
    for x in sales:
        by_no.setdefault(x["orderNo"], []).append(x)
    for o in orders:
        cand = by_no.get(o["orderNo"], [])
        hit = None
        for c in cand:
            if c["product"] == o["product"]:
                hit = c; break
        if not hit:
            for c in cand:
                a, b = c["product"], o["product"]
                if a and b and (a in b or b in a):
                    hit = c; break
        if hit:
            o["customer"] = hit["customer"] or o["customer"]
            o["salePrice"] = hit["price"]
            o["saleAmount"] = hit["amount"]
            o["paid"] = hit["paid"]
            o["delivery"] = hit["delivery"]
            if hit["qty"] is not None:
                o["saleQty"] = hit["qty"]
        if o["qty"] and o["price"] is not None:
            o["profit"] = round((o.get("saleAmount") or 0) - (o["amount"] or 0), 2) if o.get("saleAmount") is not None else None

    sups = sorted(set(o["supplier"] for o in orders if o.get("supplier")))
    # 统计（订单总成本/销售额是「整单」值，多行订单会重复，按订单号去重取一次）
    order_cost, order_sale = {}, {}
    for o in orders:
        no = o.get("orderNo") or ("?" + o["product"])
        order_cost[no] = max(order_cost.get(no, 0), o.get("totalCost") or 0)
        if o.get("saleAmount") is not None:
            order_sale[no] = max(order_sale.get(no, 0), o["saleAmount"] or 0)
    # 整单销售额以销售明细表的「订单小计」为准（多商品订单只算一次）
    sale_sub = {}
    for x in sales:
        no = x["orderNo"] or ("?" + x["product"])
        sale_sub[no] = max(sale_sub.get(no, 0), x.get("subtotal") or 0)
    for no in sale_sub:
        if no in order_cost:
            order_sale[no] = sale_sub[no]
    total_cost = sum(order_cost.values())
    total_sale = sum(order_sale.values())
    stats = {
        "orderCount": len(order_cost), "lineCount": len(orders),
        "totalCost": round(total_cost, 2), "totalSale": round(total_sale, 2),
        "grossProfit": round(total_sale - total_cost, 2),
        "withSupplier": sum(1 for o in orders if o.get("supplier")),
        "suppliers": sups, "months": sorted(set(o.get("month", "") for o in orders) - {""}, key=lambda x: int(x) if x.isdigit() else 99),
    }
    with open(os.path.join(BASE, "data", "orders_stats.json"), "w", encoding="utf-8") as f:
        json.dump(stats, f, ensure_ascii=False, indent=1)
    # 去重 id
    for i, o in enumerate(orders):
        o["id"] = "O%04d" % (i + 1)
        ordered = {k: o[k] for k in ["id", "date", "month", "orderNo", "customer", "product", "qty", "price", "amount",
                                     "freight", "extra", "totalCost", "supplier", "salePrice", "saleAmount", "profit",
                                     "paid", "delivery"] if k in o and o[k] not in (None, "")}
        orders[i] = ordered

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(orders, f, ensure_ascii=False, separators=(",", ":"))
    print("orders:", len(orders), "| sales rows:", len(sales), "| size KB:", round(os.path.getsize(OUT) / 1024, 1))
    print("with supplier:", sum(1 for o in orders if o.get("supplier")), "| suppliers:", len(sups))
    print("with salePrice:", sum(1 for o in orders if o.get("salePrice") is not None))
    print("cost sum:", round(total_cost, 2), "sale sum(matched):", round(total_sale, 2))
    print("months:", stats["months"]); print("orders:", stats["orderCount"], "stats:", {k: stats[k] for k in ("totalCost", "totalSale", "grossProfit", "withSupplier")})
    for x in orders[:2]:
        print(" ", json.dumps(x, ensure_ascii=False)[:260])


if __name__ == "__main__":
    main()
