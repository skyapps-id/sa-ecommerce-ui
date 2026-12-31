<script lang="ts">
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const branches = useBranches();
</script>

<!-- A branch is chosen above, but these figures do not follow it. -->
{#if branches.known && branch.id}
	<p class="flex items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
		<Building2Icon class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
		{t().branches.reportWide}
	</p>
{/if}
