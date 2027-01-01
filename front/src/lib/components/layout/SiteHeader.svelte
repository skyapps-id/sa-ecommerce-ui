<script lang="ts">
	import { page } from '$app/state';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import UserIcon from '@lucide/svelte/icons/user';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import AccountMenu from './AccountMenu.svelte';
	import LanguageMenu from './LanguageMenu.svelte';
	import { href, store, t } from '#lib/i18n/page.js';

	/** Its own colours (lib/theme.ts); none is the light header. */
	let { surface }: { surface?: string } = $props();

	const m = $derived(t().nav);
	const s = $derived(store());
	const data = $derived(page.data as { customer?: { name: string } | null; cartCount?: number });
	const customer = $derived(data.customer ?? null);
	const cartCount = $derived(data.cartCount ?? 0);
	// On the search page this is the search box: it shows the words, and a new
	// search keeps the chosen place and order.
	const searching = $derived(page.url.pathname === href('/search'));
	const query = $derived(searching ? (page.url.searchParams.get('q') ?? '') : '');
	const kept = $derived(
		searching ? [...page.url.searchParams].filter(([k]) => k === 'place' || k === 'sort') : []
	);
</script>

<header
	class="sticky top-0 z-40 border-b text-foreground {surface
		? 'bg-background'
		: 'bg-background/95 backdrop-blur'}"
	style={surface}
>
	<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
		<a
			href={href('/')}
			class="flex min-w-0 shrink-0 items-center gap-2 font-heading text-xl font-bold text-primary max-sm:shrink"
		>
			{#if s.logo_url}
				<img
					src={s.logo_url}
					alt={s.show_name ? '' : s.name}
					class="h-9 w-auto max-w-40 shrink-0 object-contain object-left"
				/>
			{/if}
			{#if s.show_name || !s.logo_url}<span class="truncate {s.logo_url ? 'max-sm:sr-only' : ''}">
					{s.name}
				</span>{/if}
		</a>

		<form
			action={href('/search')}
			method="get"
			role="search"
			class="relative hidden flex-1 md:block"
		>
			<label for="site-search" class="sr-only">{m.searchLabel}</label>
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 {surface
					? 'text-slate-600'
					: 'text-muted-foreground'}"
				aria-hidden="true"
			/>
			<Input
				id="site-search"
				name="q"
				type="search"
				value={query}
				placeholder={m.searchPlaceholder}
				class="h-11 pl-10 md:h-10 {surface
					? 'border-transparent bg-white text-slate-900 placeholder:text-slate-600'
					: ''}"
			/>
			{#each kept as [name, value] (name)}<input type="hidden" {name} {value} />{/each}
		</form>

		<nav
			aria-label={s.catalog_mode ? m.account : m.accountAndCart}
			class="ml-auto flex items-center gap-1"
		>
			<LanguageMenu />
			<Button
				href={href('/search')}
				variant="ghost"
				size="icon"
				class="md:hidden"
				aria-label={m.searchLabel}
			>
				<SearchIcon aria-hidden="true" />
			</Button>
			{#if !s.catalog_mode}<Button
					href={href('/cart')}
					variant="ghost"
					size="icon"
					class="relative"
					aria-label={cartCount > 0 ? m.cartCount(cartCount) : m.cart}
				>
					<ShoppingCartIcon aria-hidden="true" />
					{#if cartCount > 0}
						<span
							class="absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-promo px-1 text-[0.6875rem] leading-none font-bold text-promo-foreground tabular-nums ring-2 ring-background"
							aria-hidden="true"
						>
							{cartCount > 99 ? '99+' : cartCount}
						</span>
					{/if}
				</Button>{/if}
			{#if customer}
				<AccountMenu name={customer.name} />
			{:else}
				<Button href={href('/login')} variant="ghost" class="h-11 gap-1.5 px-3">
					<UserIcon aria-hidden="true" />
					<span class="sr-only sm:not-sr-only">{m.signIn}</span>
				</Button>
			{/if}
		</nav>
	</div>
</header>
