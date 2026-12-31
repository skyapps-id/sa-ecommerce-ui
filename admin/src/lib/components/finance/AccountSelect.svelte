<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import type { CashAccountType } from '@sa-ecommerce/api';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { apiIn } from '@sa-ecommerce/ui/api.js';
	import { accountLabel } from '#lib/finance.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { nativeSelect } from '#lib/stock.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		id: string;
		label: string;
		value: string;
		/** Leaves out cash drawers. */
		noCash?: boolean;
		/** Leaves out this account, e.g. the other side of a transfer. */
		exclude?: string;
		/** Picks the first account of this type when nothing is chosen yet. */
		prefer?: CashAccountType;
		/** Only what this branch may use: its own accounts and the company's. */
		branch?: string;
		/** Only the accounts no branch owns. */
		shared?: boolean;
		/** Also accounts of other branches than the one at the top. */
		every?: boolean;
		required?: boolean;
		invalid?: boolean;
	}

	let {
		id,
		label,
		value = $bindable(),
		noCash = false,
		exclude = '',
		prefer,
		branch,
		shared = false,
		every = false,
		required = true,
		invalid = false
	}: Props = $props();
	const mf = $derived(t().finance);

	const branches = useBranches();
	// Who names a branch means that one, whatever the top of the dashboard shows.
	const scope = $derived(branch || shared || every ? '' : undefined);
	const accountsQ = createQuery(() => ({
		queryKey: ['cash', 'accounts', { branch: scope, active: true }],
		queryFn: () => apiIn(scope).admin.cash.list({ active: true })
	}));
	const all = $derived(accountsQ.data ?? []);
	const options = $derived(
		all.filter(
			(a) =>
				a.is_active &&
				a.id !== exclude &&
				!(noCash && a.type === 'cash') &&
				(!branch || !a.branch_id || a.branch_id === branch) &&
				!(shared && a.branch_id)
		)
	);

	$effect(() => {
		if (!options.length) return;
		if (value && !options.some((a) => a.id === value)) value = '';
		else if (!value && prefer) {
			value = options.find((a) => a.type === prefer)?.id ?? '';
		}
	});
</script>

<div class="space-y-1.5">
	<Label for={id}>{label}</Label>
	<select {id} bind:value {required} class="{nativeSelect} w-full" aria-invalid={invalid}>
		<option value="" disabled={required}>{mf.choose}</option>
		{#each options as a (a.id)}<option value={a.id}>
				{accountLabel(a, all)}{!branch && branches.known && a.branch ? ` · ${a.branch}` : ''}
			</option>{/each}
	</select>
	{#if accountsQ.data && !options.length}
		<p class="text-xs text-destructive">{mf.noAccount}</p>
	{/if}
</div>
