<script lang="ts">
	import logo from '@sa-ecommerce/ui/assets/logo.svg';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
</script>

<a href="/" class="flex min-w-0 items-center gap-3 rounded-lg">
	<img src={brand.icon || logo} alt="" class="size-9 shrink-0 rounded-lg object-contain" />
	<span class="min-w-0 leading-tight">
		{#if brand.name}<span class="block truncate font-semibold">{brand.name}</span>{/if}
		<span class="block text-xs text-muted-foreground">Admin</span>
	</span>
</a>
