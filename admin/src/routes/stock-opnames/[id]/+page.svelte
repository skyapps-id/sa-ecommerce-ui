<script lang="ts">
	import { page } from '$app/state';
	import OpnameEditor from '#lib/components/stock/OpnameEditor.svelte';
</script>

{#key page.params.id}
	<OpnameEditor id={page.params.id ?? ''} />
{/key}
