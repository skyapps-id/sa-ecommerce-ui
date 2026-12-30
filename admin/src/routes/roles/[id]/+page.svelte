<script lang="ts">
	import { page } from '$app/state';
	import RoleEditor from '#lib/components/users/RoleEditor.svelte';
</script>

{#key page.params.id}
	<RoleEditor id={page.params.id ?? ''} />
{/key}
