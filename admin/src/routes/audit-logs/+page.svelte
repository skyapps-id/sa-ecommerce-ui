<script lang="ts">
	import { createQuery, keepPreviousData } from '@tanstack/svelte-query';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import SearchIcon from '@lucide/svelte/icons/search';
	import type { AuditLog } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import DateRangeFilter from '#lib/components/DateRangeFilter.svelte';
	import MultiSelect from '#lib/components/MultiSelect.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import Pager from '#lib/components/layout/Pager.svelte';
	import { api, apiIn, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { auditAction, auditField, auditHref, auditValue, deviceName } from '#lib/audit.js';
	import { INTL_LOCALE } from '@sa-ecommerce/ui/i18n/index.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { canOpen } from '#lib/session.svelte.js';
	import { initials } from '#lib/users.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const m = $derived(t());
	const ma = $derived(m.audit);
	const LIMIT = 30;

	let searchInput = $state('');
	let search = $state('');
	let user = $state<string[]>([]);
	let entity = $state<string[]>([]);
	let from = $state('');
	let to = $state('');
	let page = $state(1);
	let opened = $state('');
	$effect(() => {
		const v = searchInput.trim();
		const timer = setTimeout(() => {
			if (v !== search) {
				search = v;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(timer);
	});

	const usersQ = createQuery(() => ({
		queryKey: ['users', 'list', 'choices'],
		queryFn: () => apiIn('').admin.users.list({ limit: 100 })
	}));
	const listQ = createQuery(() => ({
		queryKey: ['audit', { search, user, entity, from, to, page }],
		queryFn: () => api.admin.audit.list({ q: search, user, entity, from, to, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const filtered = $derived(!!(search || user.length || entity.length || from || to));

	const dayFormat = $derived(
		new Intl.DateTimeFormat(INTL_LOCALE[locale.current], { dateStyle: 'full' })
	);
	const timeFormat = $derived(
		new Intl.DateTimeFormat(INTL_LOCALE[locale.current], { timeStyle: 'short' })
	);
	const days = $derived.by(() => {
		const out: { day: string; logs: AuditLog[] }[] = [];
		for (const l of rows) {
			const day = dayFormat.format(new Date(l.occurred_at));
			if (out.at(-1)?.day === day) out.at(-1)!.logs.push(l);
			else out.push({ day, logs: [l] });
		}
		return out;
	});

	function link(l: AuditLog): string | undefined {
		const href = auditHref(l);
		return href && canOpen(href) ? href : undefined;
	}
</script>

<PageHeader title={ma.title} description={ma.description} />

<div
	class="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.3fr)_repeat(2,minmax(0,1fr))_minmax(0,1.3fr)]"
>
	<div class="relative max-lg:col-span-2">
		<label for="audit-search" class="sr-only">{ma.search}</label>
		<SearchIcon
			class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			id="audit-search"
			type="search"
			bind:value={searchInput}
			placeholder={ma.search}
			class="pl-8"
		/>
	</div>
	<MultiSelect
		bind:value={user}
		options={(usersQ.data?.list ?? []).map((u) => ({ value: u.id, label: u.name }))}
		label={ma.user}
		allLabel={ma.allUsers}
		onchange={() => (page = 1)}
		class="w-full"
	/>
	<MultiSelect
		bind:value={entity}
		options={Object.entries(ma.entities).map(([value, label]) => ({ value, label }))}
		label={ma.entity}
		allLabel={ma.allEntities}
		onchange={() => (page = 1)}
		class="w-full"
	/>
	<DateRangeFilter
		bind:from
		bind:to
		label={ma.date}
		onchange={() => (page = 1)}
		class="max-lg:col-span-2"
	/>
</div>

{#if listQ.isPending}
	<div class="space-y-3 rounded-xl border bg-card p-4">
		{#each { length: 6 }, i (i)}<Skeleton class="h-11 w-full" />{/each}
	</div>
{:else if listQ.isError}
	<div class="rounded-xl border bg-card p-8 text-center">
		<p class="text-destructive">{errorMessage(listQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
			{m.common.retry}
		</Button>
	</div>
{:else if rows.length === 0}
	<p class="rounded-xl border bg-card p-10 text-center text-muted-foreground">
		{filtered ? ma.noMatch : ma.none}
	</p>
{:else}
	<div class={cn('space-y-6 transition-opacity', listQ.isPlaceholderData && 'opacity-60')}>
		{#each days as d (d.day)}
			<section aria-label={d.day}>
				<h2 class="mb-2 text-sm font-semibold text-muted-foreground">{d.day}</h2>
				<ul class="divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
					{#each d.logs as l (l.id)}
						<li>
							<button
								type="button"
								class="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
								aria-expanded={opened === l.id}
								aria-controls="log-{l.id}"
								onclick={() => (opened = opened === l.id ? '' : l.id)}
							>
								<span
									class={cn(
										'grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold',
										l.action === 'auth.login_failed'
											? 'bg-destructive/10 text-destructive'
											: 'bg-primary/10 text-primary'
									)}
									aria-hidden="true"
								>
									{initials(l.user) || '?'}
								</span>
								<span class="min-w-0 flex-1">
									<span class="block wrap-anywhere">
										{auditAction(l, ma)}
										{#if l.label && (l.entity !== 'settings' || l.entity_id)}
											<span class="font-semibold">{l.label}</span>
										{/if}
									</span>
									<span class="block text-xs text-muted-foreground">
										{l.user || ma.unknownUser}{l.changes.some((c) => c.old !== null)
											? ` · ${ma.changesN(l.changes.length)}`
											: ''}
									</span>
								</span>
								<time
									class="shrink-0 text-xs text-muted-foreground tabular-nums sm:text-sm"
									datetime={l.occurred_at}
								>
									{timeFormat.format(new Date(l.occurred_at))}
								</time>
								<ChevronDownIcon
									class={cn(
										'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
										opened === l.id && 'rotate-180'
									)}
									aria-hidden="true"
								/>
							</button>
							{#if opened === l.id}
								<div id="log-{l.id}" class="space-y-3 border-t bg-muted/30 px-4 py-4 sm:pl-16">
									{@render detail(l)}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/if}

<Pager bind:page hasMore={listQ.data?.pagination.has_more ?? false} />

{#snippet detail(l: AuditLog)}
	{#if l.changes.length}
		<div class="overflow-hidden rounded-lg border bg-card text-sm">
			<div
				class="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] gap-4 border-b px-3 py-2 text-xs font-medium text-muted-foreground sm:grid"
				aria-hidden="true"
			>
				<span>{ma.field}</span><span>{ma.before}</span><span>{ma.after}</span>
			</div>
			<dl class="divide-y">
				{#each l.changes as c, i (i)}
					<div
						class="gap-4 px-3 py-2 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] sm:items-baseline"
					>
						<dt class="font-medium wrap-anywhere max-sm:text-xs max-sm:text-muted-foreground">
							{auditField(c.field, ma)}
						</dt>
						<dd class="flex gap-2 sm:contents">
							<span class="min-w-0 wrap-anywhere text-muted-foreground max-sm:line-through">
								<span class="sr-only">{ma.before}:</span>
								{auditValue(c.field, c.old, ma, locale.current)}
							</span>
							<ArrowRightIcon
								class="mt-1 size-3.5 shrink-0 text-muted-foreground sm:hidden"
								aria-hidden="true"
							/>
							<span class="min-w-0 wrap-anywhere">
								<span class="sr-only">{ma.after}:</span>
								{auditValue(c.field, c.new, ma, locale.current)}
							</span>
						</dd>
					</div>
				{/each}
			</dl>
		</div>
	{:else}
		<p class="text-sm text-muted-foreground">{ma.noChanges}</p>
	{/if}
	<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
		<p class="min-w-0 text-xs wrap-anywhere text-muted-foreground">
			{[l.ip, deviceName(l.user_agent)].filter(Boolean).join(' · ')}
		</p>
		{#if link(l)}
			<Button variant="outline" size="sm" href={link(l)}>
				<ExternalLinkIcon aria-hidden="true" />{ma.open}
			</Button>
		{/if}
	</div>
{/snippet}
