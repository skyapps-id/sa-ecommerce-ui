<script lang="ts">
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import type { PaymentChannel } from '@sa-ecommerce/api';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import * as Table from '@sa-ecommerce/ui/components/ui/table/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import AccountSelect from '#lib/components/finance/AccountSelect.svelte';
	import BankTransferCard from '#lib/components/settings/BankTransferCard.svelte';
	import PaymentRoutes from '#lib/components/settings/PaymentRoutes.svelte';
	import ProviderCards from '#lib/components/settings/ProviderCards.svelte';
	import TableState from '#lib/components/layout/TableState.svelte';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { providerName } from '#lib/finance.js';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { moneyInput } from '#lib/purchasing.js';
	import { decimalInput, formatQty, nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { may } from '#lib/session.svelte.js';

	const queryClient = useQueryClient();
	const m = $derived(t());
	const mc = $derived(m.finance.channels);

	const listQ = createQuery(() => ({
		queryKey: ['finance', 'channels'],
		queryFn: () => api.admin.finance.channels.list()
	}));
	const rows = $derived(listQ.data ?? []);

	let open = $state(false);
	let editing = $state<PaymentChannel | null>(null);
	let label = $state('');
	let arrives = $state<'later' | 'direct'>('later');
	let percent = $state('');
	let flat = $state('');
	let accountId = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);

	const percentValue = $derived(percent.trim() ? decimalInput(percent) : '0');
	const flatValue = $derived(flat.trim() ? moneyInput(flat) : '0');

	function edit(c: PaymentChannel) {
		const orBlank = (v: string) => (Number(v) === 0 ? '' : v);
		editing = c;
		label = c.label;
		arrives = c.requires_clearing ? 'later' : 'direct';
		percent = orBlank(c.mdr_percent);
		flat = orBlank(c.mdr_flat);
		accountId = c.cash_account_id ?? '';
		errors = {};
		open = true;
	}

	function feeOf(c: PaymentChannel): string {
		const parts: string[] = [];
		if (Number(c.mdr_percent) > 0) parts.push(`${formatQty(c.mdr_percent, locale.current)}%`);
		if (Number(c.mdr_flat) > 0) parts.push(formatRupiah(c.mdr_flat));
		return parts.join(' + ') || mc.noFee;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!editing) return;
		busy = true;
		errors = {};
		try {
			await api.admin.finance.channels.update(editing.id, {
				label: label.trim(),
				requires_clearing: arrives === 'later',
				mdr_percent: percentValue,
				mdr_flat: flatValue,
				...(accountId ? { cash_account_id: accountId } : {})
			});
			toast.success(m.finance.saved);
			void queryClient.invalidateQueries({ queryKey: ['finance'] });
			open = false;
		} catch (err) {
			errors = fieldErrors(err);
			toast.error(errorMessage(err));
		} finally {
			busy = false;
		}
	}
</script>

{#if may('integration.manage')}
	<div class="mb-6 space-y-6">
		<BankTransferCard />
		<ProviderCards kind="payment" />
		<PaymentRoutes />
	</div>
	<h2 class="mb-1 font-semibold">{m.integrations.channelsTitle}</h2>
	<p class="mb-3 text-sm text-muted-foreground">{mc.description}</p>
{/if}

<div class="overflow-hidden rounded-xl border bg-card shadow-xs">
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{mc.method}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mc.arrives}</Table.Head>
				<Table.Head class="hidden sm:table-cell">{mc.mdr}</Table.Head>
				<Table.Head class="hidden md:table-cell">{mc.account}</Table.Head>
				<Table.Head class="w-0"><span class="sr-only">{m.common.actions}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#if rows.length === 0}
				<TableState cols={5} pending={listQ.isPending} error={listQ.error} empty={mc.empty} />
			{/if}
			{#each rows as c (c.id)}
				<Table.Row>
					<Table.Cell class="align-top whitespace-normal">
						<span class="font-medium">{c.label}</span>
						<p class="text-xs text-muted-foreground">
							{providerName(c.provider)} · <span class="font-mono">{c.method}</span>
						</p>
						<p class="text-xs text-muted-foreground sm:hidden">
							{c.requires_clearing ? mc.later : mc.direct} · {feeOf(c)}
						</p>
						<p class="text-xs text-muted-foreground md:hidden">
							{mc.account}: {c.cash_account || mc.noAccount}
						</p>
					</Table.Cell>
					<Table.Cell class="hidden align-top sm:table-cell">
						{c.requires_clearing ? mc.later : mc.direct}
					</Table.Cell>
					<Table.Cell class="hidden align-top tabular-nums sm:table-cell">{feeOf(c)}</Table.Cell>
					<Table.Cell class="hidden align-top md:table-cell">
						{#if c.cash_account}
							{c.cash_account}
						{:else}
							<span class="text-muted-foreground">{mc.noAccount}</span>
						{/if}
					</Table.Cell>
					<Table.Cell class="align-top">
						{#if may('cash.account', 'settings.manage')}
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="{mc.editTitle}: {c.label}"
								title={mc.editTitle}
								onclick={() => edit(c)}
							>
								<PencilIcon aria-hidden="true" />
							</Button>
						{/if}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>{mc.editTitle}</Dialog.Title>
		</Dialog.Header>
		<form class="space-y-4" onsubmit={save}>
			<div class="grid items-start gap-x-4 gap-y-3 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="ch-label">{mc.label}</Label>
					<Input
						id="ch-label"
						bind:value={label}
						maxlength={100}
						required
						aria-invalid={!!errors.label}
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="ch-arrives">{mc.arrives}</Label>
					<select
						id="ch-arrives"
						bind:value={arrives}
						class="{nativeSelect} w-full"
						aria-describedby="ch-arrives-hint"
					>
						<option value="later">{mc.later}</option>
						<option value="direct">{mc.direct}</option>
					</select>
				</div>
				{#if arrives === 'later'}
					<div class="space-y-1.5">
						<Label for="ch-percent">{mc.mdrPercent}</Label>
						<Input
							id="ch-percent"
							inputmode="decimal"
							bind:value={percent}
							placeholder="0"
							class="text-right tabular-nums"
							aria-invalid={!!errors.mdr_percent || !percentValue}
						/>
					</div>
					<div class="space-y-1.5">
						<Label for="ch-flat">{mc.mdrFlat}</Label>
						<Input
							id="ch-flat"
							inputmode="numeric"
							bind:value={flat}
							placeholder="0"
							class="text-right tabular-nums"
							aria-invalid={!!errors.mdr_flat || !flatValue}
						/>
					</div>
				{/if}
				<div class="sm:col-span-2">
					<AccountSelect
						id="ch-account"
						label={mc.account}
						bind:value={accountId}
						noCash={arrives === 'later'}
						required={arrives === 'direct'}
						invalid={!!errors.cash_account_id}
					/>
				</div>
			</div>
			<p id="ch-arrives-hint" class="text-xs text-muted-foreground">{mc.arrivesHint}</p>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>
					{m.common.cancel}
				</Button>
				<Button
					type="submit"
					disabled={busy ||
						!label.trim() ||
						!percentValue ||
						!flatValue ||
						(arrives === 'direct' && !accountId)}
				>
					{busy ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
