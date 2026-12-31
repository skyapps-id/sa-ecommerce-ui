<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import CrownIcon from '@lucide/svelte/icons/crown';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { permissionGroups, roleName } from '#lib/users.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const mr = $derived(m.roles);

	const rolesQ = createQuery(() => ({
		queryKey: ['roles', 'list'],
		queryFn: () => api.admin.roles.list()
	}));
	const catalogQ = createQuery(() => ({
		queryKey: ['roles', 'permissions'],
		queryFn: () => api.admin.roles.permissions(),
		staleTime: Infinity
	}));
	// Read together: a query only reports changes to what was read from it.
	const loaded = $derived([rolesQ.data, catalogQ.data] as const);
	const errors = $derived([rolesQ.error, catalogQ.error]);
	const roles = $derived(loaded[0] ?? []);
	const catalog = $derived(loaded[1] ?? []);
	const groups = $derived(permissionGroups(catalog));
	const loadError = $derived(errors.find(Boolean));
	const ready = $derived(loaded.every(Boolean));
</script>

<PageHeader title={mr.title} description={mr.description}>
	{#snippet actions()}
		<Button href="/roles/new"><PlusIcon aria-hidden="true" />{mr.add}</Button>
	{/snippet}
</PageHeader>

{#if loadError}
	<p class="text-destructive">{errorMessage(loadError)}</p>
{:else if !ready}
	<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
		{#each { length: 6 }, i (i)}<Skeleton class="h-52 w-full rounded-xl" />{/each}
	</div>
{:else}
	<ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
		{#each roles as r (r.id)}
			<li
				class="relative flex flex-col rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/50"
			>
				<div class="flex items-start gap-3">
					<span
						class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
					>
						{#if r.code === 'owner'}<CrownIcon class="size-5" aria-hidden="true" />
						{:else}<ShieldCheckIcon class="size-5" aria-hidden="true" />{/if}
					</span>
					<div class="min-w-0 flex-1">
						<h2 class="flex flex-wrap items-center gap-x-2 gap-y-1">
							<!-- The link covers the card. -->
							<a
								href="/roles/{r.id}"
								class="font-semibold wrap-anywhere after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
							>
								{roleName(r, mr)}
							</a>
							{#if r.code}<Badge variant="secondary">{mr.builtIn}</Badge>{/if}
						</h2>
						<p class="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
							<UsersIcon class="size-3.5" aria-hidden="true" />{mr.usersN(r.users)}
							<span aria-hidden="true">·</span>
							{r.code === 'owner'
								? mr.allPermissions
								: mr.permissionsN(r.permissions.length, catalog.length)}
						</p>
					</div>
					<Button
						variant="ghost"
						size="icon-sm"
						class="relative z-10 text-muted-foreground"
						href="/roles/new?from={r.id}"
						aria-label={mr.copyOf(roleName(r, mr))}
						title={mr.copyOf(roleName(r, mr))}
					>
						<CopyIcon aria-hidden="true" />
					</Button>
				</div>
				{#if mr.about[r.code]}
					<p class="mt-3 text-sm text-muted-foreground">{mr.about[r.code]}</p>
				{/if}
				<!-- How much of each part of the dashboard the role opens. -->
				<ul class="mt-auto flex flex-wrap gap-1.5 pt-4">
					{#each groups as g (g.key)}
						{@render part(
							mr.groups[g.key] ?? g.key,
							g.items.filter((p) => r.permissions.includes(p.code)).length,
							g.items.length
						)}
					{/each}
				</ul>
			</li>
		{/each}
	</ul>
{/if}

{#snippet part(label: string, has: number, all: number)}
	{#if has > 0}
		<li
			class={cn(
				'rounded-md border px-2 py-0.5 text-xs',
				has === all ? 'border-primary/25 bg-primary/5 text-primary' : 'text-muted-foreground'
			)}
		>
			{label}
			{#if has < all}<span class="tabular-nums">{has}/{all}</span>{/if}
		</li>
	{/if}
{/snippet}
