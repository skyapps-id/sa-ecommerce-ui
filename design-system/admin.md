# Design System — Admin

Dashboard untuk mengelola toko: katalog, stok, pesanan, pelanggan. Prioritasnya informasi padat, cepat dipindai, dan minim gangguan.

Sumber: skill **ui-ux-pro-max** (`--design-system "e-commerce admin dashboard inventory orders" --density 8 --motion 2 --variance 3`), lalu disesuaikan. Token ada di [admin/src/routes/layout.css](../admin/src/routes/layout.css).

## Arah

- **Gaya:** Minimalism & Swiss. Grid rapi, kontras tinggi, dekorasi seminimal mungkin.
- **Mode:** terang sebagai default, gelap bisa dipilih (`mode-watcher`, tombol di topbar).
- **Kepadatan:** padat (jarak 8–32px, teks isi 14px, tombol `h-9`). Dipakai di desktop dengan mouse.
- **Gerak:** sangat halus (150–250ms), mati saat `prefers-reduced-motion`.

## Warna

| Token | Terang | Gelap | Kontras teks |
|---|---|---|---|
| `background` | `#FFFFFF` | `#0F172A` | — |
| `foreground` | `#0F172A` | `#F8FAFC` | 17.85 / 17.06 |
| `card` | `#FFFFFF` | `#1B2336` | teks gelap 14.98 |
| `primary` | `#0F172A` | `#F8FAFC` | 17.85 / 17.06 |
| `muted-foreground` | `#475569` | `#94A3B8` | 7.58 / 6.96 (5.21 di `muted`) |
| `success` | `#15803D` | `#22C55E` | 5.02 / 7.83 |
| `warning` | `#B45309` | `#FBBF24` | 5.02 / 10.69 |
| `destructive` | `#B91C1C` | `#F87171` | 6.47 / 6.45 |
| `input` | `#8492A6` | `#64748B` | 3.16 / 3.75 (non-teks, 3:1) |
| `chart-1…5` | emerald, blue, orange, violet, cyan | versi terang | — |

## Tipografi

- **UI:** Fira Sans 400–700.
- **Angka dan kode:** Fira Code untuk SKU, slug, ID, harga, dan kolom angka, supaya digitnya sejajar.

## Pola halaman

- `PageHeader` (judul + deskripsi + tombol aksi) di atas setiap halaman.
- Tabel: skeleton saat memuat, baris kosong yang informatif, pesan error dengan tombol "Coba lagi", pagination `has_more`.
- Form di dalam `Dialog`: label selalu terlihat, error tampil di bawah kolomnya (dari `error.details` API), tombol simpan dikunci saat menyimpan.
- Hapus selalu lewat `AlertDialog` konfirmasi.
- Menu yang belum dibuat tampil dengan label "Segera" dan tidak bisa diklik.
- Angka dashboard tidak dikarang: tampil "-" sampai datanya ada.

## Penyesuaian dari output skill

| Output skill | Dipakai | Alasan |
|---|---|---|
| Default gelap | Terang default, gelap opsional | Admin toko dipakai lama di jam kerja, dan tabel padat lebih mudah dibaca di tema terang. Tema gelap tetap tersedia. |
| Fira Code untuk judul | Fira Sans untuk UI, Fira Code hanya untuk angka/kode | Font monospace di judul dan label membuat UI terasa seperti alat developer. |
| Pola landing "Real-Time / Operations" | Tidak dipakai | Admin tidak punya landing page. |
| Ring `#FFFFFF` (gelap) | `#94A3B8` | Ring putih terlalu menyilaukan di atas kartu gelap, sedangkan `#94A3B8` tetap 6.96:1. |
