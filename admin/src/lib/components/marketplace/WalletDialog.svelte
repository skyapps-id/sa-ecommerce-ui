<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import type { MarketplaceWalletBookInput, MarketplaceWalletEntry } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import AccountSelect from '#lib/components/finance/AccountSelect.svelte';
	import { api, errorMessage } from '@sa-ecommerce/ui/api.js';
	import { formatDateTime, formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		open: boolean;
		entry?: MarketplaceWalletEntry;
		/** The account of the balance itself: no transfer goes there. */
		accountId?: string;
		ondone: () => void;
	}
	let { open = $bindable(), entry, accountId = '', ondone }: Props = $props();
	const m = $derived(t());
	const mw = $derived(m.marketplace.wallet);

	type Type = MarketplaceWalletBookInput['type'];
	let type = $state<Type>('expense');
	let categoryId = $state('');
	let otherId = $state('');
	let busy = $state(false);
	const out = $derived(Number(entry?.amount ?? 0) < 0);
	const types = $derived<{ value: Type; label: string }[]>([
		out
			? { value: 'expense', label: mw.types.expense }
			: { value: 'other_income', label: mw.types.other_income },
		{ value: 'transfer', label: out ? mw.types.transferOut : mw.types.transferIn }
	]);
	$effect(() => {
		if (!open || !entry) return;
		const moved = entry.kind === 'withdrawal' || entry.kind === 'withdrawal_cancelled';
		type = moved ? 'transfer' : Number(entry.amount) < 0 ? 'expense' : 'other_income';
		categoryId = '';
		otherId = '';
	});

	const categoriesQ = createQuery(() => ({
		queryKey: ['finance', 'categories', { active: true }],
		queryFn: () => api.admin.finance.categories.list({ active: true }),
		enabled: open && out
	}));
	const ready = $derived(
		type === 'expense' ? !!categoryId : type === 'transfer' ? !!otherId : true
	);

	async function run(action: (id: string) => Promise<unknown>, message: string) {
		if (!entry) return;
		busy = true;
		try {
			await action(entry.id);
			open = false;
			toast.success(message);
			ondone();
		} catch (e) {
			toast.error(errorMessage(e));
		} finally {
			busy = false;
		}
	}
	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!ready) return;
		const input: MarketplaceWalletBookInput = { type };
		if (type === 'expense') input.expense_category_id = categoryId;
		if (type === 'transfer') input.cash_account_id = otherId;
		void run((id) => api.admin.marketplace.bookWallet(id, input), mw.booked);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{mw.bookTitle}</Dialog.Title>
			<Dialog.Description>{mw.bookHelp}</Dialog.Description>
		</Dialog.Header>
		{#if entry}
			<form class="min-w-0 space-y-4" onsubmit={submit}>
				<div class="flex items-start justify-between gap-3 rounded-lg border p-3 text-sm">
					<div class="min-w-0">
						<p class="font-medium">{mw.kinds[entry.kind]}</p>
						<p class="text-xs wrap-anywhere text-muted-foreground">
							{[
								formatDateTime(entry.occurred_at, locale.current),
								entry.order_number,
								entry.note || (entry.kind === 'other' ? entry.type : '')
							]
								.filter(Boolean)
								.join(' · ')}
						</p>
					</div>
					<p class="font-medium whitespace-nowrap tabular-nums">{formatRupiah(entry.amount)}</p>
				</div>
				<div class="space-y-1.5">
					<Label for="wallet-type">{mw.as}</Label>
					<select id="wallet-type" bind:value={type} class="{nativeSelect} w-full">
						{#each types as x (x.value)}<option value={x.value}>{x.label}</option>{/each}
					</select>
				</div>
				{#if type === 'expense'}
					<div class="space-y-1.5">
						<Label for="wallet-category">{mw.category}</Label>
						<select
							id="wallet-category"
							bind:value={categoryId}
							required
							class="{nativeSelect} w-full"
						>
							<option value="" disabled>{mw.chooseCategory}</option>
							{#each categoriesQ.data ?? [] as c (c.id)}
								<option value={c.id}>{c.name}</option>
							{/each}
						</select>
					</div>
				{:else if type === 'transfer'}
					<AccountSelect
						id="wallet-account"
						label={out ? mw.to : mw.from}
						bind:value={otherId}
						exclude={accountId}
						prefer="bank"
					/>
				{/if}
				{#if entry.state === 'open'}
					<p class="text-xs text-muted-foreground">{mw.ignoreHint}</p>
				{/if}
				<Dialog.Footer>
					{#if entry.state === 'open'}
						<Button
							type="button"
							variant="ghost"
							class="sm:mr-auto"
							disabled={busy}
							onclick={() => run((id) => api.admin.marketplace.ignoreWallet(id), mw.ignored)}
						>
							{mw.ignore}
						</Button>
					{/if}
					<Button type="button" variant="outline" disabled={busy} onclick={() => (open = false)}>
						{m.common.cancel}
					</Button>
					<Button type="submit" disabled={busy || !ready}>
						{busy ? m.common.saving : mw.book}
					</Button>
				</Dialog.Footer>
			</form>
		{/if}
	</Dialog.Content>
</Dialog.Root>
