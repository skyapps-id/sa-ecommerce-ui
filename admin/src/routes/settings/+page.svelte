<script lang="ts">
	import { goto } from '$app/navigation';
	import { canOpen } from '#lib/session.svelte.js';

	// The menu opens Settings on the first tab the user may see.
	const TABS = [
		'/settings/general',
		'/settings/shipping',
		'/settings/payments',
		'/settings/accounting'
	];
	$effect(() => {
		const first = TABS.find(canOpen);
		if (first) void goto(first, { replace: true });
	});
</script>
