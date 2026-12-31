<script lang="ts">
	import { page } from '$app/state';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import type { CashAccount, CashAccountType } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import BranchFilter from '#lib/components/BranchFilter.svelte';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { BranchFilter as Filter } from '#lib/branch-filter.svelte.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { moneyInput } from '#lib/purchasing.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { forCompany, may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mc = $derived(m.cash);
	const branches = useBranches();
	const COLS = $derived(branches.known ? 5 : 4);
	const TYPES: CashAccountType[] = ['cash', 'bank', 'ewallet'];

	const branch = new Filter(page.url.searchParams.get('branch'));
	const listQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: branch.id }],
		queryFn: () => branch.api.admin.cash.list()
	}));
	const accounts = $derived(listQ.data ?? []);
	const total = $derived(
		accounts.filter((a) => a.is_active).reduce((sum, a) => sum + Number(a.balance), 0)
	);

	let open = $state(false);
	let editing = $state<CashAccount | null>(null);
	let code = $state('');
	let name = $state('');
	let type = $state<CashAccountType>('bank');
	let bankName = $state('');
	let accountNumber = $state('');
	let accountHolder = $state('');
	let opening = $state('');
	let branchId = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	function edit(a: CashAccount | null) {
		editing = a;
		code = a?.code ?? '';
		name = a?.name ?? '';
		type = a?.type ?? 'bank';
		bankName = a?.bank_name ?? '';
		accountNumber = a?.account_number ?? '';
		accountHolder = a?.account_holder ?? '';
		opening = '';
		branchId = a ? (a.branch_id ?? '') : branch.id || (forCompany() ? '' : branches.current);
		errors = {};
		open = true;
	}

	// Cash is somewhere: only an account can be shared.
	$effect(() => {
		if (type === 'cash' && !branchId) branchId = branches.current;
	});

	function refresh() {
		void queryClient.invalidateQueries({ queryKey: ['cash'] });
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const banked = type !== 'cash';
			const input = {
				code: code.trim().toUpperCase(),
				name: name.trim(),
				type,
				bank_name: banked ? bankName.trim() : '',
				account_number: banked ? accountNumber.trim() : '',
				account_holder: banked ? accountHolder.trim() : '',
				branch_id: branchId || (banked ? '' : branches.current),
				...(!editing && moneyInput(opening) ? { opening_balance: moneyInput(opening) } : {})
			};
			if (editing) await api.admin.cash.update(editing.id, input);
			else await api.admin.cash.create(input);
			toast.success(mc.saved);
			refresh();
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	async function toggle(a: CashAccount) {
		busy = true;
		try {
			await api.admin.cash.setActive(a.id, !a.is_active);
			toast.success(mc.saved);
			refresh();
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<PageHeader title={mc.title} description={mc.description}>
	{#snippet actions()}
		{#if may('cash.account')}
			<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{mc.add}</Button>
		{/if}
	{/snippet}
</PageHeader>

<BranchFilter filter={branch} class="w-full sm:w-52" />

{#if accounts.length}
	<div class="rounded-xl border bg-card p-4 shadow-xs">
		<p class="text-sm text-muted-foreground">{mc.total}</p>
		<p class="text-2xl font-semibold tabular-nums">{formatRupiah(String(total))}</p>
	</div>
{/if}

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mc.name}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mc.type}</Table.Head>
				{#if branches.known}
					<Table.Head class="hidden sm:table-cell">{m.branches.branch}</Table.Head>
				{/if}
				<Table.Head class="text-right">{mc.balance}</Table.Head>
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
			{:else if accounts.length === 0}
				<Table.Row>
					<Table.Cell colspan={COLS} class="py-10 text-center text-muted-foreground">
						{mc.none}
					</Table.Cell>
				</Table.Row>
			{:else}
				{#each accounts as a (a.id)}
					<Table.Row class={cn('relative', !a.is_active && 'text-muted-foreground')}>
						<Table.Cell class="whitespace-normal">
							<a href="/cash-accounts/{a.id}" class="font-medium hover:underline">{a.name}</a>
							<span class="ml-1 font-mono text-xs text-muted-foreground">{a.code}</span>
							{#if a.is_system}<Badge variant="outline" class="ml-1">{mc.system}</Badge>{/if}
							{#if !a.is_active}<Badge variant="muted" class="ml-1">{mc.inactive}</Badge>{/if}
							{#if a.bank_name || a.account_number}
								<p class="text-xs text-muted-foreground">
									{[a.bank_name, a.account_number, a.account_holder].filter(Boolean).join(' · ')}
								</p>
							{/if}
							<p class="text-xs text-muted-foreground sm:hidden">
								{mc.types[a.type]}{branches.known ? ` · ${a.branch || m.branches.all}` : ''}
							</p>
						</Table.Cell>
						<Table.Cell class="hidden sm:table-cell">{mc.types[a.type]}</Table.Cell>
						{#if branches.known}
							<Table.Cell class="hidden sm:table-cell">{a.branch || m.branches.all}</Table.Cell>
						{/if}
						<Table.Cell class="text-right font-medium tabular-nums">
							{formatRupiah(a.balance)}
						</Table.Cell>
						<Table.Cell>
							<div class="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:justify-end">
								<Button
									variant="ghost"
									size="sm"
									href="/cash-accounts/{a.id}"
									aria-label={mc.book}
									class="hidden sm:inline-flex"
								>
									<BookOpenIcon aria-hidden="true" /><span class="hidden lg:inline">{mc.book}</span>
								</Button>
								{#if !a.is_system}
									{#if may('cash.account')}
										<Button variant="ghost" size="sm" disabled={busy} onclick={() => toggle(a)}>
											{a.is_active ? mc.deactivate : mc.activate}
										</Button>
									{/if}
								{/if}
								{#if may('cash.account')}
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={mc.edit(a.name)}
										title={mc.edit(a.name)}
										onclick={() => edit(a)}
									>
										<PencilIcon aria-hidden="true" />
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

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{editing ? mc.editTitle : mc.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="grid gap-4 sm:grid-cols-[8rem_1fr]">
				<div class="space-y-1.5">
					<Label for="ca-code">{mc.code}</Label>
					<Input
						id="ca-code"
						bind:value={code}
						maxlength={16}
						required
						disabled={editing?.is_system}
						class="font-mono uppercase"
						aria-invalid={!!errors.code}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="ca-name">{mc.name}</Label>
					<Input id="ca-name" bind:value={name} maxlength={100} required />
				</div>
			</div>
			<div class="space-y-1.5">
				<Label for="ca-type">{mc.type}</Label>
				<select
					id="ca-type"
					bind:value={type}
					disabled={editing?.has_entries || editing?.is_system}
					class="{nativeSelect} w-full"
					aria-describedby={editing?.has_entries ? 'ca-type-hint' : undefined}
				>
					{#each TYPES as ty (ty)}<option value={ty}>{mc.types[ty]}</option>{/each}
				</select>
				{#if editing?.has_entries}
					<p id="ca-type-hint" class="text-xs text-muted-foreground">{mc.typeLocked}</p>
				{/if}
			</div>
			<BranchSelect
				id="ca-branch"
				bind:value={branchId}
				company={type !== 'cash' && forCompany() ? m.branches.shared : undefined}
				help={m.branches.cashHelp}
				disabled={editing?.has_entries || editing?.is_system}
			/>
			{#if type !== 'cash'}
				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="ca-bank">{mc.bankName}</Label>
						<Input id="ca-bank" bind:value={bankName} maxlength={64} />
					</div>
					<div class="space-y-1.5">
						<Label for="ca-number">{mc.accountNumber}</Label>
						<Input id="ca-number" bind:value={accountNumber} maxlength={64} />
					</div>
				</div>
				<div class="space-y-1.5">
					<Label for="ca-holder">{mc.accountHolder}</Label>
					<Input id="ca-holder" bind:value={accountHolder} maxlength={100} />
				</div>
			{/if}
			{#if !editing}
				<div class="space-y-1.5">
					<Label for="ca-opening">{mc.openingBalance}</Label>
					<Input
						id="ca-opening"
						inputmode="numeric"
						bind:value={opening}
						placeholder="0"
						aria-invalid={!!errors.opening_balance}
						aria-describedby="ca-opening-hint"
					/>
					<p id="ca-opening-hint" class="text-xs text-muted-foreground">{mc.openingHint}</p>
				</div>
			{/if}
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy}>{m.common.save}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
