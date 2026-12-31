<script lang="ts">
	import { untrack } from 'svelte';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { SupplierPayment, SupplierPaymentInput } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';
	import BranchSelect from '#lib/components/BranchSelect.svelte';
	import { useBranches } from '#lib/branches.svelte.js';
	import { api, apiIn, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { clientId, moneyInput } from '#lib/purchasing.js';
	import { formatDate, nativeSelect, todayJakarta } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		open: boolean;
		/** Fixes the supplier; otherwise the admin picks one. */
		supplierId?: string;
		/** Starts with this purchase picked and its remaining debt as the amount. */
		purchaseId?: string;
		/** Where the branch starts; without it the one chosen at the top. A given purchase keeps it. */
		branch?: string;
		onpaid?: (p: SupplierPayment) => void;
	}

	let { open = $bindable(), supplierId = '', purchaseId = '', branch, onpaid }: Props = $props();

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mp = $derived(m.supplierPayments);
	const mpu = $derived(m.purchasing);

	let supplier = $state('');
	let branchId = $state('');
	let amount = $state('');
	let accountId = $state('');
	let method = $state<SupplierPaymentInput['method']>('transfer');
	let date = $state(todayJakarta());
	let reference = $state('');
	let notes = $state('');
	let manual = $state(false);
	let alloc = $state<Record<string, string>>({});
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	// One id per opening of the dialog, so a double submit records one payment.
	let requestId = '';
	let prefilled = '';

	// Who this branch owes.
	const suppliersQ = createQuery(() => ({
		queryKey: ['purchasing', 'payables', { branch: branchId }],
		queryFn: () => apiIn(branchId).admin.purchasing.payables(),
		enabled: open && !supplierId
	}));
	const branches = useBranches();
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: '', active: true }],
		queryFn: () => apiIn('').admin.cash.list({ active: true }),
		enabled: open
	}));
	/** The branch's own accounts and the shared ones. */
	const accounts = $derived(
		(accountsQ.data ?? []).filter((a) => a.is_active && (!a.branch_id || a.branch_id === branchId))
	);
	const openQ = createQuery(() => ({
		queryKey: ['purchasing', 'purchases', { supplierId: supplier, open: true, branch: branchId }],
		queryFn: () =>
			apiIn(branchId).admin.purchasing.purchases.list({
				supplier_id: supplier,
				open: true,
				limit: 100
			}),
		enabled: open && !!supplier && !!branchId
	}));
	const invoices = $derived(
		(openQ.data?.list ?? []).map((p) => ({
			...p,
			remaining: Number(p.total_amount) - Number(p.paid_amount)
		}))
	);
	const debt = $derived(invoices.reduce((s, p) => s + p.remaining, 0));
	const allocSum = $derived(
		Object.values(alloc).reduce((s, v) => s + (Number(moneyInput(v)) || 0), 0)
	);
	const amountNum = $derived(Number(moneyInput(amount)) || 0);
	const mismatch = $derived(manual && allocSum !== amountNum);

	// Reset each time the dialog opens.
	$effect(() => {
		if (!open) {
			prefilled = '';
			return;
		}
		if (prefilled) return;
		prefilled = 'yes';
		requestId = clientId();
		supplier = supplierId;
		branchId = untrack(() => branch || branches.current);
		amount = '';
		reference = '';
		notes = '';
		date = todayJakarta();
		manual = !!purchaseId;
		alloc = {};
		errors = {};
	});

	$effect(() => {
		if (open && accounts.length && !accounts.some((a) => a.id === accountId)) {
			accountId = (accounts.find((a) => a.type === 'bank') ?? accounts[0]).id;
		}
	});

	// With a purchase given, pay its remaining debt once the invoices load.
	$effect(() => {
		if (!open || !purchaseId || prefilled !== 'yes') return;
		const inv = invoices.find((p) => p.id === purchaseId);
		if (!inv) return;
		prefilled = 'done';
		amount = String(inv.remaining);
		alloc = { [inv.id]: String(inv.remaining) };
	});

	$effect(() => {
		const a = accounts.find((x) => x.id === accountId);
		if (a) method = a.type === 'cash' ? 'cash' : 'transfer';
	});

	function pickBranch(v: string) {
		branchId = v;
		// What was owed is another branch's now.
		if (!supplierId) supplier = '';
		amount = '';
		alloc = {};
	}

	function payAll() {
		amount = String(debt);
		if (manual) alloc = Object.fromEntries(invoices.map((p) => [p.id, String(p.remaining)]));
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (mismatch) {
			toast.error(mp.allocMismatch);
			return;
		}
		busy = true;
		errors = {};
		try {
			const input: SupplierPaymentInput = {
				client_id: requestId,
				supplier_id: supplier,
				branch_id: branchId,
				cash_account_id: accountId,
				amount: moneyInput(amount) || '0',
				method,
				business_date: date,
				reference: reference.trim(),
				notes: notes.trim()
			};
			if (manual) {
				input.allocations = Object.entries(alloc)
					.map(([purchase_id, v]) => ({ purchase_id, amount: moneyInput(v) }))
					.filter((a) => Number(a.amount) > 0);
			}
			const paid = await api.admin.purchasing.payments.create(input);
			toast.success(mp.paid(paid.number));
			void queryClient.invalidateQueries({ queryKey: ['purchasing'] });
			void queryClient.invalidateQueries({ queryKey: ['cash'] });
			open = false;
			onpaid?.(paid);
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}

	const hint = (field: string) =>
		errors[field] ? (mp.fieldErrors[field] ?? m.fields.fallback) : '';
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mp.newTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			<BranchSelect
				id="pay-branch"
				bind:value={() => branchId, pickBranch}
				disabled={!!purchaseId}
			/>
			{#if !supplierId}
				<div class="space-y-1.5">
					<Label for="pay-supplier">{mp.supplier}</Label>
					<select
						id="pay-supplier"
						bind:value={supplier}
						required
						class="{nativeSelect} w-full"
						onchange={() => (alloc = {})}
					>
						<option value="" disabled>{mpu.pickSupplier}</option>
						{#each suppliersQ.data?.list ?? [] as s (s.supplier_id)}
							<option value={s.supplier_id}>{s.supplier} · {formatRupiah(s.debt)}</option>
						{/each}
					</select>
				</div>
			{/if}

			<div class="space-y-1.5">
				<div class="flex items-center justify-between gap-2">
					<Label for="pay-amount">{mp.amount}</Label>
					{#if supplier && debt > 0}
						<button
							type="button"
							class="text-xs font-medium text-primary hover:underline"
							onclick={payAll}
						>
							{mp.payAll} · {formatRupiah(String(debt))}
						</button>
					{/if}
				</div>
				<Input
					id="pay-amount"
					inputmode="numeric"
					bind:value={amount}
					required
					class="font-mono text-base"
					aria-invalid={!!errors.amount}
					aria-describedby="pay-amount-hint"
				/>
				<p
					id="pay-amount-hint"
					class={cn('text-xs', errors.amount ? 'text-destructive' : 'text-muted-foreground')}
				>
					{hint('amount') || (supplier ? mp.debtOf(formatRupiah(String(debt))) : '')}
				</p>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="pay-account">{mp.account}</Label>
					<select
						id="pay-account"
						bind:value={accountId}
						required
						class="{nativeSelect} w-full"
						aria-invalid={!!errors.cash_account_id}
					>
						{#each accounts as a (a.id)}
							<option value={a.id}>
								{a.name} · {formatRupiah(a.balance)}
							</option>
						{/each}
					</select>
				</div>
				<div class="space-y-1.5">
					<Label for="pay-method">{mp.method}</Label>
					<select id="pay-method" bind:value={method} class="{nativeSelect} w-full">
						<option value="cash">{mpu.methods.cash}</option>
						<option value="transfer">{mpu.methods.transfer}</option>
						<option value="other">{mpu.methods.other}</option>
					</select>
				</div>
				<div class="space-y-1.5">
					<Label for="pay-date">{mp.date}</Label>
					<Input id="pay-date" type="date" bind:value={date} max={todayJakarta()} />
				</div>
				<div class="space-y-1.5">
					<Label for="pay-ref">{mp.reference}</Label>
					<Input
						id="pay-ref"
						bind:value={reference}
						maxlength={100}
						placeholder={mp.referencePlaceholder}
					/>
				</div>
			</div>

			{#if supplier}
				<fieldset class="space-y-2 rounded-lg border p-3">
					<legend class="px-1 text-sm font-medium">{mp.allocations}</legend>
					<label class="flex items-center gap-2 text-sm">
						<input type="radio" bind:group={manual} value={false} class="accent-primary" />
						{mp.autoAllocate}
					</label>
					<label class="flex items-center gap-2 text-sm">
						<input type="radio" bind:group={manual} value={true} class="accent-primary" />
						{mp.manualAllocate}
					</label>
					{#if manual}
						<ul class="space-y-2 pt-1">
							{#each invoices as p (p.id)}
								<li class="flex items-center gap-3">
									<label for="alloc-{p.id}" class="min-w-0 flex-1 text-sm">
										<span class="font-mono font-medium">{p.number}</span>
										{#if p.supplier_invoice_no}
											<span class="text-xs text-muted-foreground">· {p.supplier_invoice_no}</span>
										{/if}
										<span class="block text-xs text-muted-foreground">
											{p.due_date ? mpu.dueOn(formatDate(p.due_date, locale.current)) : ''}
											· {mp.remaining(formatRupiah(String(p.remaining)))}
										</span>
									</label>
									<Input
										id="alloc-{p.id}"
										inputmode="numeric"
										bind:value={alloc[p.id]}
										placeholder="0"
										class="w-32 font-mono"
									/>
								</li>
							{/each}
						</ul>
						<p class={cn('text-xs', mismatch ? 'text-destructive' : 'text-muted-foreground')}>
							{mp.allocTotal(formatRupiah(String(allocSum)), formatRupiah(String(amountNum)))}
						</p>
					{/if}
				</fieldset>
			{/if}

			<div class="space-y-1.5">
				<Label for="pay-notes">{mp.notes}</Label>
				<Textarea id="pay-notes" bind:value={notes} rows={2} maxlength={500} />
			</div>

			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !supplier || !accountId || mismatch}>
					{mp.submit}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
