<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import type { ProductSort } from '@sa-ecommerce/api';
	import { Button } from '#lib/components/ui/button/index.js';
	import { SORTS, paramHref } from '#lib/listing.js';
	import { store, t } from '#lib/i18n/page.js';

	interface Props {
		sort: ProductSort;
		/** The chosen city; empty for all. */
		place: string;
	}

	let { sort, place }: Props = $props();

	const m = $derived(t().listing);
	// A city from an old link stays visible, so it can be switched off.
	const places = $derived(
		place && !store().places.includes(place) ? [...store().places, place] : store().places
	);
	const own = $derived(['sort', 'page', ...(places.length ? ['place'] : [])]);
	const field = 'flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2';
	const select =
		'h-11 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-auto md:h-10';

	// With JavaScript the list updates on change; without it, the button submits.
	function onChange(event: Event) {
		const { name, value } = event.currentTarget as HTMLSelectElement;
		goto(paramHref(page.url, name as 'sort' | 'place', value), { reset: false });
	}
</script>

<form
	method="get"
	class="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-x-4"
>
	{#each [...page.url.searchParams].filter(([k]) => !own.includes(k)) as [name, value] (name)}
		<input type="hidden" {name} {value} />
	{/each}
	{#if places.length}
		<div class={field}>
			<label for="place" class="text-sm text-muted-foreground">{m.placeLabel}</label>
			<select id="place" name="place" value={place} onchange={onChange} class={select}>
				<option value="">{m.allPlaces}</option>
				{#each places as p (p)}
					<option value={p}>{p}</option>
				{/each}
			</select>
		</div>
	{/if}
	<div class={field}>
		<label for="sort" class="text-sm text-muted-foreground">{m.sortLabel}</label>
		<select id="sort" name="sort" value={sort} onchange={onChange} class={select}>
			{#each SORTS as s (s.value)}
				<option value={s.value}>{s.label(m)}</option>
			{/each}
		</select>
	</div>
	<noscript><Button type="submit" variant="outline">{m.apply}</Button></noscript>
</form>
