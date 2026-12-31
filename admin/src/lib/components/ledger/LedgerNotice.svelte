<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import CompanyWide from '#lib/components/reports/CompanyWide.svelte';
	import { api } from '@sa-ecommerce/ui/api.js';
	import { formatDate } from '#lib/stock.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';

	/** followed: the page can show one branch itself. */
	let { followed = false }: { followed?: boolean } = $props();
	const ma = $derived(t().accounting);
	const stateQ = createQuery(() => ({
		queryKey: ['ledger', 'state'],
		queryFn: () => api.admin.ledger.state()
	}));
	const start = $derived(stateQ.data?.start_date);
</script>

{#if !followed}<CompanyWide />{/if}

<!-- Why the accounting pages are still empty. -->
{#if stateQ.data && !stateQ.data.started_at}
	<section
		class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4"
	>
		<span class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
			<CalendarClockIcon class="size-5" aria-hidden="true" />
		</span>
		<div class="min-w-0 flex-1 basis-56">
			<p class="font-medium">
				{start ? ma.startsOn(formatDate(start, locale.current)) : ma.notStarted}
			</p>
			<p class="text-sm text-muted-foreground">
				{start ? ma.startsOnHelp : ma.notStartedHelp}
			</p>
		</div>
		<Button variant="outline" size="sm" href="/settings/accounting">{ma.openSettings}</Button>
	</section>
{/if}
