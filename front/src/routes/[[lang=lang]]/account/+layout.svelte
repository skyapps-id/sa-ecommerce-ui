<script lang="ts">
	import { page } from '$app/state';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import { Button } from '#lib/components/ui/button/index.js';
	import { delocalizePath } from '#lib/i18n/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const m = $derived(t().account);
	const here = $derived(delocalizePath(page.url.pathname));
	const links = $derived([
		{ path: '/account', label: m.profileNav },
		{ path: '/account/orders', label: m.ordersNav },
		{ path: '/account/addresses', label: m.addressesNav }
	]);
</script>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-sm text-muted-foreground">{m.title}</p>
			<p class="text-2xl font-bold">{m.greeting(data.account.name)}</p>
		</div>
		<!-- A POST, so a link or prefetch can never sign the shopper out. -->
		<form method="post" action="{href('/account')}?/logout">
			<Button type="submit" variant="outline" class="h-11 gap-2">
				<LogOutIcon aria-hidden="true" />
				{m.signOut}
			</Button>
		</form>
	</div>

	<div class="mt-6 grid gap-8 md:grid-cols-[12rem_1fr]">
		<nav aria-label={m.menu}>
			<ul class="flex gap-2 md:flex-col">
				{#each links as link (link.path)}
					<li>
						<a
							href={href(link.path)}
							aria-current={here === link.path ? 'page' : undefined}
							class="flex h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:text-primary"
						>
							{link.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
		<div class="min-w-0">{@render children()}</div>
	</div>
</div>
