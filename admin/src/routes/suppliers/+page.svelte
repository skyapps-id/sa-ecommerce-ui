<script lang="ts">
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Supplier } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import SupplierDialog from '#lib/components/purchasing/SupplierDialog.svelte';
	import ImportButton from '#lib/components/ImportButton.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const ms = $derived(m.suppliers);
	const COLS = 5;
	const LIMIT = 20;

	let searchInput = $state('');
	let search = $state('');
	let page = $state(1);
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

	const listQ = createQuery(() => ({
		queryKey: ['purchasing', 'suppliers', { search, page }],
		queryFn: () =>
			api.admin.purchasing.suppliers.list({ search: search || undefined, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	let open = $state(false);
	let editing = $state<Supplier | null>(null);
	let busy = $state(false);

	function edit(s: Supplier | null) {
		editing = s;
		open = true;
	}

	function refresh() {
		void queryClient.invalidateQueries({ queryKey: ['purchasing'] });
	}

	async function toggle(s: Supplier) {
		busy = true;
		try {
			await api.admin.purchasing.suppliers.setActive(s.id, !s.is_active);
			toast.success(ms.saved);
			refresh();
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	let deleting = $state<Supplier | null>(null);
	async function remove() {
		if (!deleting) return;
		busy = true;
		try {
			await api.admin.purchasing.suppliers.remove(deleting.id);
			toast.success(ms.deleted);
			refresh();
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
			deleting = null;
		}
	}
</script>

<PageHeader title={ms.title} description={ms.description}>
	{#snippet actions()}
		{#if may('supplier.manage')}
			<ImportButton kind="suppliers" />
			<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{ms.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="relative w-full sm:max-w-xs">
	<label for="sup-search" class="sr-only">{ms.searchPlaceholder}</label>
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		id="sup-search"
		type="search"
		bind:value={searchInput}
		placeholder={ms.searchPlaceholder}
		class="pl-8"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{ms.name}</Table.Head>
				<Table.Head class="hidden md:table-cell">{ms.contact}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{ms.term}</Table.Head>
				<Table.Head class="text-right">{ms.debt}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 4 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={COLS}><Skeleton class="h-9 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-destructive">
						{errorMessage(listQ.error)}
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{search ? ms.noMatch : ms.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as s (s.id)}
					<Table.Row class={cn(!s.is_active && 'text-muted-foreground')}>
						<Table.Cell class="whitespace-normal">
							<span class="font-medium">{s.name}</span>
							<span class="ml-1 font-mono text-xs text-muted-foreground">{s.code}</span>
							{#if !s.is_active}<Badge variant="muted" class="ml-1">{ms.inactive}</Badge>{/if}
							<p class="text-xs text-muted-foreground md:hidden">
								{[s.contact_name, s.phone].filter(Boolean).join(' · ')}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden whitespace-normal text-muted-foreground md:table-cell">
							{[s.contact_name, s.phone].filter(Boolean).join(' · ') || '-'}
						</Table.Cell>
						<Table.Cell class="hidden sm:table-cell">{ms.termN(s.payment_term_days)}</Table.Cell>
						<Table.Cell class="text-right tabular-nums">
							{#if Number(s.debt) > 0}
								<a href="/payables" class="font-medium hover:underline">{formatRupiah(s.debt)}</a>
							{:else}
								<span class="text-muted-foreground">-</span>
							{/if}
						</Table.Cell>
						<Table.Cell>
							<div class="flex items-center justify-end gap-1">
								{#if may('supplier.manage')}
									<Button variant="ghost" size="sm" disabled={busy} onclick={() => toggle(s)}>
										{s.is_active ? ms.deactivate : ms.activate}
									</Button>
								{/if}
								{#if may('supplier.manage')}
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={ms.edit(s.name)}
										title={ms.edit(s.name)}
										onclick={() => edit(s)}
									>
										<PencilIcon aria-hidden="true" />
									</Button>
								{/if}
								{#if may('supplier.manage')}
									<Button
										variant="ghost"
										size="icon-sm"
										class="text-destructive hover:text-destructive"
										aria-label={ms.deleteTitle(s.name)}
										title={ms.deleteTitle(s.name)}
										onclick={() => (deleting = s)}
									>
										<Trash2Icon aria-hidden="true" />
									</Button>
								{/if}
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

<nav aria-label={m.common.pagination} class="flex items-center justify-end gap-2">
	<span class="text-muted-foreground">{m.common.page(page)}</span>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={page === 1}
		onclick={() => (page -= 1)}
		aria-label={m.common.previousPage}
	>
		<ChevronLeftIcon aria-hidden="true" />
	</Button>
	<Button
		variant="outline"
		size="icon-sm"
		disabled={!hasMore}
		onclick={() => (page += 1)}
		aria-label={m.common.nextPage}
	>
		<ChevronRightIcon aria-hidden="true" />
	</Button>
</nav>

<SupplierDialog bind:open {editing} />

<AlertDialog.Root open={!!deleting} onOpenChange={(v) => !v && (deleting = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{deleting ? ms.deleteTitle(deleting.name) : ''}</AlertDialog.Title>
			<AlertDialog.Description>{ms.deleteBody}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={busy}>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action
				disabled={busy}
				class="bg-destructive text-white hover:bg-destructive/90"
				onclick={remove}
			>
				{m.common.delete}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
