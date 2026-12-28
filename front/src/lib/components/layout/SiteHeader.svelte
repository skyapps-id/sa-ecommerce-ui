<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import UserIcon from '@lucide/svelte/icons/user';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { SITE } from '#lib/config.js';
</script>

<header class="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
	<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
		<a href="/" class="shrink-0 font-heading text-xl font-bold text-primary">{SITE.name}</a>

		<form action="/cari" method="get" role="search" class="relative hidden flex-1 md:block">
			<label for="site-search" class="sr-only">Cari produk</label>
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				id="site-search"
				name="q"
				type="search"
				placeholder="Cari produk, kategori, atau merek"
				class="h-11 pl-10"
			/>
		</form>

		<nav aria-label="Akun dan keranjang" class="ml-auto flex items-center gap-1">
			<Button href="/cari" variant="ghost" size="icon" class="md:hidden" aria-label="Cari produk">
				<SearchIcon aria-hidden="true" />
			</Button>
			<Button href="/keranjang" variant="ghost" size="icon" aria-label="Keranjang belanja">
				<ShoppingCartIcon aria-hidden="true" />
			</Button>
			<Button href="/masuk" variant="ghost" size="icon" aria-label="Akun saya">
				<UserIcon aria-hidden="true" />
			</Button>
		</nav>
	</div>
</header>
