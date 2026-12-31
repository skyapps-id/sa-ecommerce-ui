<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { Textarea } from '@sa-ecommerce/ui/components/ui/textarea/index.js';

	interface Props {
		id: string;
		label: string;
		value: string;
		error?: string;
		help?: string;
		placeholder?: string;
		maxlength?: number;
		/** Shows how many characters are used, against this advised length. */
		advised?: number;
		/** More than one makes it a textarea. */
		rows?: number;
		lang?: string;
		type?: 'text' | 'email' | 'tel';
		inputmode?: HTMLInputAttributes['inputmode'];
		class?: string;
	}

	let {
		id,
		label,
		value = $bindable(),
		error,
		help,
		placeholder,
		maxlength,
		advised,
		rows = 1,
		lang,
		type = 'text',
		inputmode,
		class: className = ''
	}: Props = $props();

	const describedby = $derived(error || help ? `${id}-note` : undefined);
</script>

<div class="space-y-1.5 {className}">
	<div class="flex items-baseline justify-between gap-2">
		<Label for={id}>{label}</Label>
		{#if advised}
			<span
				class="text-xs tabular-nums {value.length > advised
					? 'text-warning-text'
					: 'text-muted-foreground'}"
			>
				{value.length}/{advised}
			</span>
		{/if}
	</div>
	{#if rows > 1}
		<Textarea
			{id}
			bind:value
			{rows}
			{maxlength}
			{placeholder}
			{lang}
			aria-invalid={!!error}
			aria-describedby={describedby}
		/>
	{:else}
		<Input
			{id}
			bind:value
			{type}
			{inputmode}
			{maxlength}
			{placeholder}
			{lang}
			aria-invalid={!!error}
			aria-describedby={describedby}
		/>
	{/if}
	{#if error || help}
		<p id="{id}-note" class="text-xs {error ? 'text-destructive' : 'text-muted-foreground'}">
			{error || help}
		</p>
	{/if}
</div>
