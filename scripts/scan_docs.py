# -*- coding: utf-8 -*-
"""在 docx/xlsx 中按关键词扫描真实联系方式。
用法: python scan_docs.py <out.json> <dir_or_file>...
"""
import sys, os, re, json, zipfile
import xml.etree.ElementTree as ET

KEYS = ["纳税人识别号", "税号", "统一社会信用代码", "联系电话", "电话", "手机", "联系人", "地址", "开户", "账号", "法定代表人", "乙方", "甲方", "供应商"]
PHONE = re.compile(r"1[3-9]\d{9}|0\d{2,3}[- ]?\d{7,8}")
TAXNO = re.compile(r"[0-9A-Z]{18}")

def docx_text(path):
    out = []
    try:
        with zipfile.ZipFile(path) as z:
            for n in z.namelist():
                if n.startswith("word/") and n.endswith(".xml") and ("document" in n or "header" in n or "footer" in n):
                    root = ET.fromstring(z.read(n))
                    for p in root.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p"):
                        t = "".join(x.text or "" for x in p.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"))
                        if t.strip():
                            out.append(t.strip())
    except Exception as e:
        out.append("ERR " + str(e))
    return out

def xlsx_text(path, maxrows=400):
    out = []
    try:
        import openpyxl
        wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
        for ws in wb.worksheets:
            for i, row in enumerate(ws.iter_rows(values_only=True)):
                if i > maxrows:
                    break
                cells = [str(c).strip().replace("\n", " ") for c in row if c is not None and str(c).strip()]
                if cells:
                    out.append(" | ".join(cells))
    except Exception as e:
        out.append("ERR " + str(e))
    return out

def main():
    out_path = sys.argv[1]
    targets = sys.argv[2:]
    files = []
    for t in targets:
        if os.path.isdir(t):
            for r, _, fs in os.walk(t):
                for f in fs:
                    if f.lower().endswith((".docx", ".xlsx")) and not f.startswith("~$"):
                        files.append(os.path.join(r, f))
        elif os.path.isfile(t):
            files.append(t)
    res = {}
    for f in files:
        try:
            lines = docx_text(f) if f.lower().endswith(".docx") else xlsx_text(f)
        except Exception as e:
            lines = ["ERR " + str(e)]
        hits = [l[:300] for l in lines if any(k in l for k in KEYS) or PHONE.search(l) or TAXNO.search(l)]
        if hits:
            res[f] = hits[:40]
    with open(out_path, "w", encoding="utf-8") as fh:
        json.dump(res, fh, ensure_ascii=False, indent=1)
    print("files scanned:", len(files), "with hits:", len(res), "->", out_path)

main()
