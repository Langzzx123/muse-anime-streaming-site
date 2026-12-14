#!/usr/bin/env python3
"""
Generate assets/js/data.js dari playlist publik Muse Indonesia.

Satu season = satu katalog. Contoh: "Attack on Titan Season 1" dan
"Attack on Titan Season 2" adalah dua judul terpisah di daftar anime.

Tidak butuh YouTube API key. Butuh yt-dlp untuk mengambil daftar video:
  pip install yt-dlp
  python3 scripts/generate_data.py
atau pakai cache JSON:
  python3 scripts/generate_data.py --cache-dir /path/to/cache
"""
import argparse, json, os, re, subprocess

CHANNEL_ID = "UCxxnxya_32jcKj4yN1_kD7A"

def load_playlist(key, playlist_id, cache_dir):
    cache_file = os.path.join(cache_dir, f"{key}.json") if cache_dir else None
    if cache_file and os.path.exists(cache_file):
        return json.load(open(cache_file))
    out = subprocess.check_output(
        ["yt-dlp", "--flat-playlist", "--dump-single-json", "--no-warnings",
         f"https://www.youtube.com/playlist?list={playlist_id}"],
        timeout=120, text=True)
    if cache_file:
        os.makedirs(cache_dir, exist_ok=True)
        open(cache_file, "w").write(out)
    return json.loads(out)

def episodes_from(data):
    eps, bonus = [], []
    for e in data.get("entries") or []:
        vid, title = e.get("id"), e.get("title")
        if not vid or not title:
            continue
        clean = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]", "", title)
        clean = re.sub(r"\s+", " ", clean).strip()
        item = {"videoId": vid, "title": clean}
        if "Semua Episode" in title or "[📺" in title:
            item["bonus"] = True
            bonus.append(item)
            continue
        m = re.search(r"(?:Episode|Misi)\s+(\d+)", title, re.I)
        item["n"] = int(m.group(1)) if m else None
        eps.append(item)
    eps.sort(key=lambda x: (x["n"] is None, x["n"] or 0))
    return eps + bonus

def range_eps(eps, lo, hi):
    return [e for e in eps if e.get("n") is not None and lo <= e["n"] <= hi]

def manual(title_fmt, pairs):
    return [{"videoId": v, "title": title_fmt.format(n=n), "n": n} for n, v in pairs]

# COTE S2/S3/S4 (Takarir) diverifikasi per episode dari kanal Muse Indonesia via yt-dlp ytsearch.
COTE_S2 = [(1,"Vhq23ZeWdjc"),(2,"Yf6vHaayXNg"),(3,"qNzNDDai4j8"),(4,"E9-d5lqjkXs"),(5,"2Mfya1IZbh4"),(6,"hARw2IG_dD0"),(7,"LuHYoeJenEw"),(8,"0T1mFVP1BI8"),(9,"lX85lPiIH1g"),(10,"gr0jWTOij5E"),(11,"cWYYqRbVcrs"),(12,"ljolJ4pRhSM"),(13,"mA46Cowqfek")]
COTE_S3 = [(1,"TS0MjoYqW2Y"),(2,"nqHX0NcRmpc"),(3,"Nk5I2D448Ww"),(4,"92ixPsOmnZs"),(5,"oilKRRSNSPM"),(6,"wLVLS-412HQ"),(7,"TxeSj0_YT5E"),(8,"mjjnunQRuXI"),(9,"a01AHux_8hw"),(10,"oKyzdBYXzzo"),(11,"-jIxXlIuXO0"),(12,"o-AyAclH0_A"),(13,"n5HpM6Kv2rk")]
# S4 Takarir: video pertama berisi Episode 01-04 sekaligus; Episode 10 tidak ada video terpisah di Takarir.
COTE_S4_SUB = [
    {"videoId":"e8iZuOZ9eiE","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 01 - 04 [Takarir Indonesia]","n":1},
    {"videoId":"jKkP2qiDiFo","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 05 [Takarir Indonesia]","n":5},
    {"videoId":"kW9xMkTGb8c","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 06 [Takarir Indonesia]","n":6},
    {"videoId":"zdEm8qohGVA","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 07 [Takarir Indonesia]","n":7},
    {"videoId":"oOK9_xrAHWI","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 08 [Takarir Indonesia]","n":8},
    {"videoId":"TeqLv2u9Y5U","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 09 [Takarir Indonesia]","n":9},
    {"videoId":"R4gq-pFDk04","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 11 [Takarir Indonesia]","n":11},
    {"videoId":"4jOc-cBhjlc","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 12 [Takarir Indonesia]","n":12},
    {"videoId":"QceeRr8jP4Q","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 13 [Takarir Indonesia]","n":13},
    {"videoId":"dOmD1nx8FR0","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 14 [Takarir Indonesia]","n":14},
    {"videoId":"uePGCUXeFjI","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 15 [Takarir Indonesia]","n":15},
    {"videoId":"URihJo2xXmg","title":"CLASSROOM OF THE ELITE 4th Season: Second Year, First Semester - Episode 16 [Takarir Indonesia]","n":16},
    {"videoId":"Lz0IZNTA600","title":"[Complete Series] Classroom of the Elite 4th Season [Takarir Indonesia]","bonus":True},
]

# Sinopsis ditulis pendek dan apa adanya, satu-dua kalimat per judul.
SERIES = {
  "attack-on-titan": dict(
    baseTitle="Attack on Titan", alt="Shingeki no Kyojin",
    synopsis="Manusia tinggal di dalam tembok karena Titan ada di luar. Eren masuk pasukan pengintai setelah ibunya tewas oleh Titan. Dari situ ia mencari tahu asal Titan dan rahasia di balik tembok.",
    genres=["Aksi","Drama","Militer"], rating=9.0),
  "classroom-of-the-elite": dict(
    baseTitle="Classroom of the Elite", alt="Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e",
    synopsis="Di sekolah ANHS, semua dinilai dengan poin. Kelas E adalah kelas yang dianggap gagal. Ayanokoji yang terlihat biasa saja ternyata tidak. Ujian di sekolah ini selalu jadi adu strategi antar kelas.",
    genres=["Drama","Sekolah","Psikologis"], rating=8.7),
  "spy-x-family": dict(
    baseTitle="SPY x FAMILY", alt="Spy x Family",
    synopsis="Agen Twilight ditugaskan membentuk keluarga pura-pura demi sebuah misi. Istrinya ternyata pembunuh bayaran, anak angkatnya bisa membaca pikiran. Masing-masing menyembunyikan rahasia dari keluarga lain.",
    genres=["Aksi","Komedi","Keluarga"], rating=8.6),
  "frieren": dict(
    baseTitle="Frieren", alt="Frieren: Beyond Journey's End",
    synopsis="Frieren adalah penyihir elf yang hidup lebih dari seribu tahun. Setelah Raja Iblis kalah dan Himmel meninggal, ia menyesal karena tidak pernah mengenal Himmel lebih dekat. Frieren pun berjalan lagi untuk belajar memahami manusia.",
    genres=["Fantasi","Drama","Petualangan"], rating=9.3),
  "one-punch-man": dict(
    baseTitle="One Punch Man", alt="One Punch Man",
    synopsis="Saitama bisa mengalahkan musuh apa pun dalam satu pukulan, sampai ia bosan jadi terlalu kuat. Ceritanya tentang pahlawan yang tetap harus mengurus hal-hal sepele setiap hari.",
    genres=["Aksi","Komedi","Superhero"], rating=8.5),
  "rezero": dict(
    baseTitle="Re:ZERO", alt="Re:Zero kara Hajimeru Isekai Seikatsu",
    synopsis="Subaru terlempar ke dunia lain dan selalu kembali ke waktu sebelum ia mati setiap kali tewas. Ia mengulang momen yang sama sampai menemukan cara menyelamatkan semua orang.",
    genres=["Isekai","Drama","Fantasi"], rating=8.2),
  "mushoku-tensei": dict(
    baseTitle="Mushoku Tensei", alt="Mushoku Tensei: Jobless Reincarnation",
    synopsis="Rudeus bereinkarnasi ke dunia sihir sebagai bayi. Dari nol ia belajar sihir dan pedang, lalu tumbuh sambil menghadapi keluarga dan masa lalunya.",
    genres=["Isekai","Fantasi","Drama"], rating=8.3),
  "tokyo-revengers": dict(
    baseTitle="Tokyo Revengers", alt="Tokyo Revengers",
    synopsis="Takemichi kembali dua belas tahun ke masa lalu. Ia memakai itu untuk menyelamatkan Hinata dan mengubah geng Tokyo Manji yang dulu ia ikuti.",
    genres=["Aksi","Drama","Perjalanan Waktu"], rating=8.0),
  "mob-psycho-100": dict(
    baseTitle="Mob Psycho 100", alt="Mob Psycho 100",
    synopsis="Mob adalah anak SMP dengan kekuatan esper yang besar, tapi ia berusaha hidup seperti anak biasa. Kalau emosinya penuh, kekuatannya tidak terkendali.",
    genres=["Aksi","Komedi","Supranatural"], rating=8.5),
}

def make_entry(order, series_id, season_num, season_label, year, sources):
    s = SERIES[series_id]
    slug = re.sub(r"[^a-z0-9]+", "-", f"{series_id} season {season_num}".lower()).strip("-")
    clean_sources = []
    for src in sources:
        if src["episodes"]:
            clean_sources.append(src)
    if not clean_sources:
        return None
    first = clean_sources[0]
    poster = next((e["videoId"] for e in first["episodes"] if not e.get("bonus")), None)
    count = max(sum(1 for e in s["episodes"] if not e.get("bonus")) for s in clean_sources)
    return {
        "id": slug,
        "seriesId": series_id,
        "baseTitle": s["baseTitle"],
        "alt": s["alt"],
        "title": f"{s['baseTitle']} {season_label}".strip(),
        "seasonLabel": season_label,
        "seasonNum": season_num,
        "synopsis": s["synopsis"],
        "genres": s["genres"],
        "year": year,
        "rating": s["rating"],
        "order": order,
        "posterVideoId": poster,
        "episodeCount": count,
        "sources": clean_sources,
    }

def src(sid, label, short, playlist, episodes):
    return {"id": sid, "label": label, "shortLabel": short, "playlistId": playlist, "episodes": episodes}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache-dir", default=os.environ.get("ANIME_CACHE_DIR", ""))
    ap.add_argument("--out", default="assets/js/data.js")
    args = ap.parse_args()
    cache = args.cache_dir or None

    def load(key, pid):
        return episodes_from(load_playlist(key, pid, cache))

    aot_sub_all = load("aot_sub", "PLPanbgyToztZJLy-bGH_tD6rA1ObhW7iz")
    aot_dub_all = load("aot_dub", "PLPanbgyToztZ-o4DoplaE4gSne2ZvBIBT")
    cote_s1 = load("cote_s1", "PLPanbgyToztZBmp90FrnrDGXDDu5J6-LR")
    cote_s4_dub = load("cote_s4_dub", "PLPanbgyToztY2gEO4VNuiiXS3CtHum6fr")
    spy = load("spyxfamily_s1_dub", "PLY09z2o6gYBrK8c3xP-hHAYQVRmexvYUx")
    fri_sub = load("frieren_sub", "PLPanbgyToztZ7OBDPkXwBuhPvgd5OBZ70")
    fri_dub = load("frieren_dub", "PLPanbgyTozta_sqO4G_r9e0XZPExVPNKd")
    mushoku = load("mushoku_s2", "PLPanbgyToztZA6kgADtbTIR4-G-EXDeih")
    rezero = load("rezero_s2", "PLPanbgyToztYThySIw-tvX8O3J-NHhMAT")
    opm_all = load("onepunch", "PLPanbgyToztaXLViGiE8Tzu_h5GWrlV04")
    tokyo = load("tokyorev", "PLPanbgyToztZQQeguoqidZEcxlmbRSlSC")
    mob_all = load("mobpsycho", "PLPanbgyToztZRzP5dkn8dVWL_OAPEaciO")

    entries = []
    def add(*a):
        e = make_entry(len(entries) + 1, *a)
        if e:
            entries.append(e)

    # --- Attack on Titan: S1 1-25, S2 26-37, S3 38-59, S4 60-87, S5 88-94 (penomoran playlist Muse) ---
    aot_defs = [
        (1, "Season 1", 2013, 1, 25),
        (2, "Season 2", 2017, 26, 37),
        (3, "Season 3", 2018, 38, 59),
        (4, "Season 4: The Final Season", 2020, 60, 87),
        (5, "Season 5: Final", 2023, 88, 94),
    ]
    for num, label, year, lo, hi in aot_defs:
        sub_eps = range_eps(aot_sub_all, lo, hi)
        dub_eps = range_eps(aot_dub_all, lo, hi)
        if num == 1:
            sub_eps = sub_eps + [e for e in aot_sub_all if e.get("bonus")]
            dub_eps = dub_eps + [e for e in aot_dub_all if e.get("bonus")]
        add("attack-on-titan", num, label, year, [
            src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZJLy-bGH_tD6rA1ObhW7iz", sub_eps),
            src("dub", "Dub Indonesia", "Dub Indo", "PLPanbgyToztZ-o4DoplaE4gSne2ZvBIBT", dub_eps),
        ])

    # --- Classroom of the Elite S1-S4 ---
    add("classroom-of-the-elite", 1, "Season 1", 2017, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZBmp90FrnrDGXDDu5J6-LR", cote_s1)])
    add("classroom-of-the-elite", 2, "Season 2", 2022, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZBmp90FrnrDGXDDu5J6-LR",
            manual("Classroom of the Elite S2 - Episode {n:02d} [Takarir Indonesia]", COTE_S2))])
    add("classroom-of-the-elite", 3, "Season 3", 2024, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZBmp90FrnrDGXDDu5J6-LR",
            manual("Classroom Of The Elite S3 - Episode {n:02d} [Takarir Indonesia]", COTE_S3))])
    add("classroom-of-the-elite", 4, "Season 4", 2026, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztY2gEO4VNuiiXS3CtHum6fr", COTE_S4_SUB),
        src("dub", "Dub Indonesia", "Dub Indo", "PLPanbgyToztY2gEO4VNuiiXS3CtHum6fr", cote_s4_dub)])

    # --- SPY x FAMILY Season 1 (Dub) ---
    add("spy-x-family", 1, "Season 1", 2022, [
        src("dub", "Dub Indonesia", "Dub Indo", "PLY09z2o6gYBrK8c3xP-hHAYQVRmexvYUx", spy)])

    # --- Frieren Season 1 ---
    add("frieren", 1, "Season 1", 2023, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZ7OBDPkXwBuhPvgd5OBZ70", fri_sub),
        src("dub", "Dub Indonesia", "Dub Indo", "PLPanbgyTozta_sqO4G_r9e0XZPExVPNKd", fri_dub)])

    # --- One Punch Man per season berdasarkan keterangan (Season X) di judul --- 
    def opm_group(num):
        out = []
        for e in opm_all:
            m = re.search(r"Season\s+(\d+)", e["title"], re.I)
            g = int(m.group(1)) if m else 1
            if g == num:
                out.append(e)
        return out
    for num, year in [(1, 2015), (2, 2019), (3, 2025)]:
        eps = opm_group(num)
        eps = [e for e in eps if not e.get("bonus")] + [e for e in eps if e.get("bonus")]
        add("one-punch-man", num, f"Season {num}", year, [
            src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztaXLViGiE8Tzu_h5GWrlV04", eps)])

    # --- Re:ZERO Season 2, Mushoku Tensei Season 2, Tokyo Revengers Season 1 ---
    add("rezero", 2, "Season 2", 2020, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztYThySIw-tvX8O3J-NHhMAT", rezero)])
    # judul katalog Re:ZERO dibuat pendek di kartu
    entries[-1]["title"] = "Re:ZERO Season 2"
    add("mushoku-tensei", 2, "Season 2", 2023, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZA6kgADtbTIR4-G-EXDeih", mushoku)])
    add("tokyo-revengers", 1, "Season 1", 2021, [
        src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZQQeguoqidZEcxlmbRSlSC", tokyo)])

    # --- Mob Psycho 100: kelompokkan dari judul "Mob Psycho 100 II/III" ---
    def mob_group(num):
        out = []
        for e in mob_all:
            t = e["title"]
            if "Mob Psycho 100 III" in t:
                g = 3
            elif "Mob Psycho 100 II" in t:
                g = 2
            else:
                g = 1
            if g == num:
                ee = dict(e)
                if "OVA" in t:
                    ee["n"] = None
                out.append(ee)
        normal = [e for e in out if not e.get("bonus")]
        normal.sort(key=lambda x: (x["n"] is None, x["n"] or 0))
        return normal + [e for e in out if e.get("bonus")]
    for num, year in [(1, 2016), (2, 2019), (3, 2022)]:
        add("mob-psycho-100", num, f"Season {num}", year, [
            src("sub", "Sub Indo", "Sub Indo", "PLPanbgyToztZRzP5dkn8dVWL_OAPEaciO", mob_group(num))])

    payload = {
        "channel": {
            "name": "Muse Indonesia",
            "id": CHANNEL_ID,
            "url": "https://www.youtube.com/@MuseIndonesia",
        },
        "anime": entries,
    }
    js = "// AUTO-GENERATED oleh scripts/generate_data.py — jangan edit manual.\n"
    js += "window.MUSE_CATALOG = " + json.dumps(payload, ensure_ascii=False, indent=1) + ";\n"
    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    open(args.out, "w").write(js)
    for a in entries:
        print(a["order"], a["title"], "| eps:", a["episodeCount"], "| versi:", ",".join(s["id"] for s in a["sources"]))

if __name__ == "__main__":
    main()
