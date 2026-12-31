<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import CircleIcon from '@lucide/svelte/icons/circle';
	import InfoIcon from '@lucide/svelte/icons/info';
	import type { LedgerCloseCheck } from '@sa-ecommerce/api';
	import { formatRupiah } from '@sa-ecommerce/ui/format.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	/** next names the month in line, "" when there is none. */
	let { check, next }: { check: LedgerCloseCheck | undefined; next: string } = $props();
	const mc = $derived(t().accounting.periods);
	const checks = $derived([
		{ ok: !!check?.ended, text: next ? mc.checks.ended(next) : mc.checks.anyEnded },
		{ ok: !!check && !check.waiting, text: mc.checks.waiting },
		{
			ok: !!check && !check.banks.length,
			text: check?.banks.length ? mc.checks.banksLeft(check.banks.join(', ')) : mc.checks.banks,
			href: check?.banks.length ? '/bank-reconciliations' : undefined
		}
	]);
</script>

<!-- What stands between the next month and its closing. -->
<ul class="space-y-2.5 text-sm">
	{#each checks as c (c.text)}
		<li class="flex items-start gap-2.5">
			{#if c.ok}
				<span
					class="grid size-5 shrink-0 place-items-center rounded-full bg-success/10 text-success-text"
				>
					<CheckIcon class="size-3.5" aria-hidden="true" />
				</span>
			{:else}
				<CircleIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
			{/if}
			<span class="min-w-0">
				<span class="sr-only">{c.ok ? mc.done : mc.todo}:</span>
				{#if c.href}
					<a href={c.href} class="underline underline-offset-4">{c.text}</a>
				{:else}
					{c.text}
				{/if}
			</span>
		</li>
	{/each}
	{#if check?.clearing_count}
		<li class="flex items-start gap-2.5 text-muted-foreground">
			<InfoIcon class="size-5 shrink-0" aria-hidden="true" />
			<a href="/payouts" class="min-w-0 hover:underline">
				{mc.checks.clearing(check.clearing_count, formatRupiah(check.clearing_amount))}
			</a>
		</li>
	{/if}
</ul>
