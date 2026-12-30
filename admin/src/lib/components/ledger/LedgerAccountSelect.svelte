<script lang="ts">
	import type { LedgerAccount } from '@sa-ecommerce/api';
	import { accountName, byClass } from '#lib/ledger.js';
	import { nativeSelect } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		id: string;
		value: string;
		accounts: LedgerAccount[];
		invalid?: boolean;
		disabled?: boolean;
		/** Names the select when no label points at it. */
		label?: string;
		onchange?: (id: string) => void;
		class?: string;
	}

	let {
		id,
		value = $bindable(),
		accounts,
		invalid = false,
		disabled = false,
		label,
		onchange,
		class: className
	}: Props = $props();
	const ma = $derived(t().accounting);
</script>

<select
	{id}
	bind:value
	{disabled}
	aria-label={label}
	aria-invalid={invalid}
	onchange={() => onchange?.(value)}
	class={cn(nativeSelect, 'w-full min-w-0 truncate', className)}
>
	<option value="" disabled>{ma.chooseAccount}</option>
	{#each byClass(accounts) as g (g.key)}
		<optgroup label={ma.classes[g.key]}>
			{#each g.accounts as a (a.id)}
				<option value={a.id}>{a.code} · {accountName(a, locale.current)}</option>
			{/each}
		</optgroup>
	{/each}
</select>
