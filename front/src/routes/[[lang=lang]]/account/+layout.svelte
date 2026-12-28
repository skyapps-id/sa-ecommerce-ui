<script lang="ts">
	import { page } from '$app/state';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import UserIcon from '@lucide/svelte/icons/user';
	import { delocalizePath } from '#lib/i18n/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const m = $derived(t().account);
	const here = $derived(delocalizePath(page.url.pathname));
	const inOrders = $derived(here.startsWith('/account/orders'));
	const accountLinks = $derived([
		{ path: '/account', label: m.profileNav },
		{ path: '/account/addresses', label: m.addressesNav }
	]);
	const initial = $derived(data.account.name.trim().charAt(0).toUpperCase() || '?');
</script>

<div class="bg-muted/40">
	<div
		class="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 md:grid-cols-[13rem_minmax(0,1fr)] md:py-8"
	>
		<aside>
			<!-- Who is signed in -->
			<div class="flex items-center gap-3 border-b pb-4">
				{#if data.account.avatar_url}
					<img
						src={data.account.avatar_url}
						alt=""
						class="size-12 shrink-0 rounded-full object-cover"
						referrerpolicy="no-referrer"
					/>
				{:else}
					<span
						class="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 font-heading text-lg font-semibold text-primary"
						aria-hidden="true"
					>
						{initial}
					</span>
				{/if}
				<div class="min-w-0">
					<p class="truncate font-semibold">{data.account.name}</p>
					<a
						href={href('/account')}
						class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
					>
						<PencilIcon class="size-3.5" aria-hidden="true" />{m.editProfile}
					</a>
				</div>
			</div>

			<nav aria-label={m.menu} class="mt-3">
				<ul
					class="flex gap-2 overflow-x-auto pb-1 md:flex-col md:gap-0.5 md:overflow-visible md:pb-0"
				>
					<li class="shrink-0">
						<a
							href={href('/account')}
							class={cn(
								'flex h-11 items-center gap-2.5 rounded-md px-3 text-sm font-medium whitespace-nowrap hover:text-primary max-md:border max-md:bg-background',
								!inOrders && 'text-primary max-md:border-primary'
							)}
							aria-current={here === '/account' ? 'page' : undefined}
						>
							<UserIcon class="size-5 text-primary" aria-hidden="true" />{m.myAccount}
						</a>
						<!-- What "my account" holds, under it on wide screens. -->
						{#if !inOrders}
							<ul class="mt-0.5 mb-1 ml-10 hidden space-y-0.5 md:block">
								{#each accountLinks as link (link.path)}
									<li>
										<a
											href={href(link.path)}
											aria-current={here === link.path ? 'page' : undefined}
											class="flex h-9 items-center text-sm text-muted-foreground hover:text-primary aria-[current=page]:font-medium aria-[current=page]:text-primary"
										>
											{link.label}
										</a>
									</li>
								{/each}
							</ul>
						{/if}
					</li>
					<li class="shrink-0">
						<a
							href={href('/account/orders')}
							aria-current={here === '/account/orders' ? 'page' : undefined}
							class={cn(
								'flex h-11 items-center gap-2.5 rounded-md px-3 text-sm font-medium whitespace-nowrap hover:text-primary max-md:border max-md:bg-background',
								inOrders && 'text-primary max-md:border-primary'
							)}
						>
							<ClipboardListIcon class="size-5 text-primary" aria-hidden="true" />{m.myOrders}
						</a>
					</li>
					<!-- Phones: the account's own pages, beside the two menus. -->
					{#if !inOrders}
						{#each accountLinks as link (link.path)}
							<li class="shrink-0 md:hidden">
								<a
									href={href(link.path)}
									aria-current={here === link.path ? 'page' : undefined}
									class="flex h-11 items-center rounded-md px-3 text-sm whitespace-nowrap text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-primary"
								>
									{link.label}
								</a>
							</li>
						{/each}
					{/if}
				</ul>
			</nav>

			<!-- A POST, so a link or prefetch can never sign the shopper out. -->
			<form method="post" action="{href('/account')}?/logout" class="mt-2 hidden md:block">
				<button
					type="submit"
					class="flex h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-muted-foreground hover:text-destructive"
				>
					<LogOutIcon class="size-5" aria-hidden="true" />{m.signOut}
				</button>
			</form>
		</aside>

		<div class="min-w-0">{@render children()}</div>
	</div>
</div>
