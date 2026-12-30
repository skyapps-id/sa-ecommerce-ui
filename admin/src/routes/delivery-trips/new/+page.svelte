<script lang="ts">
	import { page } from '$app/state';
	import TripEditor from '#lib/components/delivery/TripEditor.svelte';
</script>

<TripEditor preselect={page.url.searchParams.get('order') ?? ''} />
