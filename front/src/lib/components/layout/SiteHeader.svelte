<script lang="ts">
	import { page } from '$app/state';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import UserIcon from '@lucide/svelte/icons/user';
	import { LOCALES } from '@sa-ecommerce/api';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { SITE } from '#lib/config.js';
	import { LANGUAGE_NAME } from '#lib/i18n/index.js';
	import { currentAlternates, currentLocale, href, t } from '#lib/i18n/page.js';

	const m = $derived(t().nav);
	const locale = $derived(currentLocale());
	// The same page in the other language; the query (search, sort) carries over.
	const other = $derived(LOCALES.find((l) => l !== locale) ?? locale);
	const data = $derived(page.data as { customer?: { name: string } | null; cartCount?: number });
	const customer = $derived(data.customer ?? null);
	const cartCount = $derived(data.cartCount ?? 0);
	const otherHref = $derived(`${currentAlternates()[other]}${page.url.search}`);
</script>

<header class="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
	<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
		<a href={href('/')} class="shrink-0 font-heading text-xl font-bold text-primary">{SITE.name}</a>

		<form
			action={href('/search')}
			method="get"
			role="search"
			class="relative hidden flex-1 md:block"
		>
			<label for="site-search" class="sr-only">{m.searchLabel}</label>
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				id="site-search"
				name="q"
				type="search"
				placeholder={m.searchPlaceholder}
				class="h-11 pl-10"
			/>
		</form>

		<nav aria-label={m.accountAndCart} class="ml-auto flex items-center gap-1">
			<Button
				href={otherHref}
				variant="ghost"
				class="h-11 gap-1.5 px-3"
				hreflang={other}
				lang={other}
			>
				<GlobeIcon aria-hidden="true" />
				<span class="sr-only">{LANGUAGE_NAME[other]}</span>
				<span aria-hidden="true" class="text-sm font-semibold uppercase">{other}</span>
			</Button>
			<Button
				href={href('/search')}
				variant="ghost"
				size="icon"
				class="md:hidden"
				aria-label={m.searchLabel}
			>
				<SearchIcon aria-hidden="true" />
			</Button>
			<Button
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
			</Button>
			{#if customer}
				<Button href={href('/account')} variant="ghost" class="h-11 gap-1.5 px-3">
					<UserIcon aria-hidden="true" />
					<span class="sr-only sm:not-sr-only sm:max-w-32 sm:truncate">{customer.name}</span>
					<span class="sr-only">— {m.account}</span>
				</Button>
			{:else}
				<Button href={href('/login')} variant="ghost" class="h-11 gap-1.5 px-3">
					<UserIcon aria-hidden="true" />
					<span class="sr-only sm:not-sr-only">{m.signIn}</span>
				</Button>
			{/if}
		</nav>
	</div>
</header>
