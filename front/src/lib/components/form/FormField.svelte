<script lang="ts">
	import type { FullAutoFill, HTMLInputAttributes } from 'svelte/elements';
	import { Input } from '#lib/components/ui/input/index.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		id: string;
		name: string;
		label: string;
		type?: 'text' | 'email' | 'password' | 'tel';
		value?: string | null;
		placeholder?: string;
		hint?: string;
		/** Already translated error text. */
		error?: string;
		/** Shows "(optional)" after the label. */
		optional?: boolean;
		required?: boolean;
		disabled?: boolean;
		autocomplete?: FullAutoFill;
		inputmode?: HTMLInputAttributes['inputmode'];
		minlength?: number;
		maxlength?: number;
		pattern?: string;
	}

	let {
		id,
		name,
		label,
		type = 'text',
		value = $bindable(''),
		hint,
		error,
		optional = false,
		...rest
	}: Props = $props();

	const described = $derived(
		[hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined
	);
</script>

<!-- Label above, hint and error below, tied together for screen readers. -->
<div class="space-y-1.5">
	<label for={id} class="block text-sm font-medium">
		{label}
		{#if optional}<span class="font-normal text-muted-foreground">({t().auth.optional})</span>{/if}
	</label>
	<Input
		{id}
		{name}
		{type}
		bind:value
		class="h-11 md:h-10"
		aria-invalid={error ? true : undefined}
		aria-describedby={described}
		{...rest}
	/>
	{#if hint}<p id="{id}-hint" class="text-sm text-muted-foreground">{hint}</p>{/if}
	{#if error}<p id="{id}-error" class="text-sm text-destructive">{error}</p>{/if}
</div>
