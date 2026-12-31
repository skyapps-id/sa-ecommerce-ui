<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { shownAmount, typedAmount } from '#lib/promotions.js';

	/** A whole number: value holds the digits, the input shows thousand separators. */
	let {
		value = $bindable(),
		...rest
	}: Omit<ComponentProps<typeof Input>, 'value' | 'files' | 'type'> & { value: string } = $props();
</script>

<Input
	{...rest}
	inputmode="numeric"
	autocomplete="off"
	value={shownAmount(value)}
	oninput={(e) => {
		value = typedAmount(e.currentTarget.value).slice(0, 12);
		// Also when nothing changed, e.g. after a letter.
		e.currentTarget.value = shownAmount(value);
	}}
/>
