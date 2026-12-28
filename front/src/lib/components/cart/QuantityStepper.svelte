<script lang="ts">
	import { tick } from 'svelte';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { cn } from '#lib/utils.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		id: string;
		name?: string;
		value: number;
		min?: number;
		max: number;
		/** Accessible name of the group, e.g. "Quantity of Kemeja Flanel". */
		label: string;
		disabled?: boolean;
		size?: 'default' | 'sm';
		/** A new quantity was chosen (buttons, or the field on change). */
		onchange?: (value: number) => void;
	}

	let {
		id,
		name,
		value = $bindable(),
		min = 1,
		max,
		label,
		disabled = false,
		size = 'default',
		onchange
	}: Props = $props();

	const m = $derived(t().product);

	function set(next: number) {
		const clamped = Math.min(Math.max(Math.round(next) || min, min), Math.max(max, min));
		if (clamped === value) return;
		value = clamped;
		// Let the field show the new number first: onchange may submit its form.
		tick().then(() => onchange?.(clamped));
	}

	const btn = $derived(
		cn(
			'grid shrink-0 place-items-center text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:text-muted-foreground/50 disabled:hover:bg-transparent',
			size === 'sm' ? 'size-10' : 'size-11 md:size-10'
		)
	);
</script>

<!-- Buttons for thumbs, the field for typing a number. -->
<div
	role="group"
	aria-label={label}
	class={cn(
		'inline-flex items-center overflow-hidden rounded-lg border border-input bg-background',
		disabled && 'opacity-60'
	)}
>
	<button
		type="button"
		class={btn}
		aria-label={m.decrease}
		aria-controls={id}
		disabled={disabled || value <= min}
		onclick={() => set(value - 1)}
	>
		<Minus class="size-4" aria-hidden="true" />
	</button>
	<input
		{id}
		{name}
		type="number"
		inputmode="numeric"
		{min}
		max={Math.max(max, min)}
		{disabled}
		aria-label={label}
		class={cn(
			'w-12 [appearance:textfield] border-x border-input bg-transparent text-center font-semibold tabular-nums outline-none focus-visible:bg-muted [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
			size === 'sm' ? 'h-10 text-sm' : 'h-11 md:h-10'
		)}
		{value}
		onchange={(e) => set(Number(e.currentTarget.value))}
	/>
	<button
		type="button"
		class={btn}
		aria-label={m.increase}
		aria-controls={id}
		disabled={disabled || value >= max}
		onclick={() => set(value + 1)}
	>
		<Plus class="size-4" aria-hidden="true" />
	</button>
</div>
