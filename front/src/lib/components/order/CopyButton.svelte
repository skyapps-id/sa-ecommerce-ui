<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		value: string;
		/** What is copied, for screen readers: "Salin nomor virtual account". */
		label: string;
	}

	let { value, label }: Props = $props();

	const m = $derived(t().orders.payCode);
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			copied = true;
			clearTimeout(timer);
			timer = setTimeout(() => (copied = false), 2000);
		} catch {
			// Clipboard refused: the value stays visible to copy by hand.
		}
	}
</script>

<!-- "Copied" floats below, clear of the value: the button keeps its size, so nothing around it moves. -->
<span class="relative inline-flex shrink-0">
	<Button
		type="button"
		variant="outline"
		size="sm"
		class="bg-card"
		aria-label={label}
		onclick={copy}
	>
		{#if copied}<Check class="text-primary" aria-hidden="true" />
		{:else}<Copy aria-hidden="true" />{/if}{m.copy}
	</Button>
	{#if copied}
		<span
			class="pointer-events-none absolute top-full left-1/2 z-10 mt-1 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background"
			aria-hidden="true"
		>
			{m.copied}
		</span>
	{/if}
	<span class="sr-only" aria-live="polite">{copied ? m.copied : ''}</span>
</span>
