<script lang="ts">
	import { page } from '$app/state';
	import RoleEditor from '#lib/components/users/RoleEditor.svelte';
</script>

<RoleEditor from={page.url.searchParams.get('from') ?? ''} />
