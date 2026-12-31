<script lang="ts">
	import StoreIcon from '@lucide/svelte/icons/store';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
</script>

<a href="/" class="flex min-w-0 items-center gap-3 rounded-lg">
	{#if brand.icon}
		<img src={brand.icon} alt="" class="size-9 shrink-0 rounded-lg object-contain" />
	{:else}
		<span
			class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"
			aria-hidden="true"
		>
			<StoreIcon class="size-4.5" />
		</span>
	{/if}
	<span class="min-w-0 leading-tight">
		{#if brand.name}<span class="block truncate font-semibold">{brand.name}</span>{/if}
		<span class="block text-xs text-muted-foreground">Admin</span>
	</span>
</a>
