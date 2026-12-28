<script lang="ts">
	import { page } from '$app/state';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import { LOCALES } from '@sa-ecommerce/api';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { LANGUAGE_NAME } from '#lib/i18n/index.js';
	import { currentAlternates, currentLocale, t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';

	const m = $derived(t().nav);
	const locale = $derived(currentLocale());
	// The same page in each language; the query (search, sort) carries over.
	const hrefOf = (l: (typeof LOCALES)[number]) => `${currentAlternates()[l]}${page.url.search}`;
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={cn(buttonVariants({ variant: 'ghost' }), 'h-11 gap-1.5 px-3')}
		aria-label={`${m.language}: ${LANGUAGE_NAME[locale]}`}
	>
		<GlobeIcon aria-hidden="true" />
		<span aria-hidden="true" class="text-sm font-semibold uppercase">{locale}</span>
		<ChevronDownIcon class="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-48">
		<DropdownMenu.Label class="font-normal text-muted-foreground">{m.language}</DropdownMenu.Label>
		<DropdownMenu.Separator />
		{#each LOCALES as l (l)}
			<DropdownMenu.Item class="min-h-10">
				{#snippet child({ props })}
					<a
						href={hrefOf(l)}
						hreflang={l}
						lang={l}
						aria-current={l === locale ? 'true' : undefined}
						{...props}
					>
						<span class="w-6 text-xs font-semibold text-muted-foreground uppercase">{l}</span>
						<span class="flex-1">{LANGUAGE_NAME[l]}</span>
						{#if l === locale}<CheckIcon class="text-primary" aria-hidden="true" />{/if}
					</a>
				{/snippet}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
