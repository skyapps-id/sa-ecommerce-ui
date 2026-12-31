<script lang="ts">
	import type { Snippet } from 'svelte';

	/** The one thing to do now, at the thumb; beside the map it keeps to its column. */
	let { children }: { children: Snippet } = $props();
</script>

<div
	class="fixed inset-x-0 bottom-0 z-30 m-0! border-t bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:left-auto lg:w-md lg:border-l"
>
	<div class="mx-auto max-w-lg">{@render children()}</div>
</div>
