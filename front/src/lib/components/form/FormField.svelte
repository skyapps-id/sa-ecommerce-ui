<script lang="ts">
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import type { FullAutoFill, HTMLInputAttributes } from 'svelte/elements';
	import { Input } from '#lib/components/ui/input/index.js';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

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
		/** Shown but not editable; stays readable. */
		readonly?: boolean;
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

	let shown = $state(false);
	const secret = $derived(type === 'password');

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
	<div class="relative">
		<Input
			{id}
			{name}
			type={secret && shown ? 'text' : type}
			bind:value
			class={cn('h-11 read-only:bg-muted md:h-10', secret && 'pr-11')}
			aria-invalid={error ? true : undefined}
			aria-describedby={described}
			{...rest}
		/>
		{#if secret}
			<button
				type="button"
				class="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
				aria-label={shown ? t().auth.hidePassword : t().auth.showPassword}
				aria-controls={id}
				onclick={() => (shown = !shown)}
			>
				{#if shown}
					<EyeOffIcon class="size-5" aria-hidden="true" />
				{:else}
					<EyeIcon class="size-5" aria-hidden="true" />
				{/if}
			</button>
		{/if}
	</div>
	{#if hint}<p id="{id}-hint" class="text-sm text-muted-foreground">{hint}</p>{/if}
	{#if error}<p id="{id}-error" class="text-sm text-destructive">{error}</p>{/if}
</div>
