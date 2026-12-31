<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { branch } from '@sa-ecommerce/ui/branch.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';
	import { useBranches } from '#lib/branches.svelte.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	const mb = $derived(t().branches);
	const branches = useBranches();
	const queryClient = useQueryClient();
	const name = $derived(branches.list.find((b) => b.id === branch.id)?.name ?? mb.all);

	let arrived = false;
	afterNavigate(() => (arrived = true));

	async function choose(id: string) {
		if (id === branch.id) return;
		// A document of the other branch would not be found: back to its list.
		const detail = page.params.id || page.params.no;
		arrived = false;
		await goto(detail ? `/${page.url.pathname.split('/')[1]}` : page.url.href);
		// A page with unsaved changes asked first, and stays.
		if (!arrived) return;
		branch.set(id);
		queryClient.removeQueries({ type: 'inactive' });
		void queryClient.resetQueries({ predicate: (q) => q.queryKey[0] !== 'branches' });
	}
</script>

{#if branches.list.length === 1}
	<!-- Nothing to choose; a phone keeps the room for the store's name. -->
	<p class="flex min-w-0 items-center gap-1.5 px-2.5 text-sm font-medium max-sm:hidden">
		<Building2Icon class="size-4 text-muted-foreground" aria-hidden="true" />
		<span class="sr-only">{mb.branch}:</span>
		<span class="max-w-48 truncate">{branches.list[0].name}</span>
	</p>
{:else if branches.known}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger
			class={cn(buttonVariants({ variant: 'outline' }), 'min-w-0 gap-1.5 px-2.5')}
			data-branch-picker
			aria-label="{mb.pick}: {name}"
		>
			<Building2Icon class="text-muted-foreground max-sm:hidden" aria-hidden="true" />
			<span class="max-w-24 truncate sm:max-w-48">{name}</span>
			<ChevronDownIcon class="size-3.5 text-muted-foreground" aria-hidden="true" />
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="w-64">
			<DropdownMenu.Label class="font-normal text-muted-foreground">
				{mb.pickHelp}
			</DropdownMenu.Label>
			<DropdownMenu.Separator />
			<DropdownMenu.RadioGroup
				bind:value={() => branch.id, (id) => void choose(id)}
				aria-label={mb.pick}
			>
				<DropdownMenu.RadioItem value="" closeOnSelect class="min-h-9">
					{mb.all}
				</DropdownMenu.RadioItem>
				{#each branches.list as b (b.id)}
					<DropdownMenu.RadioItem value={b.id} closeOnSelect class="min-h-9">
						<span class={cn('min-w-0 truncate', !b.is_active && 'text-muted-foreground')}>
							{b.name}
						</span>
						<span class="ml-auto font-mono text-xs text-muted-foreground">{b.code}</span>
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/if}
