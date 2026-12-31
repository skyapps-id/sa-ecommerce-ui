<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	let { page = $bindable(), hasMore }: { page: number; hasMore: boolean } = $props();
	const m = $derived(t());
</script>

{#if page > 1 || hasMore}
	<nav aria-label={m.common.pagination} class="flex items-center justify-end gap-2">
		<span class="text-muted-foreground">{m.common.page(page)}</span>
		<Button
			variant="outline"
			size="icon-sm"
			disabled={page === 1}
			onclick={() => (page -= 1)}
			aria-label={m.common.previousPage}
		>
			<ChevronLeftIcon aria-hidden="true" />
		</Button>
		<Button
			variant="outline"
			size="icon-sm"
			disabled={!hasMore}
			onclick={() => (page += 1)}
			aria-label={m.common.nextPage}
		>
			<ChevronRightIcon aria-hidden="true" />
		</Button>
	</nav>
{/if}
