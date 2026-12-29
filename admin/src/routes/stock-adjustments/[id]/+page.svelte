<script lang="ts">
	import { page } from '$app/state';
	import DocEditor from '#lib/components/stock/DocEditor.svelte';
</script>

{#key page.params.id}
	<DocEditor kind="adjustment" id={page.params.id} />
{/key}
