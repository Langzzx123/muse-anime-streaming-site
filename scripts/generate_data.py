#!/usr/bin/env python3
"""
Generate assets/js/data.js from Muse Indonesia YouTube playlists.

Sumber: kanal resmi Muse Indonesia (UCxxnxya_32jcKj4yN1_kD7A)
Tidak butuh YouTube API key. Pakai yt-dlp (pip install yt-dlp) untuk
mengambil daftar video dari playlist publik secara flat.

Pakai cache JSON kalau ada:
  python3 scripts/generate_data.py --cache-dir /path/to/cache
atau fetch langsung:
  python3 scripts/generate_data.py
"""
import argparse, json, os, re, subprocess, sys

CHANNEL_ID = "UCxxnxya_32jcKj4yN1_kD7A"
CACHE = {}

def load_playlist(key, playlist_id, cache_dir):
    cache_file = os.path.join(cache_dir, f"{key}.json") if cache_dir else None
    if cache_file and os.path.exists(cache_file):
        return json.load(open(cache_file))
    out = subprocess.check_output(
        ["yt-dlp", "--flat-playlist", "--dump-single-json", "--no-warnings",
         f"https://www.youtube.com/playlist?list={playlist_id}"],
        timeout=120, text=True)
    data = json.loads(out)
    if cache_file:
        os.makedirs(cache_dir, exist_ok=True)
        open(cache_file, "w").write(out)
    return data

def episodes_from(data):
    eps, bonus = [], []
    for e in data.get("entries") or []:
        vid, title = e.get("id"), e.get("title")
        if not vid or not title:
            continue
        item = {"videoId": vid, "title": title.strip()}
        if "Semua Episode" in title or "[📺" in title:
            item["bonus"] = True
            bonus.append(item)
            continue
        m = re.search(r"(?:Episode|Misi)\s+(\d+)", title, re.I)
        item["n"] = int(m.group(1)) if m else len(eps) + 1
        eps.append(item)
    eps.sort(key=lambda x: x["n"])
    return eps + bonus

def by_id(episodes, vid):
    for e in episodes:
        if e["videoId"] == vid:
            return e
    return None

def range_season(episodes, lo, hi, label, sid):
    sel = [e for e in episodes if e.get("n") is not None and lo <= e["n"] <= hi]
    return {"id": sid, "label": label, "episodes": sel}

def group_by_season_tag(episodes):
    groups, order = {}, []
    for e in episodes:
        m = re.search(r"Season\s+(\d+)", e["title"], re.I)
        key = m.group(1) if m else "1"
        if key not in groups:
            groups[key] = []
            order.append(key)
        groups[key].append(e)
    return [{"id": f"s{k}", "label": f"Season {k}", "episodes": groups[k]} for k in sorted(order, key=int)]

def manual(title, pairs):
    return [{"videoId": v, "title": title, "n": n} for n, v in pairs]

# --- COTE S2/S3 diverifikasi per-episode dari kanal Muse Indonesia via yt-dlp ytsearch ---
COTE_S2 = [(1,"Vhq23ZeWdjc"),(2,"Yf6vHaayXNg"),(3,"qNzNDDai4j8"),(4,"E9-d5lqjkXs"),(5,"2Mfya1IZbh4"),(6,"hARw2IG_dD0"),(7,"LuHYoeJenEw"),(8,"0T1mFVP1BI8"),(9,"lX85lPiIH1g"),(10,"gr0jWTOij5E"),(11,"cWYYqRbVcrs"),(12,"ljolJ4pRhSM"),(13,"mA46Cowqfek")]
COTE_S3 = [(1,"TS0MjoYqW2Y"),(2,"nqHX0NcRmpc"),(3,"Nk5I2D448Ww"),(4,"92ixPsOmnZs"),(5,"oilKRRSNSPM"),(6,"wLVLS-412HQ"),(7,"TxeSj0_YT5E"),(8,"mjjnunQRuXI"),(9,"a01AHux_8hw"),(10,"oKyzdBYXzzo"),(11,"-jIxXlIuXO0"),(12,"o-AyAclH0_A"),(13,"n5HpM6Kv2rk")]

META = [
  dict(id="attack-on-titan", title="Attack on Titan", alt="Shingeki no Kyojin",
       synopsis="Umat manusia berlindung di balik tembok raksasa dari Titan pemakan manusia. Eren Yeager yang kehilangan ibunya bersumpah memusnahkan semua Titan dan mengungkap rahasia di balik tembok, Paradis, dan asal-usul dunia.",
       genres=["Action","Drama","Dark Fantasy","Militer"], year=2013, rating=9.0, rank=1,
       icon="⚔️", gradient=["#ffb199","#e05260"], featured=True),
  dict(id="classroom-of-the-elite", title="Classroom of the Elite", alt="Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e",
       synopsis="Di sekolah elit ANHS, murid dinilai dari poin merit dan kemampuannya. Ayanokoji Kiyotaka — siswa kelas E yang terlihat biasa — menyimpan kecerdasan dan masa lalu kelam. Permainan psikologis, strategi, dan politik sekolah yang dingin dan menegangkan.",
       genres=["Drama","School","Psychological","Thriller"], year=2017, rating=8.7, rank=2,
       icon="🎓", gradient=["#c7d2ff","#8ea2ff"], featured=True),
  dict(id="spy-x-family", title="SPY x FAMILY", alt="Spy x Family Season 1 (Dub Indonesia)",
       synopsis="Agen rahasia Twilight harus membentuk keluarga palsu untuk misi Operation Strix. Tanpa disadari, istrinya pembunuh bayaran dan anak angkatnya seorang telepati. Komedi aksi keluarga paling hangat dan kocak.",
       genres=["Comedy","Action","Family","Slice of Life"], year=2022, rating=8.6, rank=3,
       icon="🕵️", gradient=["#ffd6e8","#7dd6c2"], featured=True),
  dict(id="frieren", title="Frieren: Beyond Journey's End", alt="Sousou no Frieren",
       synopsis="Setelah mengalahkan Raja Iblis, penyihir elf Frieren yang berumur seribu tahun menyadari dirinya tidak pernah benar-benar mengenal pahlawan Himmel yang telah tiada. Perjalanan sunyi penuh haru untuk memahami manusia dan kenangan.",
       genres=["Fantasy","Drama","Adventure"], year=2023, rating=9.3, rank=4,
       icon="🍃", gradient=["#c9f2e4","#a8c8ff"], featured=True),
  dict(id="one-punch-man", title="One Punch Man", alt="One Punch Man",
       synopsis="Saitama, pahlawan yang bisa mengalahkan musuh apa pun dengan satu pukulan, bosan karena terlalu kuat. Komedi superhero absurd dengan pertarungan spektakuler ala Studio Madhouse & J.C.Staff.",
       genres=["Action","Comedy","Superhero"], year=2015, rating=8.5, rank=5,
       icon="👊", gradient=["#ffe3a3","#ff9d7e"]),
  dict(id="rezero", title="Re:ZERO -Starting Life in Another World-", alt="Re:Zero Season 2",
       synopsis="Subaru Natsuki terlempar ke dunia fantasi dan mendapat kemampuan 'Return by Death' — setiap kali mati, waktu kembali ke titik tertentu. Penderitaan, pilihan mustahil, dan drama psikologis yang mencekam.",
       genres=["Isekai","Drama","Thriller","Fantasy"], year=2016, rating=8.2, rank=6,
       icon="⏰", gradient=["#d9c8ff","#ffb3d1"]),
  dict(id="mushoku-tensei", title="Mushoku Tensei: Jobless Reincarnation", alt="Season 2",
       synopsis="Pria pengangguran bereinkarnasi sebagai Rudeus Greyrat di dunia sihir dan pedang. Kisah pertumbuhan dari nol dengan animasi memukau, politik, petualangan, dan drama keluarga yang kompleks.",
       genres=["Isekai","Fantasy","Drama","Adventure"], year=2021, rating=8.3, rank=7,
       icon="🪄", gradient=["#bfe3ff","#c9f2ff"]),
  dict(id="tokyo-revengers", title="Tokyo Revengers", alt="Tokyo Revengers Season 1",
       synopsis="Takemichi Hanagaki melakukan time-leap 12 tahun untuk menyelamatkan Hinata dan mengubah masa depan geng Tokyo Manji. Drama aksi geng, persahabatan, dan penyesalan yang bikin emosional.",
       genres=["Action","Drama","Time Travel"], year=2021, rating=8.0, rank=8,
       icon="🏍️", gradient=["#bfefff","#ffd1e8"]),
  dict(id="mob-psycho-100", title="Mob Psycho 100", alt="Mob Psycho 100",
       synopsis="Shigeo 'Mob' Kageyama adalah esper kuat yang hanya ingin hidup normal. Saat emosinya mencapai 100%, bahaya meledak. Anime aksi-komedi-supernatural Studio Bones dengan visual ekspresif dan hati yang hangat.",
       genres=["Action","Comedy","Supernatural"], year=2016, rating=8.5, rank=9,
       icon="🔮", gradient=["#d3ffd8","#fff3b0"]),
]
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache-dir", default=os.environ.get("ANIME_CACHE_DIR", ""))
    ap.add_argument("--out", default="assets/js/data.js")
    args = ap.parse_args()
    cache = args.cache_dir or None

    aot_sub = episodes_from(load_playlist("aot_sub", "PLPanbgyToztZJLy-bGH_tD6rA1ObhW7iz", cache))
    aot_dub = episodes_from(load_playlist("aot_dub", "PLPanbgyToztZ-o4DoplaE4gSne2ZvBIBT", cache))
    cote_s1 = episodes_from(load_playlist("cote_s1", "PLPanbgyToztZBmp90FrnrDGXDDu5J6-LR", cache))
    spy = episodes_from(load_playlist("spyxfamily_s1_dub", "PLY09z2o6gYBrK8c3xP-hHAYQVRmexvYUx", cache))
    fri_sub = episodes_from(load_playlist("frieren_sub", "PLPanbgyToztZ7OBDPkXwBuhPvgd5OBZ70", cache))
    fri_dub = episodes_from(load_playlist("frieren_dub", "PLPanbgyTozta_sqO4G_r9e0XZPExVPNKd", cache))
    mushoku = episodes_from(load_playlist("mushoku_s2", "PLPanbgyToztZA6kgADtbTIR4-G-EXDeih", cache))
    rezero = episodes_from(load_playlist("rezero_s2", "PLPanbgyToztYThySIw-tvX8O3J-NHhMAT", cache))
    opm = episodes_from(load_playlist("onepunch", "PLPanbgyToztaXLViGiE8Tzu_h5GWrlV04", cache))
    tokyo = episodes_from(load_playlist("tokyorev", "PLPanbgyToztZQQeguoqidZEcxlmbRSlSC", cache))
    mob = episodes_from(load_playlist("mobpsycho", "PLPanbgyToztZRzP5dkn8dVWL_OAPEaciO", cache))

    # AoT: penomoran Muse kontinu. S1 1-25, S2 26-37, S3 38-59, S4 Final 60-87, S5/Final 88-89 (+bonus)
    def aot_seasons(eps):
        bonus = [e for e in eps if e.get("bonus")]
        out = [
            range_season(eps, 1, 25, "Season 1", "s1"),
            range_season(eps, 26, 37, "Season 2", "s2"),
            range_season(eps, 38, 59, "Season 3", "s3"),
            range_season(eps, 60, 87, "Season 4: The Final Season", "s4"),
            range_season(eps, 88, 94, "Season 5: Final — The Last Attack", "s5"),
        ]
        if bonus:
            out[-1]["episodes"] = out[-1]["episodes"] + bonus
        return out

    sources = {
        "attack-on-titan": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztZJLy-bGH_tD6rA1ObhW7iz","seasons":aot_seasons(aot_sub)},
            {"id":"dub","label":"Dub Indonesia","playlistId":"PLPanbgyToztZ-o4DoplaE4gSne2ZvBIBT","seasons":aot_seasons(aot_dub)},
        ],
        "classroom-of-the-elite": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztZBmp90FrnrDGXDDu5J6-LR","seasons":[
                {"id":"s1","label":"Season 1","episodes":cote_s1},
                {"id":"s2","label":"Season 2","episodes":[{"videoId":v,"title":f"Classroom of the Elite S2 - Episode {n:02d} [Takarir Indonesia]","n":n} for n,v in COTE_S2]},
                {"id":"s3","label":"Season 3","episodes":[{"videoId":v,"title":f"Classroom Of The Elite S3 - Episode {n:02d} [Takarir Indonesia]","n":n} for n,v in COTE_S3]},
            ]},
        ],
        "spy-x-family": [
            {"id":"dub","label":"Dub Indonesia","playlistId":"PLY09z2o6gYBrK8c3xP-hHAYQVRmexvYUx","seasons":[{"id":"s1","label":"Season 1","episodes":spy}]},
        ],
        "frieren": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztZ7OBDPkXwBuhPvgd5OBZ70","seasons":[{"id":"s1","label":"Season 1","episodes":fri_sub}]},
            {"id":"dub","label":"Dub Indonesia","playlistId":"PLPanbgyTozta_sqO4G_r9e0XZPExVPNKd","seasons":[{"id":"s1","label":"Season 1","episodes":fri_dub}]},
        ],
        "one-punch-man": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztaXLViGiE8Tzu_h5GWrlV04","seasons":group_by_season_tag(opm)},
        ],
        "rezero": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztYThySIw-tvX8O3J-NHhMAT","seasons":[{"id":"s2","label":"Season 2","episodes":rezero}]},
        ],
        "mushoku-tensei": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztZA6kgADtbTIR4-G-EXDeih","seasons":[{"id":"s2","label":"Season 2","episodes":mushoku}]},
        ],
        "tokyo-revengers": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztZQQeguoqidZEcxlmbRSlSC","seasons":[{"id":"s1","label":"Season 1","episodes":tokyo}]},
        ],
        "mob-psycho-100": [
            {"id":"sub","label":"Sub Indo (Takarir)","playlistId":"PLPanbgyToztZRzP5dkn8dVWL_OAPEaciO","seasons":[{"id":"all","label":"Semua Season di Playlist","episodes":mob}]},
        ],
    }

    catalog = []
    for m in META:
        srcs = sources[m["id"]]
        total = sum(len(s["episodes"]) for src in srcs for s in src["seasons"])
        first_vid = next((e["videoId"] for src in srcs for s in src["seasons"] for e in s["episodes"] if not e.get("bonus")), None)
        item = dict(m)
        item["sources"] = srcs
        item["episodeCount"] = sum(len(s["episodes"]) for s in srcs[0]["seasons"])
        item["posterVideoId"] = first_vid
        catalog.append(item)

    payload = {
        "channel": {
            "name": "Muse Indonesia",
            "id": CHANNEL_ID,
            "url": "https://www.youtube.com/@MuseIndonesia",
            "uploadsPlaylistId": "PLPanbgyToztYv2b8xOVqPBfQQAnwjbB0k",
        },
        "generatedNote": "Dibuat dari playlist publik Muse Indonesia. Video di-embed dari YouTube resmi; tidak ada file video yang dihosting situs ini.",
        "anime": catalog,
    }
    js = "// AUTO-GENERATED oleh scripts/generate_data.py — jangan edit manual.\n"
    js += "window.MUSE_CATALOG = " + json.dumps(payload, ensure_ascii=False, indent=1) + ";\n"
    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    open(args.out, "w").write(js)
    for a in catalog:
        print(a["id"], a["episodeCount"], "eps")

if __name__ == "__main__":
    main()
