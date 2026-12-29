<script lang="ts">
	import { page } from '$app/state';
	import PurchaseEditor from '#lib/components/purchasing/PurchaseEditor.svelte';
</script>

{#key page.params.id}
	<PurchaseEditor id={page.params.id} />
{/key}
