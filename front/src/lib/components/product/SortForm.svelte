<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import type { ProductSort } from '@sa-ecommerce/api';
	import { Button } from '#lib/components/ui/button/index.js';
	import { SORTS } from '#lib/listing.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		sort: ProductSort;
	}

	let { sort }: Props = $props();

	const m = $derived(t().listing);

	// With JavaScript the list updates on change; without it, the button submits.
	function onChange(event: Event) {
		const url = new URL(page.url.href);
		url.searchParams.set('sort', (event.currentTarget as HTMLSelectElement).value);
		url.searchParams.delete('page');
		goto(url, { reset: false });
	}
</script>

<form method="get" class="flex items-center gap-2">
	{#each [...page.url.searchParams].filter(([k]) => k !== 'sort' && k !== 'page') as [name, value] (name)}
		<input type="hidden" {name} {value} />
	{/each}
	<label for="sort" class="text-sm text-muted-foreground">{m.sortLabel}</label>
	<select
		id="sort"
		name="sort"
		value={sort}
		onchange={onChange}
		class="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-10"
	>
		{#each SORTS as s (s.value)}
			<option value={s.value}>{s.label(m)}</option>
		{/each}
	</select>
	<noscript><Button type="submit" variant="outline">{m.apply}</Button></noscript>
</form>
