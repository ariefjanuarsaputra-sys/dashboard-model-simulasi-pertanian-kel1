# -*- coding: utf-8 -*-
"""Tata letak & gaya dokumen Word untuk Panduan Model Simulasi Buncis."""
import os, re
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

# ---- palet
INK = "16241E"
D = "0A2018"
G = "15803D"
G2 = "166534"
S = "0369A1"
A = "B45309"
R = "B91C1C"
MUT = "4B5563"
LINE = "D8E3DC"
BG_G = "F0F9F3"
BG_S = "F0F7FE"
BG_A = "FFF8EC"
BG_R = "FEF2F2"
ZEBRA = "F7FAF8"

BODY_FONT = "Calibri"
HEAD_FONT = "Cambria"
MONO = "Consolas"


def _shade(el_pr, fill):
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    el_pr.insert_element_before(
        shd, "w:noWrap", "w:tcMar", "w:textDirection", "w:tcFitText",
        "w:vAlign", "w:hideMark", "w:shd", "w:spacing", "w:ind", "w:jc",
        "w:rPr", "w:sectPr")


def _pbdr(paragraph, edge="bottom", color=G, sz=10, space=4):
    pPr = paragraph._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    e = OxmlElement(f"w:{edge}")
    e.set(qn("w:val"), "single")
    e.set(qn("w:sz"), str(sz))
    e.set(qn("w:space"), str(space))
    e.set(qn("w:color"), color)
    pbdr.append(e)
    pPr.insert_element_before(
        pbdr, "w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku",
        "w:wordWrap", "w:overflowPunct", "w:topLinePunct", "w:autoSpaceDE",
        "w:autoSpaceDN", "w:bidi", "w:adjustRightInd", "w:snapToGrid",
        "w:spacing", "w:ind", "w:contextualSpacing", "w:mirrorIndents",
        "w:suppressOverlap", "w:jc", "w:textDirection", "w:textAlignment",
        "w:textboxTightWrap", "w:outlineLvl", "w:divId", "w:cnfStyle",
        "w:rPr", "w:sectPr", "w:pPrChange")


def _field(paragraph, instr, placeholder="1"):
    run = paragraph.add_run()
    f1 = OxmlElement("w:fldChar"); f1.set(qn("w:fldCharType"), "begin")
    it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve"); it.text = instr
    f2 = OxmlElement("w:fldChar"); f2.set(qn("w:fldCharType"), "separate")
    t = OxmlElement("w:t"); t.text = placeholder
    f3 = OxmlElement("w:fldChar"); f3.set(qn("w:fldCharType"), "end")
    run._r.append(f1); run._r.append(it); run._r.append(f2)
    run._r.append(t); run._r.append(f3)
    return run


def _set_style_font(style, name, size=None, bold=None, color=None, italic=None):
    f = style.font
    f.name = name
    rpr = style.element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts"); rpr.insert(0, rf)
    for att in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rf.set(qn(att), name)
    for att in ("w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"):
        if rf.get(qn(att)) is not None:
            del rf.attrib[qn(att)]
    if size is not None:
        f.size = Pt(size)
    if bold is not None:
        f.bold = bold
    if italic is not None:
        f.italic = italic
    if color is not None:
        f.color.rgb = RGBColor.from_string(color)


class Book:
    def __init__(self):
        self.doc = Document()
        self.ch = "1"
        self.fig_i = 0
        self.tab_i = 0
        self._page()

    # ---------------------------------------------------------------- setup
    def _page(self):
        s = self.doc.sections[0]
        s.page_width, s.page_height = Cm(21.0), Cm(29.7)
        s.left_margin = s.right_margin = Cm(2.2)
        s.top_margin = Cm(2.0)
        s.bottom_margin = Cm(1.9)
        s.header_distance = Cm(1.0)
        s.footer_distance = Cm(0.9)
        s.different_first_page_header_footer = True

        st = self.doc.styles["Normal"]
        _set_style_font(st, BODY_FONT, 10.5, color=INK)
        pf = st.paragraph_format
        pf.space_before = Pt(0)
        pf.space_after = Pt(5)
        pf.line_spacing = 1.14

        h1 = self.doc.styles["Heading 1"]
        _set_style_font(h1, HEAD_FONT, 19, bold=True, color=D)
        h1.paragraph_format.space_before = Pt(0)
        h1.paragraph_format.space_after = Pt(12)
        h1.paragraph_format.keep_with_next = True
        h1.paragraph_format.line_spacing = 1.0

        h2 = self.doc.styles["Heading 2"]
        _set_style_font(h2, HEAD_FONT, 13.5, bold=True, color=G2)
        h2.paragraph_format.space_before = Pt(13)
        h2.paragraph_format.space_after = Pt(4)
        h2.paragraph_format.keep_with_next = True
        h2.paragraph_format.line_spacing = 1.05

        h3 = self.doc.styles["Heading 3"]
        _set_style_font(h3, BODY_FONT, 10.8, bold=True, color=INK)
        h3.paragraph_format.space_before = Pt(8)
        h3.paragraph_format.space_after = Pt(2)
        h3.paragraph_format.keep_with_next = True

        # Gaya daftar isi (dipakai Word saat memperbarui field TOC)
        from docx.enum.style import WD_STYLE_TYPE
        from docx.enum.text import WD_TAB_LEADER
        for nm, sz, bold in (("TOC 1", 9.6, True), ("TOC 2", 9.0, False)):
            try:
                st_toc = self.doc.styles.add_style(nm, WD_STYLE_TYPE.PARAGRAPH)
            except Exception:
                st_toc = self.doc.styles[nm]
            st_toc.base_style = self.doc.styles["Normal"]
            _set_style_font(st_toc, BODY_FONT, sz, bold=bold, color=INK)
            pf = st_toc.paragraph_format
            pf.space_before = Pt(3.0 if bold else 0)
            pf.space_after = Pt(0.4)
            pf.line_spacing = 0.98
            pf.tab_stops.add_tab_stop(Cm(16.6), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)

        self._header_footer()

    def _header_footer(self):
        s = self.doc.sections[0]
        hp = s.header.paragraphs[0]
        hp.paragraph_format.tab_stops.add_tab_stop(Cm(16.6), WD_TAB_ALIGNMENT.RIGHT)
        r = hp.add_run("Panduan Model Simulasi Buncis Magelang")
        r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
        r = hp.add_run("\tPersiapan Kuis")
        r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
        _pbdr(hp, "bottom", LINE, 4, 4)

        fp = s.footer.paragraphs[0]
        fp.paragraph_format.tab_stops.add_tab_stop(Cm(16.6), WD_TAB_ALIGNMENT.RIGHT)
        r = fp.add_run("PBL Manajemen Sumber Daya \u00b7 2026")
        r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
        r = fp.add_run("\tHalaman ")
        r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
        _field(fp, " PAGE ", "1")
        r = fp.add_run(" dari ")
        r.font.size = Pt(7.5); r.font.color.rgb = RGBColor.from_string(MUT)
        _field(fp, " NUMPAGES ", "1")
        for run in fp.runs:
            run.font.size = Pt(7.5)
            run.font.color.rgb = RGBColor.from_string(MUT)
        _pbdr(fp, "top", LINE, 4, 4)

    # ---------------------------------------------------------------- teks
    def h1(self, num, title):
        self.ch = str(num)
        self.fig_i = 0
        self.tab_i = 0
        if str(num).isalpha():
            text = f"Lampiran {num}  \u2014  {title}"
        else:
            text = f"{num}  \u00b7  {title}"
        p = self.doc.add_paragraph(style="Heading 1")
        p.add_run(text)
        p.paragraph_format.page_break_before = True
        _pbdr(p, "bottom", G, 12, 6)
        return p

    def h2(self, text):
        return self.doc.add_paragraph(text, style="Heading 2")

    def h3(self, text):
        return self.doc.add_paragraph(text, style="Heading 3")

    def p(self, text, size=None, color=None, space_after=None, align=None, italic=False):
        par = self.doc.add_paragraph()
        self._rich(par, text, size=size, color=color, italic=italic)
        if space_after is not None:
            par.paragraph_format.space_after = Pt(space_after)
        if align == "center":
            par.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif align == "justify":
            par.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        return par

    def lead(self, text):
        """Paragraf pembuka yang sedikit lebih besar."""
        par = self.doc.add_paragraph()
        self._rich(par, text, size=11.3, color="334155")
        par.paragraph_format.space_after = Pt(9)
        par.paragraph_format.line_spacing = 1.2
        return par

    def _rich(self, par, text, size=None, color=None, italic=False):
        parts = re.split(r"(\*\*.+?\*\*|`.+?`)", text)
        for part in parts:
            if not part:
                continue
            if part.startswith("**") and part.endswith("**"):
                r = par.add_run(part[2:-2]); r.bold = True
            elif part.startswith("`") and part.endswith("`"):
                r = par.add_run(part[1:-1]); r.font.name = MONO
                r._element.rPr.rFonts.set(qn("w:hAnsi"), MONO)
                r.font.size = Pt((size or 10.5) - 0.7)
            else:
                r = par.add_run(part)
            if size and not (part.startswith("`") and part.endswith("`")):
                r.font.size = Pt(size)
            if color:
                r.font.color.rgb = RGBColor.from_string(color)
            if italic:
                r.italic = True

    def bullets(self, items, size=10.5, tight=False):
        for it in items:
            par = self.doc.add_paragraph()
            pf = par.paragraph_format
            pf.left_indent = Cm(0.62)
            pf.first_line_indent = Cm(-0.40)
            pf.space_after = Pt(1.5 if tight else 3)
            pf.line_spacing = 1.12
            r = par.add_run("\u2022\u2002")
            r.font.color.rgb = RGBColor.from_string(G)
            r.bold = True
            r.font.size = Pt(size)
            self._rich(par, it, size=size)

    def nums(self, items, size=10.5):
        for i, it in enumerate(items, 1):
            par = self.doc.add_paragraph()
            pf = par.paragraph_format
            pf.left_indent = Cm(0.72)
            pf.first_line_indent = Cm(-0.52)
            pf.space_after = Pt(3)
            pf.line_spacing = 1.12
            r = par.add_run(f"{i}.\u2002")
            r.bold = True
            r.font.color.rgb = RGBColor.from_string(G2)
            r.font.size = Pt(size)
            self._rich(par, it, size=size)

    def code(self, text):
        par = self.doc.add_paragraph()
        pf = par.paragraph_format
        pf.left_indent = Cm(0.35)
        pf.space_before = Pt(4)
        pf.space_after = Pt(8)
        pf.line_spacing = 1.0
        _pbdr(par, "left", G, 14, 8)
        _shade(par._p.get_or_add_pPr(), "F6F8F7")
        lines = text.strip("\n").split("\n")
        for i, line in enumerate(lines):
            r = par.add_run(line)
            r.font.name = MONO
            r._element.rPr.rFonts.set(qn("w:hAnsi"), MONO)
            r.font.size = Pt(8.3)
            r.font.color.rgb = RGBColor.from_string("213547")
            if i < len(lines) - 1:
                r.add_break()
        return par

    # ---------------------------------------------------------------- kotak
    def callout(self, title, text, kind="ingat"):
        conf = {
            "ingat": (BG_G, G, G2),
            "hati": (BG_A, A, A),
            "info": (BG_S, S, S),
            "fakta": ("F4F6F5", D, D),
            "bahaya": (BG_R, R, R),
        }
        if kind not in conf:
            kind = "info"
        fill, edge, tcol = conf[kind]
        t = self.doc.add_table(rows=1, cols=1)
        t.autofit = False
        t.alignment = WD_TABLE_ALIGNMENT.LEFT
        cell = t.cell(0, 0)
        cell.width = Cm(16.6)
        _shade(cell._tc.get_or_add_tcPr(), fill)
        self._cell_borders(cell, edge)
        self._cell_margins(t, 110, 170, 110, 150)
        par = cell.paragraphs[0]
        par.paragraph_format.space_after = Pt(0)
        par.paragraph_format.line_spacing = 1.12
        r = par.add_run(title.upper())
        r.bold = True; r.font.size = Pt(7.6)
        r.font.color.rgb = RGBColor.from_string(tcol)
        r.font.name = BODY_FONT
        r.add_break()
        self._rich(par, text, size=9.6, color="334155")
        self.spacer(4)

    def _cell_borders(self, cell, color, sz=18):
        tcPr = cell._tc.get_or_add_tcPr()
        b = OxmlElement("w:tcBorders")
        for edge in ("top", "bottom", "right"):
            e = OxmlElement(f"w:{edge}")
            e.set(qn("w:val"), "nil")
            b.append(e)
        e = OxmlElement("w:left")
        e.set(qn("w:val"), "single"); e.set(qn("w:sz"), str(sz))
        e.set(qn("w:space"), "0"); e.set(qn("w:color"), color)
        b.append(e)
        tcPr.insert_element_before(b, "w:shd", "w:noWrap", "w:tcMar",
                                   "w:textDirection", "w:tcFitText", "w:vAlign", "w:hideMark")

    def _cell_margins(self, table, top, left, bottom, right):
        tblPr = table._tbl.tblPr
        mar = OxmlElement("w:tblCellMar")
        for tag, val in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
            e = OxmlElement(f"w:{tag}")
            e.set(qn("w:w"), str(val)); e.set(qn("w:type"), "dxa")
            mar.append(e)
        tblPr.insert_element_before(mar, "w:tblLook", "w:tblCaption",
                                    "w:tblDescription", "w:tblPrChange")

    def spacer(self, pt=6):
        p = self.doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        p.add_run("").font.size = Pt(pt)
        return p

    def pagebreak(self):
        self.doc.add_page_break()

    # ---------------------------------------------------------------- tabel
    def table(self, headers, rows, widths, aligns=None, size=9.0,
              header_fill=D, zebra=True, first_bold=False, caption=None,
              cell_colors=None, keep=True):
        if caption:
            self.tab_i += 1
            cp = self.doc.add_paragraph()
            cp.paragraph_format.space_before = Pt(8)
            cp.paragraph_format.space_after = Pt(3)
            cp.paragraph_format.keep_with_next = True
            r = cp.add_run(f"Tabel {self.ch}.{self.tab_i}  ")
            r.bold = True; r.font.size = Pt(8.6)
            r.font.color.rgb = RGBColor.from_string(G)
            r = cp.add_run(caption)
            r.bold = True; r.font.size = Pt(8.6)
            r.font.color.rgb = RGBColor.from_string(D)

        ncol = len(headers)
        t = self.doc.add_table(rows=1, cols=ncol)
        t.alignment = WD_TABLE_ALIGNMENT.LEFT
        t.autofit = False
        self._table_borders(t)
        self._cell_margins(t, 60, 110, 60, 100)

        # header
        hdr = t.rows[0]
        trPr = hdr._tr.get_or_add_trPr()
        th = OxmlElement("w:tblHeader"); th.set(qn("w:val"), "true")
        trPr.append(th)
        for i, h in enumerate(headers):
            c = hdr.cells[i]
            c.width = Cm(widths[i])
            _shade(c._tc.get_or_add_tcPr(), header_fill)
            c.vertical_alignment = 1
            par = c.paragraphs[0]
            par.paragraph_format.space_after = Pt(0)
            par.paragraph_format.line_spacing = 1.0
            if aligns and aligns[i] == "c":
                par.alignment = WD_ALIGN_PARAGRAPH.CENTER
            elif aligns and aligns[i] == "r":
                par.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            r = par.add_run(h)
            r.bold = True
            r.font.size = Pt(size - 0.4)
            r.font.color.rgb = RGBColor.from_string("FFFFFF")

        # body
        for ri, row in enumerate(rows):
            tr = t.add_row()
            if keep:
                trPr = tr._tr.get_or_add_trPr()
                cs = OxmlElement("w:cantSplit"); cs.set(qn("w:val"), "true")
                trPr.append(cs)
            for ci, val in enumerate(row):
                c = tr.cells[ci]
                c.width = Cm(widths[ci])
                c.vertical_alignment = 1
                if zebra and ri % 2 == 1:
                    _shade(c._tc.get_or_add_tcPr(), ZEBRA)
                if cell_colors and (ri, ci) in cell_colors:
                    _shade(c._tc.get_or_add_tcPr(), cell_colors[(ri, ci)])
                par = c.paragraphs[0]
                par.paragraph_format.space_after = Pt(0)
                par.paragraph_format.line_spacing = 1.03
                if aligns and aligns[ci] == "c":
                    par.alignment = WD_ALIGN_PARAGRAPH.CENTER
                elif aligns and aligns[ci] == "r":
                    par.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                txt = str(val)
                self._rich(par, txt, size=size)
                if first_bold and ci == 0:
                    for run in par.runs:
                        run.bold = True

        # grid width
        tbl = t._tbl
        grid = tbl.tblGrid
        for i, gc in enumerate(grid.gridCol_lst):
            gc.set(qn("w:w"), str(int(widths[i] * 567)))
        self.spacer(7)
        return t

    def _table_borders(self, table, color=LINE, sz=4):
        tblPr = table._tbl.tblPr
        b = OxmlElement("w:tblBorders")
        for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
            e = OxmlElement(f"w:{edge}")
            e.set(qn("w:val"), "single")
            e.set(qn("w:sz"), str(sz))
            e.set(qn("w:space"), "0")
            e.set(qn("w:color"), color)
            b.append(e)
        tblPr.insert_element_before(b, "w:shd", "w:tblLayout", "w:tblCellMar",
                                    "w:tblLook", "w:tblCaption", "w:tblDescription", "w:tblPrChange")

    # ---------------------------------------------------------------- gambar
    def figure(self, path, caption, width=16.2):
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(path, width=Cm(width))
        self.fig_i += 1
        c = self.doc.add_paragraph()
        c.alignment = WD_ALIGN_PARAGRAPH.CENTER
        c.paragraph_format.space_after = Pt(9)
        r = c.add_run(f"Gambar {self.ch}.{self.fig_i}  \u00b7  {caption}")
        r.italic = True
        r.font.size = Pt(8.4)
        r.font.color.rgb = RGBColor.from_string(MUT)

    # ---------------------------------------------------------------- kartu
    def cards(self, items, cols=3):
        """items: list of (angka, label, catatan)"""
        rows = (len(items) + cols - 1) // cols
        t = self.doc.add_table(rows=rows, cols=cols)
        t.autofit = False
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        w = 16.6 / cols
        self._cell_margins(t, 120, 120, 120, 120)
        for i, (big, label, note) in enumerate(items):
            r_, c_ = divmod(i, cols)
            cell = t.cell(r_, c_)
            cell.width = Cm(w)
            _shade(cell._tc.get_or_add_tcPr(), BG_G)
            cell.vertical_alignment = 1
            # border tipis
            tcPr = cell._tc.get_or_add_tcPr()
            b = OxmlElement("w:tcBorders")
            for edge in ("top", "left", "bottom", "right"):
                e = OxmlElement(f"w:{edge}")
                e.set(qn("w:val"), "single"); e.set(qn("w:sz"), "4")
                e.set(qn("w:space"), "0"); e.set(qn("w:color"), "FFFFFF")
                b.append(e)
            tcPr.insert_element_before(b, "w:shd")
            par = cell.paragraphs[0]
            par.paragraph_format.space_after = Pt(0)
            par.alignment = WD_ALIGN_PARAGRAPH.CENTER
            par.paragraph_format.line_spacing = 1.0
            r = par.add_run(big)
            r.bold = True; r.font.size = Pt(17); r.font.color.rgb = RGBColor.from_string(G2)
            r.add_break()
            r = par.add_run(label)
            r.bold = True; r.font.size = Pt(8.2); r.font.color.rgb = RGBColor.from_string(D)
            if note:
                r.add_break()
                r = par.add_run(note)
                r.font.size = Pt(7.4); r.font.color.rgb = RGBColor.from_string(MUT)
        self.spacer(8)

    def toc(self):
        par = self.doc.add_paragraph()
        par.paragraph_format.space_after = Pt(10)
        f1 = OxmlElement("w:fldChar"); f1.set(qn("w:fldCharType"), "begin")
        it = OxmlElement("w:instrText"); it.set(qn("xml:space"), "preserve")
        it.text = 'TOC \\o "1-2" \\h \\z \\u'
        f2 = OxmlElement("w:fldChar"); f2.set(qn("w:fldCharType"), "separate")
        t = OxmlElement("w:t")
        t.text = "Daftar isi sedang disiapkan \u2014 klik kanan lalu pilih Update Field."
        f3 = OxmlElement("w:fldChar"); f3.set(qn("w:fldCharType"), "end")
        run = par.add_run()
        run._r.append(f1); run._r.append(it); run._r.append(f2)
        run._r.append(t); run._r.append(f3)

    def save(self, path):
        self.cleanup()
        self.doc.save(path)

    def cleanup(self):
        """Buang paragraf kosong yang berada tepat sebelum pemisah halaman.

        Paragraf jarak (spacer) setelah tabel bisa terdorong ke halaman baru dan
        menyisakan halaman kosong di depan judul bab.
        """
        body = self.doc.element.body
        kids = list(body.iterchildren())
        for i, el in enumerate(kids):
            if el.tag != qn("w:p"):
                continue
            text = "".join((t.text or "") for t in el.findall(".//" + qn("w:t")))
            has_obj = bool(el.findall(".//" + qn("w:drawing"))) or \
                bool(el.findall(".//" + qn("w:pict")))
            if text.strip() or has_obj:
                continue
            nxt = kids[i + 1] if i + 1 < len(kids) else None
            drop = nxt is None
            if nxt is not None and nxt.tag == qn("w:p"):
                pPr = nxt.find(qn("w:pPr"))
                if pPr is not None and pPr.find(qn("w:pageBreakBefore")) is not None:
                    drop = True
            if drop:
                body.remove(el)
