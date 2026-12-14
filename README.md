# NIMÉKU — Streaming Anime Muse Indonesia

Situs ini memutar embed YouTube dari kanal resmi
[Muse Indonesia](https://www.youtube.com/@MuseIndonesia). Tidak ada video yang
disimpan di repo ini. Tidak perlu akun.

## Isi katalog

Satu season dipecah jadi satu judul. Total 20 judul:

| Judul | Jumlah season |
|---|---|
| Attack on Titan | Season 1–5, Sub Indo. Dub Indo ada di S1, S3, S4, S5 |
| Classroom of the Elite | Season 1–4, Sub Indo (S4 juga ada Dub Indo) |
| SPY x FAMILY | Season 1, Dub Indo |
| Frieren | Season 1, Sub Indo dan Dub Indo |
| One Punch Man | Season 1–3, Sub Indo |
| Re:ZERO | Season 2, Sub Indo |
| Mushoku Tensei | Season 2, Sub Indo |
| Tokyo Revengers | Season 1, Sub Indo |
| Mob Psycho 100 | Season 1–3, Sub Indo |

Catatan soal penomoran Attack on Titan: playlist Muse menomori episode
berurutan dari 1 sampai 94. Pembagiannya di sini: S1 Eps 1–25, S2 26–37,
S3 38–59, S4 60–87, S5 88–94. Dub AoT di playlist Muse tidak punya Eps 26–38.

## Halaman

- **Beranda (`#/`)** — judul utama Attack on Titan Season 1, Lanjutkan menonton bila ada riwayat, 12 judul pertama dari katalog.
- **Daftar Anime (`#/daftar`)** — semua judul. Ada pencarian, filter genre, dan urutan. Kata pencarian bisa dikirim dari kotak cari di header, misalnya `#/daftar?q=frieren`.
- **Detail (`#/anime/<slug-season>`)** — sinopsis, tombol putar, tab versi Sub/Dub bila tersedia, daftar season lain, dan daftar episode.
- **Player (`#/watch/<slug-season>`)** — tombol sebelumnya/berikutnya, putar/jeda, layar penuh, mode redup, switch otomatis lanjut, dan daftar episode. Episode berikutnya bisa menyambung ke season berikutnya.
- **Favorit (`#/favorit`)** — judul yang ditandai, tersimpan di `localStorage`.

Tema default gelap biru-slate; tombol di header untuk tema terang biru muda.
Di HP, grid poster tampil 3 kolom dan navigasi pindah ke bar bawah.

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
