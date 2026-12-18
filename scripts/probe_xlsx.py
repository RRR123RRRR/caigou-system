# -*- coding: utf-8 -*-
"""巡检 Excel：打印每个文件的 sheet 名、行列数、前 N 行。用法: python probe.py <maxrows> <file...>"""
import sys, os
import pandas as pd

maxrows = int(sys.argv[1]) if len(sys.argv) > 1 else 8
files = sys.argv[2:]
for f in files:
    print("=" * 90)
    print("FILE:", f)
    try:
        xl = pd.ExcelFile(f)
    except Exception as e:
        print("  !! open failed:", e)
        continue
    for s in xl.sheet_names:
        try:
            df = xl.parse(s, header=None, nrows=maxrows)
        except Exception as e:
            print("  sheet", s, "err", e)
            continue
        print(f"  --- sheet [{s}] shape~{df.shape}")
        for i, row in df.iterrows():
            vals = [("" if pd.isna(v) else str(v).replace("\n", " ")[:28]) for v in row.tolist()]
            while vals and vals[-1] == "":
                vals.pop()
            if vals:
                print(f"   r{i}: " + " | ".join(vals))
