<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { StoreSale, StoreSaleLine } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { clientId } from '#lib/purchasing.js';
	import { decimalInput, formatQty, nativeSelect, stockName } from '#lib/stock.js';
	import { refundOf } from '#lib/storesales.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		sale: StoreSale;
		ondone: (sale: StoreSale) => void;
	}
	let { open = $bindable(), sale, ondone }: Props = $props();
	const m = $derived(t());
	const ms = $derived(m.storeSales);

	const left = (l: StoreSaleLine) => Number(l.qty) - Number(l.returned_qty);
	const lines = $derived(sale.lines.filter((l) => left(l) > 0));

	let qty = $state<Record<string, string>>({});
	let restock = $state<Record<string, boolean>>({});
	let reason = $state('');
	let accountId = $state('');
	let busy = $state(false);
	/** One per opening: sending twice gives one return. */
	let request = '';
	$effect(() => {
		if (!open) return;
		qty = {};
		restock = {};
		reason = '';
		accountId = sale.cash_account_id ?? '';
		request = clientId();
	});

	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: '', active: true }],
		queryFn: () => api.admin.cash.list({ active: true }),
		enabled: open
	}));
	const accounts = $derived(
		(accountsQ.data ?? []).filter(
			(a) => a.is_active && (!a.branch_id || a.branch_id === sale.branch_id)
		)
	);

	const typed = (l: StoreSaleLine) => (qty[l.id] ?? '').trim();
	const amount = (l: StoreSaleLine) => Number(decimalInput(typed(l)));
	const wrong = (l: StoreSaleLine) =>
		!!typed(l) && (!decimalInput(typed(l)) || amount(l) > left(l) + 1e-9);
	const back = $derived(lines.filter((l) => typed(l) && amount(l) > 0));
	const refund = $derived(back.reduce((sum, l) => sum + refundOf(l, amount(l)), 0));
	/** What is still owed goes first; only the rest is paid back. */
	const offDebt = $derived(Math.min(Number(sale.owed_amount), refund));
	const needsAccount = $derived(sale.payment_method !== 'credit' || refund > offDebt);
	$effect(() => {
		if (open && accounts.length && !accounts.some((a) => a.id === accountId)) {
			accountId = accounts[0].id;
		}
	});
	const ready = $derived(
		back.length > 0 && !lines.some(wrong) && !!reason.trim() && (!needsAccount || !!accountId)
	);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		try {
			const next = await api.admin.storeSales.takeBack(sale.id, {
				client_id: request,
				cash_account_id: needsAccount ? accountId : undefined,
				reason: reason.trim(),
				lines: back.map((l) => ({
					line_id: l.id,
					qty: decimalInput(typed(l)),
					restock: restock[l.id] ?? true
				}))
			});
			open = false;
			ondone(next);
		} catch (err) {
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{ms.returnTitle}</Dialog.Title>
			<Dialog.Description>{ms.returnBody}</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={submit}>
			<ul class="divide-y rounded-lg border">
				{#each lines as l (l.id)}
					{const name = $derived(stockName(l.item.product_name, l.item.variant_label))}
					<li class="space-y-2 p-3 text-sm">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<Label for="ret-{l.id}" class="leading-snug">{name}</Label>
								<p class="text-xs text-muted-foreground">
									{ms.left(`${formatQty(left(l), locale.current)} ${l.item.unit_code}`)}
								</p>
							</div>
							<Input
								id="ret-{l.id}"
								inputmode="decimal"
								bind:value={() => qty[l.id] ?? '', (v) => (qty[l.id] = v)}
								placeholder="0"
								class="w-20 shrink-0 text-right font-mono"
								aria-invalid={wrong(l)}
							/>
						</div>
						{#if amount(l) > 0}
							<div class="flex items-center gap-2">
								<input
									type="checkbox"
									id="stock-{l.id}"
									bind:checked={() => restock[l.id] ?? true, (v) => (restock[l.id] = v)}
									class="size-4 accent-primary"
								/>
								<Label for="stock-{l.id}" class="font-normal">{ms.restock}</Label>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
			{#if back.length}<p class="text-xs text-muted-foreground">{ms.restockHint}</p>{/if}
			{#if needsAccount}
				<div class="space-y-1.5">
					<Label for="ret-account">{ms.refundFrom}</Label>
					<select id="ret-account" bind:value={accountId} class="{nativeSelect} w-full" required>
						{#each accounts as a (a.id)}<option value={a.id}>{a.name}</option>{/each}
					</select>
				</div>
			{/if}
			<div class="space-y-1.5">
				<Label for="ret-reason">{ms.reason}</Label>
				<Input
					id="ret-reason"
					bind:value={reason}
					maxlength={500}
					required
					placeholder={ms.reasonPlaceholder}
				/>
			</div>
			<div class="space-y-1 rounded-lg border p-3" aria-live="polite">
				{#if sale.payment_method === 'credit'}
					<div class="flex items-baseline justify-between gap-2 text-sm">
						<span class="text-muted-foreground">{ms.offDebt}</span>
						<span class="tabular-nums">{formatRupiah(String(offDebt))}</span>
					</div>
				{/if}
				<div class="flex items-baseline justify-between gap-2">
					<span class="text-muted-foreground">{ms.refund}</span>
					<span class="text-xl font-semibold tabular-nums">
						{formatRupiah(String(refund - offDebt))}
					</span>
				</div>
			</div>
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button type="submit" disabled={busy || !ready}>{ms.makeReturn}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
