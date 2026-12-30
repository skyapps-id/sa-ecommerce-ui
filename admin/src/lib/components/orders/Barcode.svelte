<script lang="ts">
	import { barcodePath } from '#lib/barcode.js';

	let { value, class: className = '' }: { value: string; class?: string } = $props();

	const bars = $derived(barcodePath(value));
</script>

<!-- Ten quiet modules on both sides, which scanners need. -->
<svg
	viewBox="-10 0 {bars.width + 20} 1"
	preserveAspectRatio="none"
	shape-rendering="crispEdges"
	class={className}
	role="img"
	aria-label={value}
>
	<path d={bars.path} fill="#000" />
</svg>
