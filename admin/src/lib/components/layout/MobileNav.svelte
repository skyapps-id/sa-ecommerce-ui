<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import MenuIcon from '@lucide/svelte/icons/menu';
	import XIcon from '@lucide/svelte/icons/x';
	import { afterNavigate } from '$app/navigation';
	import { buttonVariants } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import SidebarBrand from './SidebarBrand.svelte';
	import SidebarNav from './SidebarNav.svelte';

	const m = $derived(t());
	let open = $state(false);

	afterNavigate(() => {
		open = false;
	});
</script>

<!-- Below lg the sidebar is hidden; this drawer carries the same menu. -->
<DialogPrimitive.Root bind:open>
	<DialogPrimitive.Trigger
		class={buttonVariants({ variant: 'ghost', size: 'icon' })}
		aria-label={m.layout.openMenu}
	>
		<MenuIcon aria-hidden="true" />
	</DialogPrimitive.Trigger>
	<DialogPrimitive.Portal>
		<DialogPrimitive.Overlay
			class="fixed inset-0 z-50 bg-black/50 duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
		/>
		<DialogPrimitive.Content
			class="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] text-sm text-sidebar-foreground duration-200 outline-none data-open:animate-in data-open:slide-in-from-left data-closed:animate-out data-closed:slide-out-to-left"
		>
			<DialogPrimitive.Title class="sr-only">{m.layout.mainMenu}</DialogPrimitive.Title>
			<div
				class="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border pr-2 pl-4"
			>
				<SidebarBrand />
				<DialogPrimitive.Close
					class={buttonVariants({ variant: 'ghost', size: 'icon' })}
					aria-label={m.layout.closeMenu}
				>
					<XIcon aria-hidden="true" />
				</DialogPrimitive.Close>
			</div>
			<SidebarNav />
		</DialogPrimitive.Content>
	</DialogPrimitive.Portal>
</DialogPrimitive.Root>
