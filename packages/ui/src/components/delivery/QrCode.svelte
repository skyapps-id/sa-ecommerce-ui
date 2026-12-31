<script lang="ts">
	import { encode } from 'uqr';
	import { cn } from '#lib/utils.js';

	interface Props {
		text: string;
		label: string;
		class?: string;
	}

	let { text, label, class: className }: Props = $props();

	const qr = $derived(encode(text, { ecc: 'M', border: 2 }));
	// One path: a square per dark module.
	const path = $derived(
		qr.data
			.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
			.filter(Boolean)
			.join('')
	);
</script>

<!-- Always dark on white: scanners need it in dark mode too. -->
<svg
	viewBox="0 0 {qr.size} {qr.size}"
	role="img"
	aria-label={label}
	shape-rendering="crispEdges"
	class={cn('rounded-lg border bg-white', className)}
>
	<path d={path} fill="#000" />
</svg>
