<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import type { Warehouse } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import BranchName from '#lib/components/BranchName.svelte';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api, ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mw = $derived(m.warehouses);
	const branches = useBranches();
	const COLS = $derived(branches.known ? 5 : 4);

	const branch = new Filter();
	const listQ = createQuery(() => ({
		queryKey: ['inventory', 'warehouses', { branch: branch.id }],
		queryFn: () => branch.api.admin.inventory.warehouses()
	}));

	let open = $state(false);
	let editing = $state<Warehouse | null>(null);
	let code = $state('');
	let name = $state('');
	let address = $state('');
	let branchId = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	function edit(w: Warehouse | null, forBranch = '') {
		editing = w;
		branchId = w?.branch_id || forBranch || branch.id || branches.current;
		code = w?.code ?? '';
		name = w?.name ?? '';
		address = w?.address ?? '';
		errors = {};
		open = true;
	}

	function refresh() {
		void queryClient.invalidateQueries({ queryKey: ['inventory'] });
		void queryClient.invalidateQueries({ queryKey: ['branches'] });
	}

	// Coming from a branch that has none yet.
	const forBranch = page.url.searchParams.get('new');
	$effect(() => {
		if (!forBranch || !branches.list.length) return;
		untrack(() => edit(null, forBranch));
		void goto('/warehouses', { replace: true });
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const input = {
				code: code.trim().toUpperCase(),
				name: name.trim(),
				address: address.trim(),
				branch_id: branchId
			};
			if (editing) await api.admin.inventory.updateWarehouse(editing.id, input);
			else await api.admin.inventory.createWarehouse(input);
			toast.success(mw.saved);
			refresh();
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	// A warehouse that still holds stock cannot be switched off: say why and
	// where to look instead of a bare refusal.
	function stockHeld(w: Warehouse) {
		toast.error(mw.notEmptyTitle(w.name), {
			description: mw.notEmptyBody,
			duration: 10000,
			action: {
				label: mw.viewStock,
				onClick: () =>
					goto(`/stocks?warehouse=${encodeURIComponent(w.id)}&level=in&branch=${w.branch_id}`)
			}
		});
	}

	async function act(w: Warehouse, what: 'online' | 'active') {
		if (what === 'active' && w.is_active && w.has_stock) {
			stockHeld(w);
			return;
		}
		busy = true;
		try {
			if (what === 'online') {
				await api.admin.inventory.setOnlineWarehouse(w.id);
				toast.success(mw.onlineSet(w.name));
			} else {
				await api.admin.inventory.setWarehouseActive(w.id, !w.is_active);
				toast.success(mw.saved);
			}
			refresh();
		} catch (err) {
			if (err instanceof ApiError && err.code === 'WAREHOUSE_HAS_RESERVATIONS') {
				toast.error(mw.heldTitle, {
					description: mw.heldBody,
					duration: 10000,
					action: { label: mw.viewUnpaid, onClick: () => goto('/orders?status=PENDING_PAYMENT') }
				});
			} else if (err instanceof ApiError && err.code === 'WAREHOUSE_NOT_EMPTY' && !w.is_online) {
				stockHeld(w);
			} else {
				toast.error(errorMessage(err));
			}
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader title={mw.title} description={mw.description}>
	{#snippet actions()}
		<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mw.add}</Button>
	{/snippet}
</PageHeader>

<BranchFilter filter={branch} class="w-full sm:w-52" />

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mw.name}</Table.Head>
				{#if branches.known}
					<Table.Head class="hidden sm:table-cell">{m.branches.branch}</Table.Head>
				{/if}
				<Table.Head class="hidden md:table-cell">{mw.address}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{m.stockDocs.statusLabel}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if listQ.isPending}
				{#each { length: 3 }, i (i)}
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
			{:else if !listQ.data?.length}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{mw.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each listQ.data as w (w.id)}
					<Table.Row class={cn(!w.is_active && 'text-muted-foreground')}>
						<Table.Cell class="whitespace-normal">
							<span class="font-medium">{w.name}</span>
							<span class="ml-1 font-mono text-xs text-muted-foreground">{w.code}</span>
							<BranchName name={w.branch} class="sm:hidden" />
							<p class="mt-1 flex flex-wrap gap-1 sm:hidden">{@render badges(w)}</p>
						</Table.Cell>
						{#if branches.known}
							<Table.Cell class="hidden sm:table-cell">{w.branch}</Table.Cell>
						{/if}
						<Table.Cell class="hidden max-w-72 truncate text-muted-foreground md:table-cell">
							{w.address || '-'}
						</Table.Cell>
						<Table.Cell class="hidden sm:table-cell">
							<span class="flex flex-wrap gap-1">{@render badges(w)}</span>
						</Table.Cell>
						<Table.Cell>
							<div class="flex items-center justify-end gap-1">
								{#if !w.is_online && w.is_active}
									<Button
										variant="ghost"
										size="sm"
										disabled={busy}
										aria-label={mw.setOnline}
										title={mw.setOnline}
										onclick={() => act(w, 'online')}
									>
										<GlobeIcon aria-hidden="true" /><span class="hidden lg:inline">
											{mw.setOnline}
										</span>
									</Button>
								{/if}
								{#if !w.is_online}
									<Button
										variant="ghost"
										size="sm"
										disabled={busy}
										onclick={() => act(w, 'active')}
									>
										{w.is_active ? mw.deactivate : mw.activate}
									</Button>
								{/if}
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={mw.edit(w.name)}
									title={mw.edit(w.name)}
									onclick={() => edit(w)}
								>
									<PencilIcon aria-hidden="true" />
								</Button>
							</div>
						</Table.Cell>
					</Table.Row>
				{/each}
			{/if}
		</Table.Body>
	</Table.Root>
</div>

{#snippet badges(w: Warehouse)}
	{#if w.is_online}<Badge title={mw.onlineHint}>{mw.online}</Badge>{/if}
	{#if !w.is_active}<Badge variant="muted">{mw.inactive}</Badge>{/if}
	{#if w.has_stock}<Badge variant="outline">{mw.hasStock}</Badge>{/if}
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{editing ? mw.editTitle : mw.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="space-y-1.5">
				<Label for="wh-code">{mw.code}</Label>
				<Input
					id="wh-code"
					bind:value={code}
					maxlength={16}
					required
					class="font-mono uppercase"
					aria-invalid={!!errors.code}
					aria-describedby="wh-code-hint"
				/>
				<p
					id="wh-code-hint"
					class={cn('text-xs', errors.code ? 'text-destructive' : 'text-muted-foreground')}
				>
					{errors.code ? m.fields.fallback : mw.codeHint}
				</p>
			</div>
			<div class="space-y-1.5">
				<Label for="wh-name">{mw.name}</Label>
				<Input
					id="wh-name"
					bind:value={name}
					maxlength={100}
					required
					aria-invalid={!!errors.name}
				/>
			</div>
			<BranchSelect
				id="wh-branch"
				bind:value={branchId}
				help={editing ? m.branches.warehouseLocked : undefined}
			/>
			<div class="space-y-1.5">
				<Label for="wh-address">{mw.address}</Label>
				<Textarea id="wh-address" bind:value={address} rows={3} maxlength={500} />
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy}>{m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
