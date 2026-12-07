# -*- coding: utf-8 -*-
"""Membuat gambar-gambar untuk dokumen Word (Panduan Model Simulasi Buncis)."""
import json, os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Rectangle
import numpy as np

OUT = "_fig"
os.makedirs(OUT, exist_ok=True)

G = "#15803D"; D = "#0A2018"; S = "#0EA5E9"; A = "#D97706"; R = "#B91C1C"
GRAY = "#94A3B8"; LG = "#DCFCE7"; BG = "#F8FAF9"; INK = "#1F2937"

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 8.2,
    "axes.edgecolor": GRAY, "axes.linewidth": .7,
    "axes.labelcolor": "#334155", "xtick.color": "#475569", "ytick.color": "#475569",
    "axes.spines.top": False, "axes.spines.right": False,
    "figure.dpi": 220, "savefig.dpi": 220,
    "savefig.bbox": "tight", "savefig.pad_inches": 0.04,
})

def rbox(ax, x, y, w, h, fc, ec, lw=1.0, r=0.08, z=2, alpha=1.0):
    p = FancyBboxPatch((x, y), w, h, boxstyle=f"round,pad=0,rounding_size={r}",
                       linewidth=lw, edgecolor=ec, facecolor=fc, zorder=z, alpha=alpha)
    ax.add_patch(p); return p

def arrow(ax, x1, y1, x2, y2, color=G, lw=1.4, style="-|>", ls="-", rad=0.0):
    a = FancyArrowPatch((x1, y1), (x2, y2), arrowstyle=style, mutation_scale=11,
                        color=color, lw=lw, linestyle=ls, shrinkA=0, shrinkB=0,
                        connectionstyle=f"arc3,rad={rad}", zorder=3)
    ax.add_patch(a)

# ---------------------------------------------------------------- 1. pipeline
def fig_pipeline():
    fig, ax = plt.subplots(figsize=(6.3, 5.05))
    ax.set_xlim(0, 10); ax.set_ylim(0, 10); ax.axis("off")
    rows = [
        ("0", "Pra-pemrosesan cuaca",
         "Satuan diseragamkan, tanggal tanam digeser +3 hari,\nbaris kosong dan nilai aneh dibuang."),
        ("1", "Fenologi — 5 fase (thermal unit)",
         "Suhu harian diubah menjadi \u201cstopwatch panas\u201d:\n76 + 306 + 79 + 392 + 119 = 972 \u00b0C\u00b7hari."),
        ("2", "Neraca air harian",
         "Hujan \u2192 intersepsi \u2192 limpasan \u2192 isi tanah 300 mm.\nEvaporasi Ritchie + cekaman air (WDF)."),
        ("3", "Pertumbuhan biomassa",
         "Cahaya diserap kanopi \u2192 RUE \u2192 biomassa, dikurangi\nrespirasi, lalu dibagi ke daun, batang, akar, polong."),
        ("4", "Hasil polong segar",
         "Polong kering \u00d7 10 (kadar air 90%) \u2192 ton/ha,\nlalu dibandingkan dengan angka BPS."),
    ]
    ys = [8.55, 6.85, 5.15, 3.45, 1.75]
    # garis penghubung
    ax.plot([1.02, 1.02], [ys[-1] + .35, ys[0] - .35], color="#BBE5CC", lw=3, zorder=1)
    for (num, title, sub), y in zip(rows, ys):
        rbox(ax, 1.45, y - .62, 8.25, 1.24, "#FFFFFF", "#D7E3DA", lw=1.0, r=.09)
        rbox(ax, 1.45, y - .62, .13, 1.24, G, G, lw=0, r=.0, z=3)
        ax.add_patch(plt.Circle((1.02, y), .40, color=G, zorder=4, lw=0))
        ax.text(1.02, y, num, color="white", fontsize=12, fontweight="bold",
                ha="center", va="center", zorder=5)
        ax.text(1.78, y + .30, title, color=D, fontsize=9.6, fontweight="bold", va="center")
        ax.text(1.78, y - .28, sub, color="#475569", fontsize=7.5, va="center", linespacing=1.45)
    ax.text(.15, 9.65, "ALUR MESIN SIMULASI (satu tahun tanam, dihitung hari demi hari)",
            color=G, fontsize=7.4, fontweight="bold")
    fig.savefig(os.path.join(OUT, "fig_pipeline.png")); plt.close(fig)

# ---------------------------------------------------------------- 2. 8 langkah
def fig_langkah():
    fig, ax = plt.subplots(figsize=(6.3, 3.05))
    ax.set_xlim(0, 10); ax.set_ylim(0, 4.6); ax.axis("off")
    steps = [
        ("1", "Rumuskan\nmasalah", "Hasil panen?\nTanggal tanam?"),
        ("2", "Kumpulkan\ndata", "Cuaca 30 th +\nBPS 2011\u20132024"),
        ("3", "Susun\nkerangka", "Diagram kotak:\nair, cahaya, organ"),
        ("4", "Tulis\npersamaan", "ETo, RUE, WDF,\nrespirasi, partisi"),
        ("5", "Buat\nkode", "5 file JavaScript\n+ 1 halaman web"),
        ("6", "Kalibrasi", "Cari RUE terbaik;\n1 parameter saja"),
        ("7", "Validasi &\nuji", "LOO, 2024, baseline,\nprakiraan mundur"),
        ("8", "Pakai &\njelaskan", "9 tab, laporan,\nbatas model"),
    ]
    w, h = 2.28, 1.28
    for i, (n, t, s) in enumerate(steps):
        col, row = i % 4, i // 4
        x = .12 + col * 2.48
        y = 2.55 - row * 2.15
        rbox(ax, x, y, w, h, "#FFFFFF" if row == 0 else BG, "#D7E3DA", lw=.9, r=.10)
        ax.add_patch(plt.Circle((x + .26, y + h - .26), .19, color=G if row == 0 else S, zorder=4))
        ax.text(x + .26, y + h - .26, n, color="white", fontsize=7.6, fontweight="bold",
                ha="center", va="center", zorder=5)
        ax.text(x + .52, y + h - .26, t, color=D, fontsize=7.3, fontweight="bold",
                va="center", linespacing=1.15)
        ax.text(x + .12, y + .15, s, color="#64748B", fontsize=6.4, va="bottom", linespacing=1.35)
        if col < 3:
            arrow(ax, x + w + .02, y + h / 2, x + 2.46, y + h / 2, color="#A7CBB5", lw=1.0)
    # panah baris
    arrow(ax, 9.72, 2.42, 9.72, 0.35, color="#A7CBB5", lw=1.0, rad=-0.0)
    fig.savefig(os.path.join(OUT, "fig_langkah.png")); plt.close(fig)

# ---------------------------------------------------------------- 3. peta data
def fig_peta():
    fig, ax = plt.subplots(figsize=(6.3, 2.55))
    ax.set_xlim(0, 10); ax.set_ylim(0, 4); ax.axis("off")
    cols = [
        ("SUMBER DATA", ["weather_history.js", "cuaca 1996\u20132025", "calib_engine.js", "BPS 2011\u20132024", "pustaka jurnal"], "#F1F5F9", "#94A3B8"),
        ("MESIN INTI", ["sim_engine.js", "pra-pemrosesan", "fenologi \u00b7 air", "biomassa \u00b7 hasil"], LG, G),
        ("LAPIS ANALISIS", ["calib_engine.js", "kalibrasi \u00b7 LOO", "adapt_engine.js", "skenario \u00b7 ekonomi"], "#E0F2FE", S),
        ("TAMPILAN", ["index.html", "app.js", "app_lab.js", "growth.js", "intro.js"], "#FEF3C7", A),
    ]
    x = .22
    for title, items, fc, ec in cols:
        rbox(ax, x, .45, 2.18, 3.0, fc, ec, lw=1.1, r=.10, alpha=.55)
        ax.text(x + 1.09, 3.14, title, ha="center", color=D, fontsize=6.6, fontweight="bold")
        for j, it in enumerate(items):
            bold = it.endswith(".js") or it.endswith(".html")
            ax.text(x + 1.09, 2.72 - j * .44, it, ha="center", color=INK if bold else "#475569",
                    fontsize=6.1 if not bold else 6.4, fontweight="bold" if bold else "normal")
        x += 2.46
        if x < 8:
            arrow(ax, x - .40, 1.95, x - .04, 1.95, color="#94A3B8", lw=1.1)
    fig.savefig(os.path.join(OUT, "fig_peta.png")); plt.close(fig)

# ---------------------------------------------------------------- 4. timeline
def fig_timeline():
    roles = {2011: "lain", 2012: "lain", 2013: "lain",
             2014: "kal", 2015: "kal", 2016: "kal", 2017: "kal",
             2018: "kal", 2019: "kal", 2020: "out", 2021: "kal",
             2022: "kal", 2023: "out", 2024: "val"}
    lab = {"kal": "Kalibrasi", "val": "Validasi", "out": "Outlier", "lain": "Tidak dipakai"}
    col = {"kal": (LG, G, G), "val": ("#E0F2FE", S, S), "out": ("#FEE2E2", R, R),
           "lain": ("#F1F5F9", GRAY, GRAY)}
    fig, ax = plt.subplots(figsize=(6.3, 2.0))
    ax.set_xlim(0, 7); ax.set_ylim(0, 2.6); ax.axis("off")
    for i, y in enumerate(sorted(roles)):
        c, ec, tc = col[roles[y]]
        xx, yy = i % 7, 1.42 - (i // 7) * 1.05
        rbox(ax, xx + .05, yy, .90, .78, c, ec, lw=1.1, r=.07)
        ax.text(xx + .50, yy + .50, str(y), ha="center", va="center", fontsize=9.6,
                fontweight="bold", color=tc)
        ax.text(xx + .50, yy + .21, lab[roles[y]], ha="center", va="center", fontsize=5.9, color="#475569")
    # legenda
    handles = [mpatches.Patch(facecolor=col[k][0], edgecolor=col[k][1], label=lab[k])
               for k in ["kal", "val", "out", "lain"]]
    ax.legend(handles=handles, loc="lower center", ncol=4, frameon=False,
              fontsize=6.6, handlelength=1.1, columnspacing=1.3, bbox_to_anchor=(.5, -.06))
    fig.savefig(os.path.join(OUT, "fig_timeline.png")); plt.close(fig)

# ---------------------------------------------------------------- 5. scatter
def fig_scatter():
    d = json.load(open("_analisis.json"))
    rows = [r for r in d["risiko"] if r["obs"]]
    fig, ax = plt.subplots(figsize=(4.7, 4.05))
    ax.plot([2, 13], [2, 13], color=GRAY, lw=1.0, ls=(0, (4, 3)), zorder=1, label="Garis ideal (1:1)")
    ax.fill_between([2, 13], [2 * .9, 13 * .9], [2 * 1.1, 13 * 1.1], color=LG, alpha=.7, zorder=0,
                    label="Toleransi \u00b110%")
    for r in rows:
        if r["Tahun"] in (2020, 2023):
            ax.scatter(r["obs"], r["pred"], marker="X", s=62, color=R, zorder=5, edgecolor="white", linewidth=.6)
            off = (-4, 15) if r["Tahun"] == 2020 else (-6, 15)
            ax.annotate(str(r["Tahun"]), (r["obs"], r["pred"]), textcoords="offset points",
                        xytext=off, fontsize=7, color=R, fontweight="bold", ha="right")
        elif r["Tahun"] == 2024:
            ax.scatter(r["obs"], r["pred"], s=58, color=S, zorder=5, edgecolor="white", linewidth=.8)
            ax.annotate("2024\n(validasi)", (r["obs"], r["pred"]), textcoords="offset points",
                        xytext=(10, -14), fontsize=7, color="#0369A1", fontweight="bold")
        elif 2014 <= r["Tahun"] <= 2022:
            ax.scatter(r["obs"], r["pred"], s=44, color=G, zorder=4, edgecolor="white", linewidth=.7)
        else:
            ax.scatter(r["obs"], r["pred"], s=34, color=GRAY, zorder=3, edgecolor="white", linewidth=.5)
    ax.set_xlim(4.4, 12.4); ax.set_ylim(4.4, 12.4)
    ax.set_xlabel("Hasil teramati BPS (t/ha)"); ax.set_ylabel("Hasil simulasi model (t/ha)")
    ax.set_xticks([5, 6, 7, 8, 10, 12]); ax.set_yticks([5, 6, 7, 8, 10, 12])
    ax.legend(loc="upper left", fontsize=6.4, frameon=False)
    fig.savefig(os.path.join(OUT, "fig_scatter.png")); plt.close(fig)

# ---------------------------------------------------------------- 6. galat
def fig_galat():
    d = json.load(open("_analisis.json"))
    rows = sorted([r for r in d["risiko"] if r["obs"]], key=lambda r: r["Tahun"])
    yrs = [r["Tahun"] for r in rows]
    err = [(r["pred"] - r["obs"]) / r["obs"] * 100 for r in rows]
    colors = []
    for r, e in zip(rows, err):
        if r["Tahun"] == 2024: colors.append(S)
        elif r["Tahun"] in (2020, 2023): colors.append(R)
        elif 2014 <= r["Tahun"] <= 2022: colors.append(G)
        else: colors.append(GRAY)
    fig, ax = plt.subplots(figsize=(6.3, 2.9))
    ax.axhspan(-10, 10, color=LG, alpha=.8, zorder=0)
    ax.axhline(0, color="#475569", lw=.9, zorder=2)
    bars = ax.bar([str(y) for y in yrs], err, color=colors, width=.66, zorder=3,
                  edgecolor="white", linewidth=.6)
    for b, e in zip(bars, err):
        if abs(e) > 15:
            ax.text(b.get_x() + b.get_width() / 2, e + (2.2 if e > 0 else -3.4),
                    f"{e:+.0f}%", ha="center", fontsize=7, fontweight="bold",
                    color=R if abs(e) > 15 else "#334155")
    ax.set_ylim(-68, 34)
    ax.set_ylabel("Galat model (%)")
    ax.text(.015, .93, "pita hijau = batas wajar \u00b110%", transform=ax.transAxes,
            fontsize=6.6, color=G, va="top")
    ax.tick_params(axis="x", labelsize=6.8)
    ax.set_yticks([-60, -40, -20, 0, 20])
    fig.savefig(os.path.join(OUT, "fig_galat.png")); plt.close(fig)

# ---------------------------------------------------------------- 7. skema
def fig_skema():
    d = json.load(open("_analisis.json"))
    labels = {"utama": "8 tahun normal\n(pilihan utama)", "plus2020": "+ 2020\n(tahun pandemi)",
              "plus2024": "+ 2024\n(tahun hasil tinggi)", "plus2011": "+ 2011\u20132013\n(tahun lama)"}
    sk = [s for s in d["skema"]]
    fig, ax = plt.subplots(figsize=(6.3, 2.55))
    y = np.arange(len(sk))[::-1]
    vals = [s["loo"]["R2"] for s in sk]
    cols = [G, A, A, R]
    ax.axvline(0, color="#475569", lw=.9)
    ax.barh(y, vals, color=cols, height=.56, zorder=3, alpha=.9)
    for yy, v, s in zip(y, vals, sk):
        ax.text(v + (.02 if v >= 0 else -.02), yy, f"R\u00b2 = {v:.3f}", va="center",
                ha="left" if v >= 0 else "right", fontsize=7.8, fontweight="bold",
                color=D if v > 0 else R)
    ax.set_yticks(y); ax.set_yticklabels([labels[s["kode"]] for s in sk], fontsize=7)
    ax.set_xlim(-.72, .92); ax.set_xlabel("R\u00b2 hasil LOO-CV (makin tinggi makin baik)")
    ax.set_xticks([-.6, -.4, -.2, 0, .2, .4, .6, .8])
    fig.savefig(os.path.join(OUT, "fig_skema.png")); plt.close(fig)

# ---------------------------------------------------------------- 8. risiko
def fig_risiko():
    d = json.load(open("_analisis.json"))
    v = np.array([r["pred"] for r in d["risiko"]])
    fig, ax = plt.subplots(figsize=(6.3, 2.75))
    n, bins, patches = ax.hist(v, bins=9, color="#BBF7D0", edgecolor=G, linewidth=.9, zorder=3)
    p10, med, p90 = np.percentile(v, 10), np.median(v), np.percentile(v, 90)
    for x, cc in [(p10, R), (med, D), (p90, S)]:
        ax.axvline(x, color=cc, lw=1.3, ls=(0, (4, 3)), zorder=4)
    ax.text(.02, .96, f"p10 (tahun jelek) = {p10:.2f}", transform=ax.transAxes,
            fontsize=6.8, color=R, va="top", fontweight="bold")
    ax.text(.02, .88, f"median = {med:.2f}", transform=ax.transAxes,
            fontsize=6.8, color=D, va="top", fontweight="bold")
    ax.text(.02, .80, f"p90 (tahun baik) = {p90:.2f}", transform=ax.transAxes,
            fontsize=6.8, color="#0369A1", va="top", fontweight="bold")
    ax.set_ylim(0, 10.4)
    ax.set_xlabel("Hasil simulasi (t/ha), 30 tahun cuaca 1996\u20132025")
    ax.set_ylabel("Jumlah tahun")
    ax.set_xlim(2.5, 7.6)
    fig.savefig(os.path.join(OUT, "fig_risiko.png")); plt.close(fig)

# ---------------------------------------------------------------- 9. monsun
def fig_monsun():
    kode = ["M0", "M1", "M2", "M3", "M4"]
    val = [7.87, 7.52, 7.30, 7.93, 6.51]
    sub = ["historis\n402 ppm", "2030-an\n446 ppm", "2050-an\n502 ppm", "2070-an\n602 ppm", "2080-an\n702 ppm"]
    fig, ax = plt.subplots(figsize=(6.3, 2.75))
    cols = [D, "#2F855A", G, S, R]
    bars = ax.bar(kode, val, color=cols, width=.6, zorder=3, alpha=.92)
    for b, v in zip(bars, val):
        ax.text(b.get_x() + b.get_width() / 2, v + .07, f"{v:.2f}", ha="center",
                fontsize=8.2, fontweight="bold", color=D)
    ax.set_ylim(0, 9.7)
    ax.set_ylabel("Hasil simulasi (t/ha)")
    ax.set_xticks(range(5))
    ax.set_xticklabels([f"{k}\n{s}" for k, s in zip(kode, sub)], fontsize=6.9)
    ax.annotate("CO\u2082 menolong,\npanas menekan", xy=(2.9, 8.24), xytext=(2.45, 9.35),
                fontsize=6.5, color="#0369A1", ha="center", va="top",
                arrowprops=dict(arrowstyle="->", color=S, lw=.9))
    fig.savefig(os.path.join(OUT, "fig_monsun.png")); plt.close(fig)

# ---------------------------------------------------------------- 10. rescue
def fig_rescue():
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(6.3, 2.9), gridspec_kw={"width_ratios": [1, 1.65]})
    # panel kiri
    a1.bar(["Konvensional", "Paket lengkap"], [7.454, 12.630], color=[GRAY, G], width=.55, zorder=3)
    for i, v in enumerate([7.454, 12.630]):
        a1.text(i, v + .2, f"{v:.2f}", ha="center", fontsize=9, fontweight="bold", color=D)
    a1.set_ylim(0, 15.2); a1.set_ylabel("Polong segar (t/ha)")
    a1.set_title("Hasil panen 2024", fontsize=8.2, color=D, pad=6)
    a1.annotate("", xy=(1, 11.9), xytext=(0, 7.7),
                arrowprops=dict(arrowstyle="->", color=G, lw=1.2, connectionstyle="arc3,rad=-.25"))
    a1.text(.52, 10.2, "+69%", color=G, fontsize=9, fontweight="bold", ha="center")
    a1.tick_params(axis="x", labelsize=7.2)
    # panel kanan
    names = ["Konvensional", "+ Mulsa", "+ Pupuk P", "+ Irigasi", "+ PHT", "Paket lengkap"]
    vals = [7.454, 8.561, 16.263, 7.454, 7.838, 12.630]
    cols = [GRAY, "#4ADE80", A, "#CBD5E1", S, G]
    yy = np.arange(len(names))[::-1]
    a2.barh(yy, vals, color=cols, height=.58, zorder=3)
    for y, v in zip(yy, vals):
        a2.text(v + .18, y, f"{v:.2f}", va="center", fontsize=7.2, color=D, fontweight="bold")
    a2.set_yticks(yy); a2.set_yticklabels(names, fontsize=7.2)
    a2.set_xlim(0, 18.5); a2.set_xlabel("Hasil (t/ha) \u2014 satu tuas ditambahkan")
    a2.set_title("Kontribusi tiap tuas", fontsize=8.2, color=D, pad=6)
    a2.text(0, -0.30, "Irigasi tidak menambah hasil karena hujan 2024 sudah cukup.",
            transform=a2.transAxes, ha="left", fontsize=5.9, color="#64748B", style="italic")
    fig.tight_layout(w_pad=1.4)
    fig.savefig(os.path.join(OUT, "fig_rescue.png")); plt.close(fig)

# ---------------------------------------------------------------- 11. harian
def fig_harian():
    d = json.load(open("_harian.json"))
    k = d["konv"]; p = d["paket"]
    hst = [r["hst"] for r in k]
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(6.3, 4.8), sharex=True)
    # panel 1: hujan + lengas tanah
    ax1.bar(hst, [r["ch"] for r in k], color="#BAE6FD", width=.85, zorder=2, label="Hujan (mm)")
    ax1.set_ylabel("Hujan harian (mm)", color="#0369A1")
    ax1.tick_params(axis="y", labelcolor="#0369A1")
    ax1.set_ylim(0, 78)
    ax1b = ax1.twinx()
    ax1b.plot(hst, [r["theta"] for r in k], color=G, lw=1.5, zorder=4, label="Lengas tanah")
    ax1b.plot(hst, [r["theta"] for r in p], color=G, lw=1.0, ls=(0, (3, 2)), zorder=4)
    ax1b.axhline(.38, color="#94A3B8", lw=.7, ls=":", zorder=1)
    ax1b.axhline(.15, color=R, lw=.7, ls=":", zorder=1)
    ax1b.text(24, .385, "kapasitas lapang 0,38", fontsize=5.6, color="#64748B", va="bottom")
    ax1b.text(24, .155, "titik layu 0,15", fontsize=5.6, color=R, va="bottom")
    ax1b.set_ylabel("Lengas tanah (m\u00b3/m\u00b3)", color=G)
    ax1b.tick_params(axis="y", labelcolor=G)
    ax1b.set_ylim(.10, .42)
    ax1b.spines["top"].set_visible(False)
    ax1.set_title("Neraca air 2024 \u2014 konvensional (garis penuh) vs paket lengkap (putus-putus)",
                  fontsize=8.2, color=D, pad=6)
    # panel 2: LAI & hasil
    ax2.plot(hst, [r["lai"] for r in k], color=GRAY, lw=1.4, label="LAI konvensional")
    ax2.plot(hst, [r["lai"] for r in p], color=G, lw=1.6, label="LAI paket lengkap")
    ax2.set_ylabel("Indeks luas daun (LAI)")
    ax2.set_ylim(0, 2.6)
    ax2b = ax2.twinx()
    ax2b.plot(hst, [r["segar"] for r in k], color=A, lw=1.5, ls=(0, (4, 3)), label="Hasil konvensional")
    ax2b.plot(hst, [r["segar"] for r in p], color=R, lw=1.8, label="Hasil paket lengkap")
    ax2b.set_ylabel("Polong segar kumulatif (t/ha)")
    ax2b.set_ylim(0, 14)
    ax2.set_xlabel("Hari setelah tanam (HST)")
    # garis fase
    bounds = []
    for i in range(1, len(k)):
        if k[i]["fase"] != k[i - 1]["fase"]:
            bounds.append(k[i]["hst"])
    for ax in (ax1, ax2):
        for b in bounds:
            ax.axvline(b, color="#CBD5E1", lw=.8, ls=":", zorder=1)
    for i, b in enumerate(bounds + [max(hst) + 1]):
        x0 = 1 if i == 0 else bounds[i - 1]
        ax1.text((x0 + b) / 2, 72, f"F{i+1}", ha="center", fontsize=6.4, color="#94A3B8", fontweight="bold")
    # legenda gabungan
    h1, l1 = ax2.get_legend_handles_labels()
    h2, l2 = ax2b.get_legend_handles_labels()
    ax2.legend(h1 + h2, l1 + l2, loc="upper left", fontsize=6.2, frameon=False, ncol=2,
               handlelength=1.8, columnspacing=1.2)
    ax2.set_title("Pertumbuhan kanopi dan akumulasi hasil", fontsize=8.2, color=D, pad=6)
    ax2.spines["top"].set_visible(False); ax2b.spines["top"].set_visible(False)
    fig.tight_layout(h_pad=1.8)
    fig.savefig(os.path.join(OUT, "fig_harian.png")); plt.close(fig)

for f in [fig_pipeline, fig_langkah, fig_peta, fig_timeline, fig_scatter,
          fig_galat, fig_skema, fig_risiko, fig_monsun, fig_rescue, fig_harian]:
    f(); print("ok", f.__name__)
