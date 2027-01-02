# SA E-commerce — UI

pnpm workspace berisi tiga aplikasi SvelteKit 3 (Svelte 5, Tailwind 4, shadcn-svelte) dan dua package bersama.

| Folder | Isi | Render | Port dev |
|---|---|---|---|
| [front/](front) | Toko untuk pembeli, butuh SEO | SSR (`adapter-node`) | 5173 |
| [admin/](admin) | Dashboard pengelola toko | SPA statis (`adapter-static`) | 5174 |
| [driver/](driver) | Aplikasi kurir di HP | SPA statis (`adapter-static`) | 5175 |
| [packages/ui/](packages/ui) | Komponen, tema, peta, dan teks yang dipakai admin **dan** driver | — | — |
| [packages/api/](packages/api) | API client bertipe + pesan error, dipakai semuanya | — | — |
| [design-system/](design-system) | Token warna, tipografi, aturan komponen | — | — |

Keputusan stack dan strukturnya ada di [server/docs/rfc/0003-ui-stack-structure.md](../server/docs/rfc/0003-ui-stack-structure.md).

## Menjalankan

Prasyarat: Node 22+, pnpm 12, dan server API berjalan di `http://localhost:8080` (lihat [server/README.md](../server/README.md)).

```bash
pnpm install
cp front/.env.example front/.env
cp admin/.env.example admin/.env
cp driver/.env.example driver/.env

pnpm dev:front     # http://localhost:5173
pnpm dev:admin     # http://localhost:5174
pnpm dev:driver    # http://localhost:5175
```

## Perintah (dari folder ui/)

| Perintah | Fungsi |
|---|---|
| `pnpm check` | `svelte-check` / `tsc` semua package |
| `pnpm test` | Vitest semua package |
| `pnpm lint` / `pnpm format` | Prettier |
| `pnpm build` | Build semua package |
| `pnpm gen:api` | Generate ulang `packages/api/src/schema.d.ts` dari `server/docs/swagger.json` (jalankan `make swag` di server dulu) |

## Environment

| App | Variabel | Keterangan |
|---|---|---|
| front | `API_BASE_URL` | URL API, hanya dibaca di server (SSR) |
| front | `PUBLIC_SITE_URL` | Origin publik toko: canonical, Open Graph, sitemap |
| admin, driver | `PUBLIC_API_BASE_URL` | URL API dari browser, ditanam saat build |
| admin | `PUBLIC_DRIVER_URL` | Alamat aplikasi kurir; kurir yang masuk di dashboard diarahkan ke sana |
| driver | `PUBLIC_DEMO_GPS` | `true` hanya untuk demo: posisi kurir disimulasikan |

Variabel didefinisikan di `src/env.ts` masing-masing app (`defineEnvVars`, SvelteKit 3), lalu diimpor dari `$app/env/private` atau `$app/env/public`.

## Deploy

Ketiga aplikasi jalan di VPS dengan Docker, masing-masing dengan image dan container sendiri. nginx di VPS mengurus https dan meneruskan tiap alamat ke port lokalnya.

| Image | Port di VPS | Isi |
| --- | --- | --- |
| `sa-ecommerce-front` | `127.0.0.1:3000` | Toko (Node) |
| `sa-ecommerce-admin` | `127.0.0.1:3001` | File statis |
| `sa-ecommerce-driver` | `127.0.0.1:3002` | File statis |

```bash
# API di ../server harus sudah jalan: toko masuk ke jaringannya
cp .env.example .env                  # isi tiga alamat
docker compose up -d --build          # semua
docker compose up -d --build admin    # satu saja: front, admin, atau driver
```

- Contoh config nginx di VPS: [deploy/nginx.example.conf](deploy/nginx.example.conf).
- Toko, admin, kurir, dan API harus satu domain (`www.`, `admin.`, `driver.`, `api.`). Cookie login admin `SameSite=Strict`.
- Di server: `COOKIE_SECURE=true`, alamat toko di `FRONT_URL`, dan alamat admin serta kurir di `CORS_ALLOW_ORIGINS` dan `ADMIN_ORIGINS`.
- Alamat ikut tertulis di file admin dan kurir saat build, jadi kalau berubah harus `--build` lagi.

## Catatan SvelteKit 3

- Alias `$lib` sudah dihapus. Pakai `#lib/...` **lengkap dengan ekstensi**: `#lib/config.js`, `#lib/components/ui/button/index.js`. Untuk `.svelte` tulis nama filenya.
- `$env/*` diganti `src/env.ts` + `$app/env/public|private`.
- Komponen shadcn baru: `pnpm dlx shadcn-svelte@latest add <nama> -c front` (atau `-c admin`; komponennya masuk ke `packages/ui`). Setelah ditambah, cek lagi aturan design system (misalnya tombol front minimal 44px).
