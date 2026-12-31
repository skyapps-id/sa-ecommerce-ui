<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import { LOCALES, type Locale } from '@sa-ecommerce/api';
	import * as DropdownMenu from '@sa-ecommerce/ui/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { LANGUAGE_NAME } from '@sa-ecommerce/ui/i18n/index.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { cn } from '@sa-ecommerce/ui/utils.js';

	const label = $derived(t().layout.language);
</script>

<!-- The choice is kept in the browser. -->
<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={cn(buttonVariants({ variant: 'ghost' }), 'gap-1.5 px-2.5')}
		aria-label={`${label}: ${LANGUAGE_NAME[locale.current]}`}
	>
		<GlobeIcon aria-hidden="true" />
		<span aria-hidden="true" class="text-xs font-semibold uppercase">{locale.current}</span>
		<ChevronDownIcon class="size-3.5 text-muted-foreground" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-56">
		<DropdownMenu.Label class="font-normal text-muted-foreground">{label}</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.RadioGroup
			bind:value={() => locale.current, (l) => locale.set(l as Locale)}
			aria-label={label}
		>
			{#each LOCALES as l (l)}
				<DropdownMenu.RadioItem value={l} lang={l} closeOnSelect class="min-h-9">
					<span
						class="w-5 text-xs font-semibold text-muted-foreground uppercase"
						aria-hidden="true"
					>
						{l}
					</span>
					{LANGUAGE_NAME[l]}
				</DropdownMenu.RadioItem>
			{/each}
		</DropdownMenu.RadioGroup>
	</DropdownMenu.Content>
</DropdownMenu.Root>
