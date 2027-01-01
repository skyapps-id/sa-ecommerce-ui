<script lang="ts">
	import { page } from '$app/state';
	import LandmarkIcon from '@lucide/svelte/icons/landmark';
	import LockKeyholeIcon from '@lucide/svelte/icons/lock-keyhole';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';
	import { delocalizePath } from '#lib/i18n/index.js';
	import { href, store, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const m = $derived(t().account);
	const here = $derived(delocalizePath(page.url.pathname));
	const links = $derived([
		{ path: '/account', label: m.profileNav, icon: UserRoundIcon },
		{ path: '/account/orders', label: m.ordersNav, icon: ReceiptTextIcon },
		// Vouchers are spent at checkout.
		...(store().catalog_mode
			? []
			: [{ path: '/account/vouchers', label: t().vouchers.nav, icon: TicketPercentIcon }]),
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

	/** Which sides of the phone tabs have more to scroll to. */
	let more = $state({ left: false, right: false });

	/** Keeps the open page's tab in view and the faded edges right. */
	function tabs(list: HTMLElement) {
		const measure = () => {
			more = {
				left: list.scrollLeft > 4,
				right: list.scrollLeft + list.clientWidth < list.scrollWidth - 4
			};
		};
		$effect(() => {
			const tab = here && list.querySelector<HTMLElement>('[aria-current]');
			if (tab) list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
			measure();
		});
		const resized = new ResizeObserver(measure);
		resized.observe(list);
		list.addEventListener('scroll', measure, { passive: true });
		return () => {
			resized.disconnect();
			list.removeEventListener('scroll', measure);
		};
	}
</script>

<div class="bg-muted/40">
	<div
		class="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-4 px-4 py-4 sm:px-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-6 md:py-8"
	>
		<!-- Phones: one row of tabs to swipe, edge to edge. From md: a side menu. -->
		<nav
			aria-label={m.menu}
			class="-mx-4 -mt-4 border-b bg-card sm:-mx-6 md:sticky md:top-24 md:mx-0 md:mt-0 md:self-start md:rounded-xl md:border md:shadow-xs"
		>
			<ul
				{@attach tabs}
				class={cn(
					'relative flex scrollbar-none overflow-x-auto px-1 sm:px-3 md:grid md:gap-1 md:overflow-visible md:p-2',
					more.left && 'max-md:mask-l-from-[calc(100%-2.5rem)]',
					more.right && 'max-md:mask-r-from-[calc(100%-2.5rem)]'
				)}
			>
				{#each links as link (link.path)}
					<li class="shrink-0">
						<a
							href={href(link.path)}
							aria-current={current(link.path)}
							class="flex min-h-12 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-[current]:border-primary aria-[current]:text-primary max-md:aria-[current]:font-semibold md:min-h-11 md:gap-3 md:rounded-lg md:border-b-0 md:hover:bg-muted md:aria-[current]:bg-accent"
						>
							<link.icon class="size-4.5 shrink-0 md:size-5" aria-hidden="true" />{link.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>

		<div class="min-w-0">{@render children()}</div>
	</div>
</div>
