<script lang="ts">
	import { page } from '$app/state';
	import ReturnEditor from '#lib/components/purchasing/ReturnEditor.svelte';
</script>

{#key page.params.id}
	<ReturnEditor id={page.params.id} />
{/key}
