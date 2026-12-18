# -*- coding: utf-8 -*-
"""打印一批 Excel 的 sheet 名 + 前 3 行（找表头）。用法: python head_xlsx.py <dir> [--rows N]"""
import sys, os
import pandas as pd

d = sys.argv[1]
for f in sorted(os.listdir(d)):
    p = os.path.join(d, f)
    if not f.lower().endswith((".xlsx", ".xls")) or f.startswith("~$"):
        continue
    print("=" * 100)
    print("FILE:", f)
    try:
        xl = pd.ExcelFile(p)
    except Exception as e:
        print("  !! open failed:", str(e)[:120])
        continue
    for s in xl.sheet_names:
        try:
            df = pd.read_excel(p, sheet_name=s, header=None, nrows=3)
        except Exception as e:
            print("  sheet", s, "err", str(e)[:80]); continue
        hdr = []
        for _, row in df.iterrows():
            vals = [("" if pd.isna(v) else str(v).replace("\n", " ")[:22]) for v in row.tolist()]
            while vals and vals[-1] == "":
                vals.pop()
            hdr.append(" / ".join(vals))
        try:
            n = pd.read_excel(p, sheet_name=s, header=None, nrows=0).shape
        except Exception:
            n = "?"
        print(f"  [{s}] cols={n[1]}")
        for h in hdr:
            print("     ", h[:400])
