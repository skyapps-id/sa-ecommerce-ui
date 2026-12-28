<script lang="ts">
	import { SITE } from '#lib/config.js';

	const year = new Date().getFullYear();
</script>

<footer class="mt-16 border-t bg-muted">
	<div class="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
		<div>
			<p class="font-heading text-lg font-bold text-primary">{SITE.name}</p>
			<p class="mt-2 text-sm text-muted-foreground">{SITE.description}</p>
		</div>
		<nav aria-label="Bantuan">
			<h2 class="text-sm font-semibold">Bantuan</h2>
			<ul class="mt-3 space-y-2 text-sm text-muted-foreground">
				<li>
					<a class="hover:text-foreground hover:underline" href="/bantuan/cara-belanja">
						Cara belanja
					</a>
				</li>
				<li>
					<a class="hover:text-foreground hover:underline" href="/bantuan/pengiriman">Pengiriman</a>
				</li>
				<li>
					<a class="hover:text-foreground hover:underline" href="/bantuan/pengembalian">
						Pengembalian
					</a>
				</li>
			</ul>
		</nav>
		<nav aria-label="Tentang">
			<h2 class="text-sm font-semibold">Tentang</h2>
			<ul class="mt-3 space-y-2 text-sm text-muted-foreground">
				<li><a class="hover:text-foreground hover:underline" href="/tentang">Tentang kami</a></li>
				<li>
					<a class="hover:text-foreground hover:underline" href="/kebijakan-privasi">
						Kebijakan privasi
					</a>
				</li>
				<li>
					<a class="hover:text-foreground hover:underline" href="/syarat-ketentuan">
						Syarat & ketentuan
					</a>
				</li>
			</ul>
		</nav>
	</div>
	<p class="border-t py-4 text-center text-xs text-muted-foreground">
		© {year}
		{SITE.name}. Semua hak dilindungi.
	</p>
</footer>
