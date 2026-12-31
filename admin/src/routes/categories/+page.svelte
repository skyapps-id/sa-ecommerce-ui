<script lang="ts">
	import {
		createMutation,
		createQuery,
		keepPreviousData,
		useQueryClient
	} from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Category } from '@sa-ecommerce/api';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import ImportButton from '#lib/components/ImportButton.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import CategoryFormDialog from '#lib/components/categories/CategoryFormDialog.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const m = $derived(t());
	const mc = $derived(m.categories);

	const LIMIT = 20;
	const queryClient = useQueryClient();

	let searchInput = $state('');
	let search = $state('');
	let page = $state(1);

	// Debounce typing so every keystroke does not hit the API.
	$effect(() => {
		const value = searchInput.trim();
		const t = setTimeout(() => {
			if (value !== search) {
				search = value;
				page = 1;
			}
		}, 300);
		return () => clearTimeout(t);
	});

	const listQ = createQuery(() => ({
		queryKey: ['categories', 'list', { search, page }],
		queryFn: () => api.admin.categories.list({ search, page, limit: LIMIT }),
		placeholderData: keepPreviousData
	}));
	const rows = $derived(listQ.data?.list ?? []);
	const hasMore = $derived(listQ.data?.pagination.has_more ?? false);

	// Names of parents on this page, to show "Induk" without another request.
	const nameById = $derived(new Map(rows.map((c) => [c.id, c.name])));

	let formOpen = $state(false);
	let editing = $state<Category | null>(null);
	let deleting = $state<Category | null>(null);

	function openCreate() {
		editing = null;
		formOpen = true;
	}

	function openEdit(c: Category) {
		editing = c;
		formOpen = true;
	}

	const remove = createMutation(() => ({
		mutationFn: (id: string) => api.admin.categories.remove(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['categories'] });
			toast.success(mc.deleted);
			deleting = null;
		},
		onError: (e) => toast.error(errorMessage(e))
	}));
</script>

<PageHeader title={mc.title} description={mc.description}>
	{#snippet actions()}
		{#if may('product.manage')}
			<ImportButton kind="categories" />
			<Button onclick={openCreate}>
				<PlusIcon aria-hidden="true" />
				{mc.add}
			</Button>
		{/if}
	{/snippet}
</PageHeader>

<div class="relative max-w-sm">
	<label for="category-search" class="sr-only">{mc.searchLabel}</label>
	<SearchIcon
		class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		id="category-search"
		type="search"
		bind:value={searchInput}
		placeholder={mc.searchPlaceholder}
		class="pl-8"
	/>
</div>

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.common.name}</Table.Head>
				<Table.Head>{m.common.slug}</Table.Head>
				<Table.Head>{mc.parent}</Table.Head>
				<Table.Head class="text-right">{mc.sortOrder}</Table.Head>
				<Table.Head>{m.common.status}</Table.Head>
				<Table.Head>{m.common.updated}</Table.Head>
				<Table.Head class="w-24"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 5 }, i (i)}
					<Table.Row>
						<Table.Cell colspan={7}><Skeleton class="h-5 w-full" /></Table.Cell>
					</Table.Row>
				{/each}
			{:else if listQ.isError}
				<Table.Row>
					<Table.Cell colspan={7} class="py-10 text-center">
						<p class="text-destructive">{errorMessage(listQ.error)}</p>
						<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
							{m.common.retry}
						</Button>
					</Table.Cell>
				</Table.Row>
			{:else if rows.length === 0}
				<Table.Row>
					<Table.Cell colspan={7} class="py-10 text-center text-muted-foreground">
						{search ? mc.noneFor(search) : mc.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each rows as c (c.id)}
					<Table.Row>
						<Table.Cell class="font-medium">
							{c.name}
							{#if c.translations.en?.name}
								<span class="block text-xs font-normal text-muted-foreground" lang="en">
									{c.translations.en.name}
								</span>
							{/if}
						</Table.Cell>
						<Table.Cell class="font-mono text-xs text-muted-foreground">{c.slug}</Table.Cell>
						<Table.Cell class="text-muted-foreground">
							{c.parent_id ? (nameById.get(c.parent_id) ?? mc.otherCategory) : '-'}
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{c.sort_order}</Table.Cell>
						<Table.Cell>
							{#if c.is_active}
								<Badge variant="success">
									<span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>{m.common
										.active}
								</Badge>
							{:else}
								<Badge variant="muted">{m.common.inactive}</Badge>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">
							{formatDateTime(c.updated_at, locale.current)}
						</Table.Cell>
						<Table.Cell>
							<div class="flex justify-end gap-1">
								{#if may('product.manage')}
									<Button
										variant="ghost"
										size="icon-sm"
										onclick={() => openEdit(c)}
										aria-label={mc.edit(c.name)}
									>
										<PencilIcon aria-hidden="true" />
									</Button>
								{/if}
								{#if may('product.manage')}
									<Button
										variant="ghost"
										size="icon-sm"
										class="text-destructive hover:text-destructive"
										onclick={() => (deleting = c)}
										aria-label={mc.remove(c.name)}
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

<CategoryFormDialog bind:open={formOpen} category={editing} />

<AlertDialog.Root open={deleting !== null} onOpenChange={(o) => !o && (deleting = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{mc.deleteTitle(deleting?.name ?? '')}</AlertDialog.Title>
			<AlertDialog.Description>{mc.deleteText}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={remove.isPending}
				onclick={() => deleting && remove.mutate(deleting.id)}
			>
				{remove.isPending ? m.common.deleting : m.common.delete}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
