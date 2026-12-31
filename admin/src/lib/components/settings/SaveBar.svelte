<script lang="ts">
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		dirty: boolean;
		saving: boolean;
		ondiscard: () => void;
	}

	let { dirty, saving, ondiscard }: Props = $props();
	const m = $derived(t());
</script>

<!-- Always in reach on a long page. -->
<div
	class="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur sm:bottom-4 sm:px-5"
>
	<p class="flex min-w-0 flex-1 basis-52 items-center gap-2 text-sm" aria-live="polite">
		<span
			class={cn('size-2 shrink-0 rounded-full', dirty ? 'bg-amber-500' : 'bg-emerald-500')}
			aria-hidden="true"
		></span>
		<span class={dirty ? 'font-medium' : 'text-muted-foreground'}>
			{dirty ? m.settings.unsaved : m.settings.upToDate}
		</span>
	</p>
	<div class="flex gap-2 max-sm:w-full">
		{#if dirty}
			<Button
				type="button"
				variant="ghost"
				class="max-sm:flex-1"
				disabled={saving}
				onclick={ondiscard}
			>
				{m.settings.discard}
			</Button>
		{/if}
		<Button type="submit" disabled={saving || !dirty} class="max-sm:flex-1 sm:min-w-32">
			{saving ? m.common.saving : m.common.save}
		</Button>
	</div>
</div>
