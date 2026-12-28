<script lang="ts">
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	const notFound = $derived(page.status === 404);
</script>

<Seo title={notFound ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'} noindex />

<section class="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
	<p class="font-heading text-6xl font-bold text-primary">{page.status}</p>
	<h1 class="mt-4 text-2xl font-bold">
		{notFound ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'}
	</h1>
	<p class="mt-2 text-muted-foreground">
		{notFound
			? 'Halaman yang Anda cari tidak ada atau sudah dipindahkan.'
			: 'Maaf, ada gangguan di sisi kami. Coba lagi beberapa saat lagi.'}
	</p>
	<Button href="/" class="mt-8">Kembali ke beranda</Button>
</section>
