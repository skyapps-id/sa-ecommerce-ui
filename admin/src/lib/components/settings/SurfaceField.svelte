<script lang="ts">
	import PipetteIcon from '@lucide/svelte/icons/pipette';
	import { deriveSurface, parseColor, type Theme } from '@sa-ecommerce/api';
	import { t } from '#lib/i18n/locale.svelte.js';
	import ColorInput from './ColorInput.svelte';

	interface Props {
		id: string;
		label: string;
		/** Empty (light), "brand", "deep" or #rrggbb. */
		value: string;
		theme: Theme;
	}
	let { id, label, value = $bindable(), theme }: Props = $props();

	const m = $derived(t().storeSettings);
	const MODES = ['light', 'brand', 'deep', 'custom'] as const;
	type Mode = (typeof MODES)[number];

	const mode = $derived<Mode>(
		value === '' ? 'light' : value === 'brand' || value === 'deep' ? value : 'custom'
	);
	const color = $derived(parseColor(value) ?? theme.primary);
	const invalid = $derived(mode === 'custom' && !parseColor(value));
	const swatch: Record<Exclude<Mode, 'custom'>, string> = $derived({
		light: '#ffffff',
		brand: theme.primary,
		deep: theme.primaryDeep
	});

	function choose(next: Mode) {
		if (next === mode) return;
		// Start from the colour on screen.
		if (next === 'custom') value = deriveSurface(value, theme)?.background ?? theme.primary;
		else value = next === 'light' ? '' : next;
	}
</script>

<fieldset>
	<legend class="text-sm font-medium">{label}</legend>
	<div class="mt-2 grid grid-cols-2 gap-2 xl:grid-cols-4">
		{#each MODES as key (key)}
			<button
				type="button"
				class="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs whitespace-nowrap transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none {mode ===
				key
					? 'border-foreground bg-muted font-medium'
					: ''}"
				aria-pressed={mode === key}
				onclick={() => choose(key)}
			>
				{#if key === 'custom'}
					<PipetteIcon class="size-4 shrink-0" aria-hidden="true" />
				{:else}
					<span
						class="size-4 shrink-0 rounded-full ring-1 ring-foreground/30"
						style:background={swatch[key]}
					></span>
				{/if}
				{m.surfaceModes[key]}
			</button>
		{/each}
	</div>
	{#if mode === 'custom'}
		<div class="mt-2 space-y-1.5">
			<!-- An emptied field stays open as "#" instead of jumping to light. -->
			<ColorInput
				{id}
				{value}
				{color}
				{invalid}
				{label}
				describedby={invalid ? `${id}-note` : undefined}
				onpick={(hex) => (value = hex)}
				ontype={(text) => (value = text.trim() || '#')}
			/>
			{#if invalid}
				<p id="{id}-note" class="text-xs text-destructive">{m.errors.color}</p>
			{/if}
		</div>
	{/if}
</fieldset>
