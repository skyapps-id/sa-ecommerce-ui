# Design System — Admin

Dashboard untuk mengelola toko: katalog, stok, pesanan, pelanggan. Prioritasnya informasi padat, cepat dipindai, dan minim gangguan.

Sumber: skill **ui-ux-pro-max** (`--design-system "e-commerce admin dashboard inventory orders" --density 8 --motion 2 --variance 3`), lalu disesuaikan. Token ada di [packages/ui/src/theme.css](../packages/ui/src/theme.css), dipakai juga oleh aplikasi kurir.

## Arah

- **Gaya:** bersih dan padat, dengan indigo toko (sama dengan front) sebagai satu-satunya warna aksen. Halaman berlatar abu lembut, konten di kartu putih supaya ada kedalaman.
- **Mode:** terang sebagai default, gelap bisa dipilih (`mode-watcher`, tombol di topbar). Mode gelap memakai abu netral (zinc), tidak kebiruan.
- **Kepadatan:** padat (jarak 8–32px, teks isi 14px, tombol `h-9`). Dipakai di desktop dengan mouse.
- **Gerak:** sangat halus (150–250ms), mati saat `prefers-reduced-motion`.

## Warna

| Token | Terang | Gelap | Kontras teks |
|---|---|---|---|
| `background` | `#F6F7FB` | `#09090B` | — |
| `card` | `#FFFFFF` | `#141416` | — |
| `foreground` | `#0F172A` | `#FAFAFA` | 17.85 / 18.1 |
| `primary` | `#4338CA` (indigo 700) | `#818CF8` (indigo 400) | teks putih 7.9 / teks `#1E1B4B` 5.36; di kartu gelap 6.17 |
| `accent` / `sidebar-accent` | `#EEF2FF` | `#27272A` | teks `#312E81` 10.22 |
| `muted-foreground` | `#475569` | `#A1A1AA` | 7.08 di latar / 7.18 di kartu gelap |
| `success` / `success-text` | `#15803D` / `#166534` | `#22C55E` / `#4ADE80` | teks di tint 10% minimal 4.5 |
| `warning` / `warning-text` | `#B45309` / `#92400E` | `#FBBF24` | 5.02 / 10.69 |
| `destructive` | `#B91C1C` | `#F87171` | 6.47 / 6.45 |
| `input` | `#8492A6` | `#71717A` | 3.16 / 3.81 (non-teks, 3:1) |
| `chart-1…5` | indigo, cyan, oranye, hijau, fuchsia | versi terang | — |

## Tipografi

- **UI:** Plus Jakarta Sans (variable), dibuat oleh desainer Indonesia, lebih ramah daripada Fira Sans yang terasa teknis.
- **Angka:** harga, stok, dan jumlah memakai `tabular-nums` supaya digitnya sejajar.
- **Kode:** Fira Code hanya untuk SKU, slug, dan ID.

## Pola halaman

- `PageHeader` (judul + deskripsi + tombol aksi) di atas setiap halaman.
- Dashboard hanya menampilkan data asli: jumlah produk aktif, stok menipis (≤ 5), status katalog, dan checklist persiapan toko selama belum selesai.
- Badge status memakai tint lembut (`success`, `warning`, `muted`) dengan titik, tidak blok warna penuh.
- Foto produk selalu di atas petak putih, juga di mode gelap, karena fotonya berlatar putih atau transparan.
- Tabel: skeleton saat memuat, baris kosong yang informatif, pesan error dengan tombol "Coba lagi", pagination `has_more`.
- Form di dalam `Dialog`: label selalu terlihat, error tampil di bawah kolomnya (dari `error.details` API), tombol simpan dikunci saat menyimpan.
- Hapus selalu lewat `AlertDialog` konfirmasi.
- Menu yang belum dibuat tampil dengan label "Segera" dan tidak bisa diklik.
- Angka dashboard tidak dikarang: tampil "-" sampai datanya ada.

## Penyesuaian dari output skill

| Output skill | Dipakai | Alasan |
|---|---|---|
| Default gelap | Terang default, gelap opsional | Admin toko dipakai lama di jam kerja, dan tabel padat lebih mudah dibaca di tema terang. Tema gelap tetap tersedia. |
| Fira Code untuk judul | Plus Jakarta Sans untuk UI, Fira Code hanya untuk kode | Font monospace di judul, label, dan harga membuat UI terasa seperti alat developer. |
| Gaya Swiss monokrom (primary hitam) | Indigo sebagai aksen | Tampilan hitam-putih terasa kaku; satu warna aksen membantu mata menemukan aksi utama dan menu aktif. |
| Pola landing "Real-Time / Operations" | Tidak dipakai | Admin tidak punya landing page. |
| Ring `#FFFFFF` (gelap) | `#818CF8` | Ring putih terlalu menyilaukan di atas kartu gelap; indigo tetap 6.17:1. |
| Latar gelap slate (`#0F172A`) | Zinc netral `#09090B` | Slate terlihat kebiruan. |
