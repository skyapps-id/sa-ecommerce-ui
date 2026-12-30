<script lang="ts">
	import SidebarBrand from './SidebarBrand.svelte';
	import SidebarNav from './SidebarNav.svelte';
</script>

<!-- Only the groups scroll: the store's name and the settings stay in place. -->
<aside
	class="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex print:hidden"
>
	<div class="flex h-16 shrink-0 items-center border-b border-sidebar-border px-4">
		<SidebarBrand />
	</div>
	<SidebarNav />
</aside>
