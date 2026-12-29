<script lang="ts">
	import { createQuery, keepPreviousData, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { Supplier, SupplierInput } from '@sa-ecommerce/api';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import PageHeader from '#lib/components/layout/PageHeader.svelte';
	import { api, errorMessage, fieldErrors } from '#lib/api.js';
	import { formatRupiah } from '#lib/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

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

	const blank = (): Required<SupplierInput> => ({
		code: '',
		name: '',
		contact_name: '',
		phone: '',
		email: '',
		address: '',
		tax_id: '',
		payment_term_days: 0,
		bank_name: '',
		bank_account_no: '',
		bank_account_name: '',
		notes: ''
	});

	let open = $state(false);
	let editing = $state<Supplier | null>(null);
	let form = $state(blank());
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	function edit(s: Supplier | null) {
		editing = s;
		form = s
			? {
					code: s.code,
					name: s.name,
					contact_name: s.contact_name,
					phone: s.phone,
					email: s.email,
					address: s.address,
					tax_id: s.tax_id,
					payment_term_days: s.payment_term_days,
					bank_name: s.bank_name,
					bank_account_no: s.bank_account_no,
					bank_account_name: s.bank_account_name,
					notes: s.notes
				}
			: blank();
		errors = {};
		open = true;
	}

	function refresh() {
		void queryClient.invalidateQueries({ queryKey: ['purchasing'] });
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		errors = {};
		try {
			const input: SupplierInput = {
				...Object.fromEntries(
					Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
				),
				name: form.name.trim(),
				code: form.code.trim().toUpperCase(),
				payment_term_days: Number(form.payment_term_days) || 0
			};
			if (editing) await api.admin.purchasing.suppliers.update(editing.id, input);
			else await api.admin.purchasing.suppliers.create(input);
			toast.success(ms.saved);
			refresh();
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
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
		<Button onclick={() => edit(null)}><PlusIcon aria-hidden="true" />{ms.add}</Button>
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
								<Button variant="ghost" size="sm" disabled={busy} onclick={() => toggle(s)}>
									{s.is_active ? ms.deactivate : ms.activate}
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={ms.edit(s.name)}
									title={ms.edit(s.name)}
									onclick={() => edit(s)}
								>
									<PencilIcon aria-hidden="true" />
								</Button>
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

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>{editing ? ms.editTitle : ms.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="grid gap-4 sm:grid-cols-[10rem_1fr]">
				<div class="space-y-1.5">
					<Label for="sup-code">{ms.code}</Label>
					<Input
						id="sup-code"
						bind:value={form.code}
						maxlength={32}
						class="font-mono uppercase"
						placeholder="SUP-0001"
						aria-invalid={!!errors.code}
						aria-describedby="sup-code-hint"
					/>
					<p
						id="sup-code-hint"
						class={cn('text-xs', errors.code ? 'text-destructive' : 'text-muted-foreground')}
					>
						{errors.code ? m.fields.fallback : ms.codeHint}
					</p>
				</div>
				<div class="space-y-1.5">
					<Label for="sup-name">{ms.name}</Label>
					<Input
						id="sup-name"
						bind:value={form.name}
						maxlength={150}
						required
						aria-invalid={!!errors.name}
					/>
				</div>
			</div>
			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="sup-contact">{ms.contactName}</Label>
					<Input id="sup-contact" bind:value={form.contact_name} maxlength={100} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-phone">{ms.phone}</Label>
					<Input id="sup-phone" type="tel" bind:value={form.phone} maxlength={32} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-email">{ms.email}</Label>
					<Input
						id="sup-email"
						type="email"
						bind:value={form.email}
						maxlength={150}
						aria-invalid={!!errors.email}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="sup-term">{ms.termDays}</Label>
					<Input
						id="sup-term"
						type="number"
						min={0}
						max={365}
						bind:value={form.payment_term_days}
						aria-invalid={!!errors.payment_term_days}
					/>
				</div>
			</div>
			<div class="space-y-1.5">
				<Label for="sup-address">{ms.address}</Label>
				<Textarea id="sup-address" bind:value={form.address} rows={2} maxlength={500} />
			</div>
			<div class="space-y-1.5">
				<Label for="sup-tax">{ms.taxId}</Label>
				<Input id="sup-tax" bind:value={form.tax_id} maxlength={32} />
			</div>
			<fieldset class="grid gap-4 rounded-lg border p-3 sm:grid-cols-3">
				<legend class="px-1 text-sm font-medium">{ms.bank}</legend>
				<div class="space-y-1.5">
					<Label for="sup-bank">{ms.bankName}</Label>
					<Input id="sup-bank" bind:value={form.bank_name} maxlength={64} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-bank-no">{ms.bankAccountNo}</Label>
					<Input id="sup-bank-no" bind:value={form.bank_account_no} maxlength={64} />
				</div>
				<div class="space-y-1.5">
					<Label for="sup-bank-name">{ms.bankAccountName}</Label>
					<Input id="sup-bank-name" bind:value={form.bank_account_name} maxlength={100} />
				</div>
			</fieldset>
			<div class="space-y-1.5">
				<Label for="sup-notes">{ms.notes}</Label>
				<Textarea id="sup-notes" bind:value={form.notes} rows={2} maxlength={500} />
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
