<script lang="ts">
	import { onMount } from 'svelte';
	import { clockOffset, msLeft, pad, parts } from '#lib/countdown.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		/** When the countdown reaches 0 (RFC 3339). */
		target: string;
		/** The server's time when the data was read (RFC 3339). */
		serverTime?: string;
		/** Read by screen readers, updated once a minute: "Berakhir dalam 1 jam 5 menit". */
		label: (hours: number, minutes: number) => string;
		/** boxes: digits in tiles (home); inline: plain digits (product, cart). */
		look?: 'boxes' | 'inline';
		class?: string;
		/** Classes of each digit tile (look boxes). */
		boxClass?: string;
		onend?: () => void;
	}

	let {
		target,
		serverTime,
		label,
		look = 'boxes',
		class: className,
		boxClass = 'bg-foreground text-background',
		onend
	}: Props = $props();

	// Until mounted (and during SSR) the time left is as the server saw it.
	let offset = $state<number | null>(null);
	let now = $state(0);

	// Again whenever fresher data brings a new server time.
	$effect(() => {
		offset = clockOffset(serverTime);
		now = Date.now();
	});
	onMount(() => {
		const timer = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(timer);
	});

	const left = $derived(
		offset === null
			? msLeft(target, 0, serverTime ? Date.parse(serverTime) : Date.parse(target))
			: msLeft(target, offset, now)
	);
	const p = $derived(parts(left));
	// Screen readers hear the minute, not every tick.
	const spoken = $derived(label(p.hours, p.minutes));

	let ended = false;
	$effect(() => {
		if (offset !== null && left === 0 && !ended) {
			ended = true;
			onend?.();
		}
	});
</script>

<span class={cn('inline-flex items-center', className)}>
	<span class="sr-only">{spoken}</span>
	<span aria-hidden="true" class="inline-flex items-center gap-1 font-semibold tabular-nums">
		{#each [p.hours, p.minutes, p.seconds] as n, i (i)}
			{#if i > 0}<span>:</span>{/if}
			{#if look === 'boxes'}
				<span class={cn('min-w-7 rounded-md px-1 py-0.5 text-center text-sm', boxClass)}>
					{pad(n)}
				</span>
			{:else}
				<span>{pad(n)}</span>
			{/if}
		{/each}
	</span>
</span>
