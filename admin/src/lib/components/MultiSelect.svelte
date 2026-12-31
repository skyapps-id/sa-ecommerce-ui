<script lang="ts" generics="T extends string">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import { nativeSelect } from '#lib/stock.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	interface Props {
		/** Chosen values; none means all. */
		value: T[];
		options: { value: T; label: string; count?: number }[];
		label: string;
		/** Shown when nothing is chosen, and the item that clears the choice. */
		allLabel: string;
		onchange?: () => void;
		class?: string;
	}

	let {
		value = $bindable(),
		options,
		label,
		allLabel,
		onchange,
		class: className
	}: Props = $props();

	const text = $derived(
		options
			.filter((o) => value.includes(o.value))
			.map((o) => o.label)
			.join(', ') || allLabel
	);

	function set(next: T[]) {
		value = next;
		onchange?.();
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		aria-label="{label}: {text}"
		class={cn(nativeSelect, 'flex items-center justify-between gap-2 pr-2.5', className)}
	>
		<span class="truncate">{text}</span>
		<ChevronDownIcon class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content class="min-w-48">
		<DropdownMenu.CheckboxItem
			class="max-sm:py-2.5"
			bind:checked={() => value.length === 0, () => set([])}
		>
			{allLabel}
		</DropdownMenu.CheckboxItem>
		<DropdownMenu.Separator />
		{#each options as o (o.value)}
			<DropdownMenu.CheckboxItem
				class="max-sm:py-2.5"
				bind:checked={
					() => value.includes(o.value),
					(on) => set(on ? [...value, o.value] : value.filter((v) => v !== o.value))
				}
			>
				{o.label}
				{#if o.count}
					<span class="ml-auto pl-3 text-xs text-muted-foreground tabular-nums">{o.count}</span>
				{/if}
			</DropdownMenu.CheckboxItem>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
