<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text';
	import UserIcon from '@lucide/svelte/icons/user';
	import UserRoundIcon from '@lucide/svelte/icons/user-round';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	let { name }: { name: string } = $props();

	const m = $derived(t().nav);
</script>

<!-- Sign-out is a POST, so a link or prefetch can never sign the shopper out. -->
<form id="sign-out" method="post" action="{href('/account')}?/logout" class="hidden"></form>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={cn(buttonVariants({ variant: 'ghost' }), 'h-11 gap-1.5 px-3')}
		aria-label={m.accountMenu(name)}
	>
		<UserIcon aria-hidden="true" />
		<span class="hidden max-w-32 truncate sm:inline">{name}</span>
		<ChevronDownIcon class="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-56">
		<DropdownMenu.Label class="truncate font-normal text-muted-foreground">
			{name}
		</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.Item class="min-h-10">
			{#snippet child({ props })}
				<a href={href('/account')} {...props}>
					<UserRoundIcon aria-hidden="true" />{m.myAccount}
				</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item class="min-h-10">
			{#snippet child({ props })}
				<a href={href('/account/orders')} {...props}>
					<ReceiptTextIcon aria-hidden="true" />{m.myOrders}
				</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<DropdownMenu.Item class="min-h-10 w-full">
			{#snippet child({ props })}
				<button type="submit" form="sign-out" {...props}>
					<LogOutIcon aria-hidden="true" />{m.signOut}
				</button>
			{/snippet}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
