# Design System — Front

Tampilan toko untuk pembeli: katalog, detail produk, keranjang, checkout. Prioritasnya cepat, mudah dibaca, dan memberi rasa percaya.

Sumber: skill **ui-ux-pro-max** (`--design-system "e-commerce marketplace retail shopping" --density 5 --motion 3`), lalu disesuaikan. Semua penyesuaian dicatat di bawah beserta alasannya. Token ada di [front/src/routes/layout.css](../front/src/routes/layout.css).

## Arah

- **Gaya:** retail yang bersih. Latar putih supaya foto produk menonjol, warna hanya untuk aksi (beli) dan promo.
- **Mode:** terang saja untuk MVP.
- **Kepadatan:** standar (jarak 16–64px), kartu produk rapat di grid.
- **Gerak:** halus (150–300ms), mati total saat `prefers-reduced-motion`.

## Warna

| Token | Hex | Dipakai untuk | Kontras |
|---|---|---|---|
| `primary` | `#4338CA` (indigo) | Tombol beli, tautan utama, fokus | putih 7.9:1 |
| `primary-hover` | `#3730A3` | Hover tombol utama | putih 9.93:1 |
| `promo` | `#C2410C` | Diskon, flash sale, label hemat | putih 5.18:1, di atas putih 5.18:1 |
| `secondary` / `accent` | `#EEF2FF` | Latar hero, chip kategori | teks `#312E81` 10.22:1 |
| `foreground` | `#0F172A` | Teks utama | 17.85:1 |
| `muted-foreground` | `#475569` | Teks sekunder | 7.58:1 di putih, 6.92:1 di `muted` |
| `muted` | `#F1F5F9` | Latar footer, blok netral | — |
| `border` | `#E2E8F0` | Garis pemisah dekoratif | — |
| `input` | `#8492A6` | Garis kolom isian | 3.16:1 (batas non-teks 3:1) |
| `destructive` | `#B91C1C` | Error, hapus | putih 6.47:1 |

Penjual bisa mengganti warna utama di Pengaturan → Umum (server RFC 0013). Hex di atas adalah bawaannya; warna lain dihitung `deriveTheme` (`packages/api/src/theme.ts`) dengan kontras yang sama. Aturan saat menulis komponen:

- Jangan menulis warna Tailwind langsung (`indigo-*`) untuk warna merek; pakai token.
- `bg-primary` selalu berpasangan dengan `text-primary-foreground`, yang bisa gelap.
- Header dan footer bisa berwarna (`surfaceStyle` di `front/src/lib/theme.ts`): di dalamnya pakai token saja, supaya teks dan ikonnya ikut.
- `text-primary`, `border-primary`, dan `accent-primary` otomatis memakai `primary-strong`, versi yang terbaca di atas putih.
- Gradasi bertulisan putih memakai `primary-deep`, `secondary-foreground`, dan `primary-strong`, bukan `primary`.

## Tipografi

- **Judul:** Rubik (variable). **Isi:** Nunito Sans (variable). Di-host sendiri lewat Fontsource, tidak lewat Google Fonts CDN.
- Ukuran isi 16px, line-height 1.6. Judul memakai `text-balance`.

## Komponen

- shadcn-svelte (style `vega`), ikon Lucide. Tidak ada emoji sebagai ikon.
- **Tombol minimal 44px** (default `h-11`, ikon `size-11`) karena mayoritas pembeli memakai HP.
- Varian tombol tambahan: `promo`.
- Setiap tombol ikon wajib punya `aria-label`, dan ikonnya `aria-hidden`.

## SEO (wajib di setiap halaman publik)

- Pakai komponen `Seo.svelte`: title, description, canonical, Open Graph, JSON-LD.
- Data halaman diambil di `+page.server.ts` supaya HTML sudah lengkap saat dirender server.
- Ruang gambar dipesan dulu (`aspect-*`) supaya tidak terjadi layout shift (CLS < 0.1).
- Halaman error memakai `noindex`. Halaman transaksi (keranjang, checkout, akun) di-`Disallow` di `robots.txt`.

## Penyesuaian dari output skill

| Output skill | Dipakai | Alasan |
|---|---|---|
| Gaya "Vibrant & Block-based", pola landing "Feature-Rich Showcase" | Retail bersih | Itu gaya landing page startup. Halaman toko adalah katalog, jadi foto produk yang harus menonjol. |
| Primary hijau `#059669` | Indigo `#4338CA` dengan teks putih | Hijau terlalu mirip Tokopedia. Marketplace lokal lain sudah memakai oranye (Shopee), biru (Blibli), dan merah/magenta (Bukalapak); indigo belum, dan teks putih di atasnya 7.9:1. |
| Accent `#EA580C` | `#C2410C` | Teks putih di `#EA580C` hanya 3.56:1. |
| Latar mint `#ECFDF5` di seluruh halaman | Putih; indigo muda hanya di hero dan chip | Foto produk berlatar putih tampak lebih bersih. |
| Border `#A7F3D0` | `#E2E8F0`, input `#8492A6` | Garis input butuh minimal 3:1. |
| Font lewat Google Fonts CDN | Fontsource (self-host) | Lebih cepat (tanpa koneksi ke domain lain) dan tidak membocorkan IP pengunjung. |
