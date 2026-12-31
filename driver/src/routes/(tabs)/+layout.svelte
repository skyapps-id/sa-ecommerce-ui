<script lang="ts">
	import HistoryIcon from '@lucide/svelte/icons/history';
	import HouseIcon from '@lucide/svelte/icons/house';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';
	import { page } from '$app/state';
	import { own } from '#lib/i18n/locale.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const m = $derived(own());
	const tabs = $derived([
		{ href: '/', Icon: HouseIcon, label: m.nav.home },
		{ href: '/history', Icon: HistoryIcon, label: m.nav.history },
		{ href: '/account', Icon: UserRoundIcon, label: m.nav.account }
	]);
</script>

<div class="lg:mx-auto lg:flex lg:max-w-6xl">
	<!-- At the thumb on a phone, at the side where there is room. -->
	<nav
		aria-label={m.nav.label}
		class="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:sticky lg:inset-auto lg:top-0 lg:h-svh lg:w-56 lg:shrink-0 lg:border-t-0 lg:bg-transparent lg:py-8 lg:pl-8"
	>
		<ul class="mx-auto grid max-w-lg grid-cols-3 lg:block lg:space-y-1">
			{#each tabs as x (x.href)}
				<li>
					<a
						href={x.href}
						aria-current={page.url.pathname === x.href ? 'page' : undefined}
						class="group flex h-16 flex-col items-center justify-center gap-1 text-note font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-[current]:text-primary lg:h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-4 lg:text-base lg:hover:bg-muted lg:aria-[current]:bg-primary/10"
					>
						<span
							class="grid h-7 w-14 place-items-center rounded-full transition-colors group-active:bg-muted group-aria-[current]:bg-primary/10 lg:w-auto lg:bg-transparent!"
						>
							<x.Icon class="size-5" aria-hidden="true" />
						</span>
						{x.label}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<main
		class="three-sizes mx-auto w-full max-w-lg min-w-0 space-y-4 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:max-w-none lg:flex-1 lg:p-8"
	>
		{@render children()}
	</main>
</div>
