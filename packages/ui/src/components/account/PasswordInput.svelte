<script lang="ts">
	import DicesIcon from '@lucide/svelte/icons/dices';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { randomPassword } from '#lib/password.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		id: string;
		label: string;
		value: string;
		hint?: string;
		error?: string;
		autocomplete?: 'current-password' | 'new-password';
		/** Offers a random password, shown so it can be passed on. */
		generate?: boolean;
		/** On the field itself, such as its height. */
		inputClass?: string;
		required?: boolean;
	}

	let {
		id,
		label,
		value = $bindable(),
		hint,
		error,
		autocomplete = 'new-password',
		generate = false,
		inputClass,
		required = false
	}: Props = $props();
	const m = $derived(t().access);
	let shown = $state(false);
</script>

<div class="space-y-1.5">
	<Label for={id}>{label}</Label>
	<div class="flex gap-2">
		<div class="relative min-w-0 flex-1">
			<Input
				{id}
				type={shown ? 'text' : 'password'}
				bind:value
				{autocomplete}
				maxlength={72}
				{required}
				class={cn('pr-11', shown && value && 'font-mono', inputClass)}
				aria-invalid={!!error}
				aria-describedby={error || hint ? `${id}-note` : undefined}
			/>
			<button
				type="button"
				class="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
				aria-label={shown ? m.hide : m.show}
				title={shown ? m.hide : m.show}
				onclick={() => (shown = !shown)}
			>
				{#if shown}<EyeOffIcon class="size-4" aria-hidden="true" />
				{:else}<EyeIcon class="size-4" aria-hidden="true" />{/if}
			</button>
		</div>
		{#if generate}
			<Button
				variant="outline"
				onclick={() => {
					value = randomPassword();
					shown = true;
				}}
			>
				<DicesIcon aria-hidden="true" />{m.generate}
			</Button>
		{/if}
	</div>
	{#if error || hint}
		<p id="{id}-note" class={cn('text-xs', error ? 'text-destructive' : 'text-muted-foreground')}>
			{error || hint}
		</p>
	{/if}
</div>
