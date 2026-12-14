# NIMÉKU — Streaming Anime Muse Indonesia

Web streaming anime **gratis, legal, tanpa login** dengan gaya **claymorphism**.
Semua video diputar (embed) langsung dari kanal YouTube resmi
[Muse Indonesia](https://www.youtube.com/@MuseIndonesia) lewat YouTube IFrame API —
tidak ada file video yang dihosting repo ini.

## Isi katalog

| Anime | Season | Versi |
|---|---|---|
| Attack on Titan | S1–S5* (penomoran kontinu Muse: S1 Eps 1–25, S2 26–37, S3 38–59, S4 Final 60–87, S5 Final/The Last Attack 88–94) | Sub Indo (Takarir) + Dub Indonesia |
| Classroom of the Elite | S1–S3 (12 + 13 + 13 episode) | Sub Indo (Takarir) |
| SPY x FAMILY | Season 1 (12 misi) | Dub Indonesia |
| Frieren: Beyond Journey's End | Season 1 | Sub Indo + Dub Indonesia |
| One Punch Man | Season 1–3 (sesuai playlist) | Sub Indo |
| Re:ZERO | Season 2 | Sub Indo |
| Mushoku Tensei | Season 2 | Sub Indo |
| Tokyo Revengers | Season 1 | Sub Indo |
| Mob Psycho 100 | Semua season di playlist | Sub Indo |

\*AoT resmi hanya 4 season TV + final spesial; di playlist Muse episode
dinomori kontinu sampai 94, jadi di sini dibagi S1–S5 agar semua episode
tayang urut tanpa hilang. Dub AoT di playlist Muse saat ini melompati
Season 2 (Eps 26–38) — halaman detail menunjukkannya apa adanya.

## Fitur

- **Beranda** — billboard Attack on Titan, Lanjutkan Menonton (bila ada riwayat)
- **Populer** — seluruh katalog dalam satu grid 2 kolom (kartu horizontal), pencarian, filter genre, urutkan (populer/rating/A–Z/tahun)
- **Favorit** — halaman tersendiri, tersimpan di `localStorage` (tanpa login/akun)
- **Detail** — banner, sinopsis, tab versi Sub/Dub, tab season, daftar episode dengan tanda sudah ditonton
- **Player** — YouTube IFrame API: play/jeda, prev/next lintas season, autoplay-next dengan overlay episode berikutnya, progress episode, mode redup (theater), layar penuh, pintasan keyboard (Spasi, panah, F), daftar episode di sidebar
- Mode gelap/terang, navigasi bawah mobile; claymorphism netral (tanpa emoji di UI)

## Menjalankan lokal

Tidak perlu build step / API key:

```bash
python3 -m http.server 8000
# buka http://localhost:8000
```

## Memperbarui katalog

`assets/js/data.js` digenerate dari playlist publik Muse Indonesia:

```bash
pip install yt-dlp
python3 scripts/generate_data.py
```

## Deploy GitHub Pages

**Live:** https://langzzx123.github.io/muse-anime-streaming-site/

Repo sumber ini **private**. GitHub membatasi Pages untuk repo *private*
hanya untuk akun berbayar (Pro/Team/Enterprise) — API membalas
*"Your current plan does not support GitHub Pages for this repository"*.
Karena itu situs dideploy sebagai salinan statis ke repo publik
[`muse-anime-streaming-site`](https://github.com/Langzzx123/muse-anime-streaming-site)
dengan Pages aktif (`main` / root). Tidak ada secret/API key di kode
ini (100% frontend), jadi salinan publiknya aman.

Sinkronisasi setelah mengubah kode di repo private ini:

```bash
git push origin main   # repo sumber (private)
git push deploy main   # repo Pages (publik) — remote "deploy"
```

Kalau nanti akun upgrade ke Pro, Pages bisa langsung diaktifkan di repo
private ini via *Settings → Pages → Branch `main` / root*.

## Disclaimer

NIMÉKU bukan situs bajakan dan tidak menyimpan/menyediakan file video.
Seluruh episode adalah embed resmi dari kanal Muse Indonesia (Muse Communication).
Poster memakai thumbnail episode dari YouTube. Hak cipta dimiliki pemilik lisensi masing-masing.
