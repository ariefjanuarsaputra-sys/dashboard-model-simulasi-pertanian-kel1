# -*- coding: utf-8 -*-
"""Membangun dokumen Word Panduan Model Simulasi Buncis Magelang."""
import os
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from _doc_lib import Book, D, G, MUT, _pbdr
import _doc_part1 as p1
import _doc_part2 as p2

OUT = "Panduan_Model_Simulasi_Buncis.docx"

b = Book()

# --- sampul
p1.cover(b)

# --- cara memakai
p1.howto(b)

# --- daftar isi
b.spacer(4)
p = b.doc.add_paragraph()
p.paragraph_format.space_after = Pt(2)
p.paragraph_format.page_break_before = True
r = p.add_run("Daftar Isi")
r.bold = True; r.font.size = Pt(22); r.font.color.rgb = RGBColor.from_string(D)
r.font.name = "Cambria"
_pbdr(p, "bottom", G, 12, 8)
b.p("Nomor halaman mengikuti tata letak cetak A4.", size=9.2, color=MUT)
b.spacer(6)
b.toc()

# --- peta satu halaman
p1.onepage(b)

# --- isi
p1.bab1(b)
p1.bab2(b)
p1.bab3(b)
p1.bab4(b)
p1.bab5(b)
p1.bab6(b)
p2.bab7(b)
p2.bab8(b)
p2.bab9(b)
p2.bab10(b)
p2.bab11(b)
p2.bab12(b)
p2.lampiran(b)

b.save(OUT)
print("tersimpan:", os.path.abspath(OUT), os.path.getsize(OUT), "byte")
