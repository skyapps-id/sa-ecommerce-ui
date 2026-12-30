<script lang="ts">
	import { page } from '$app/state';
	import LandmarkIcon from '@lucide/svelte/icons/landmark';
	import LockKeyholeIcon from '@lucide/svelte/icons/lock-keyhole';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';
	import { delocalizePath } from '#lib/i18n/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const m = $derived(t().account);
	const here = $derived(delocalizePath(page.url.pathname));
	const links = $derived([
		{ path: '/account', label: m.profileNav, icon: UserRoundIcon },
		{ path: '/account/orders', label: m.ordersNav, icon: ReceiptTextIcon },
		{ path: '/account/vouchers', label: t().vouchers.nav, icon: TicketPercentIcon },
		{ path: '/account/addresses', label: m.addressesNav, icon: MapPinIcon },
		{ path: '/account/bank-accounts', label: t().banks.nav, icon: LandmarkIcon },
		{ path: '/account/password', label: m.passwordNav, icon: LockKeyholeIcon }
	]);
	/** An order's own page still belongs to "orders". */
	const current = (path: string) =>
		here === path
			? 'page'
			: path !== '/account' && here.startsWith(`${path}/`)
				? 'true'
				: undefined;
</script>

<div class="bg-muted/40">
	<div
		class="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-4 px-4 py-4 sm:px-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-6 md:py-8"
	>
		<!-- Phones: equal tabs, nothing to scroll sideways. -->
		<nav aria-label={m.menu} class="md:sticky md:top-24 md:self-start">
			<ul
				class="grid grid-cols-3 gap-1 rounded-xl border bg-card p-1.5 shadow-xs sm:grid-cols-6 md:grid-cols-1 md:p-2"
			>
				{#each links as link (link.path)}
					<li>
						<a
							href={href(link.path)}
							aria-current={current(link.path)}
							class="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current]:bg-accent aria-[current]:text-primary md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm"
						>
							<link.icon class="size-5 shrink-0" aria-hidden="true" />{link.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>

		<div class="min-w-0">{@render children()}</div>
	</div>
</div>
