<script lang="ts">
	import type { Spec } from '@sa-ecommerce/api';
	import { t } from '#lib/i18n/page.js';

	let { specs, class: className = '' }: { specs: Spec[]; class?: string } = $props();
</script>

<section class={className} aria-labelledby="specs-title">
	<h2 id="specs-title" class="text-lg font-semibold">{t().product.specs}</h2>
	<!-- The outer border hides behind overflow-hidden, whatever the last row holds. -->
	<div class="mt-3 overflow-hidden rounded-2xl border">
		<dl class="-mb-px grid text-sm md:grid-cols-2">
			{#each specs as s (s.name)}
				<div class="grid grid-cols-[2fr_3fr] border-b">
					<dt class="bg-muted/50 px-4 py-3 wrap-anywhere text-muted-foreground">{s.name}</dt>
					<dd class="px-4 py-3 font-medium wrap-anywhere">{s.value}</dd>
				</div>
			{/each}
		</dl>
	</div>
</section>
