<script lang="ts">
	import { page } from '$app/state';
	import ReturnEditor from '#lib/components/purchasing/ReturnEditor.svelte';
</script>

<ReturnEditor fromPurchase={page.url.searchParams.get('purchase') ?? ''} />
