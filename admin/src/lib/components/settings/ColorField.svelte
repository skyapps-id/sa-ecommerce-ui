<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ShoppingCartIcon from '@lucide/svelte/icons/shopping-cart';
	import {
		DEFAULT_THEME_COLOR,
		deriveSurface,
		deriveTheme,
		formatRupiah,
		parseColor
	} from '@sa-ecommerce/api';
	import ColorInput from './ColorInput.svelte';
	import SurfaceField from './SurfaceField.svelte';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { THEME_PRESETS } from '#lib/store.js';

	interface Props {
		/** #rrggbb, or empty for the built-in colour. */
		value: string;
		/** Empty, "brand", "deep" or #rrggbb. */
		header: string;
		footer: string;
		name: string;
		logo: string;
		showName: boolean;
	}
	let {
		value = $bindable(),
		header = $bindable(),
		footer = $bindable(),
		name,
		logo,
		showName
	}: Props = $props();

	const m = $derived(t().storeSettings);
	// The same rule as the server's, so a refused value is always marked here.
	const valid = $derived(!value.trim() || !!parseColor(value));
	const color = $derived(parseColor(value) ?? DEFAULT_THEME_COLOR);
	const theme = $derived(deriveTheme(value));
	const top = $derived(deriveSurface(header, theme));
	const bottom = $derived(deriveSurface(footer, theme));
	const note = $derived(
		!valid
			? m.errors.color
			: theme.primaryForeground !== '#ffffff'
				? m.colorBright
				: theme.primary !== color
					? m.colorAdjusted
					: m.colorCustomHelp
	);
	const pick = (hex: string) => (value = hex === DEFAULT_THEME_COLOR ? '' : hex);
</script>

<div class="grid gap-6 lg:grid-cols-2">
	<div class="space-y-5">
		<fieldset>
			<legend class="text-sm font-medium">{m.colorPresets}</legend>
			<div class="mt-2 grid grid-cols-5 gap-2">
				{#each THEME_PRESETS as p (p.key)}
					<button
						type="button"
						class="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border px-1 py-2.5 text-center text-xs transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none {valid &&
						color === p.hex
							? 'border-foreground bg-muted font-medium'
							: 'border-transparent'}"
						aria-pressed={valid && color === p.hex}
						onclick={() => pick(p.hex)}
					>
						<span
							class="grid size-9 place-items-center rounded-full ring-1 ring-foreground/30"
							style:background={p.hex}
							style:color={deriveTheme(p.hex).primaryForeground}
						>
							{#if valid && color === p.hex}<CheckIcon class="size-4" aria-hidden="true" />{/if}
						</span>
						<span>
							{m.colorNames[p.key]}
							{#if p.hex === DEFAULT_THEME_COLOR}
								<span class="sr-only">({m.colorDefault})</span>
							{/if}
						</span>
					</button>
				{/each}
			</div>
		</fieldset>

		<div class="space-y-1.5">
			<Label for="st-color">{m.colorCustom}</Label>
			<ColorInput
				id="st-color"
				{value}
				{color}
				invalid={!valid}
				describedby="st-color-note"
				onpick={pick}
				ontype={(text) => (value = text)}
			/>
			<p
				id="st-color-note"
				class="text-xs {!valid ? 'text-destructive' : 'text-muted-foreground'}"
				aria-live="polite"
			>
				{note}
			</p>
		</div>
	</div>

	<!-- A small shop in the picked colours. The shop is always light, so its
	     colours do not follow the dashboard's dark mode. -->
	<div aria-hidden="true">
		<p class="text-sm font-medium">{m.preview}</p>
		<div class="mt-2 overflow-hidden rounded-xl border bg-white text-slate-900">
			<div
				class="flex items-center gap-3 border-b border-slate-200 px-4 py-3"
				style:background={top?.background}
				style:color={top?.foreground}
				style:border-color={top?.border}
			>
				<span class="flex min-w-0 items-center gap-2">
					{#if logo}<img src={logo} alt="" class="h-6 max-w-24 object-contain" />{/if}
					{#if !logo || showName}
						<span
							class="max-w-28 truncate text-sm font-bold"
							style:color={top?.foreground ?? theme.primaryStrong}
						>
							{name}
						</span>
					{/if}
				</span>
				<span
					class="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-500"
				>
					<SearchIcon class="size-3.5 shrink-0" />
					<span class="truncate">{m.colorSample.search}</span>
				</span>
				<ShoppingCartIcon class="size-4 shrink-0" />
			</div>
			<div class="grid grid-cols-2 gap-3 p-4">
				<div
					class="flex flex-col justify-between rounded-lg p-3 text-white"
					style:background="linear-gradient(to bottom right, {theme.tintForeground}, {theme.primaryStrong})"
				>
					<span class="text-sm font-bold">{m.colorSample.category}</span>
					<span class="text-xs font-semibold">{m.colorSample.seeAll} →</span>
				</div>
				<div class="space-y-2">
					<div class="flex items-start justify-between gap-2">
						<span class="text-sm">{m.colorSample.product}</span>
						<span
							class="rounded-full px-2 py-0.5 text-xs font-medium"
							style:background={theme.tint}
							style:color={theme.primaryStrong}
						>
							{m.colorSample.shipped}
						</span>
					</div>
					<p class="font-bold">{formatRupiah('159000')}</p>
					<span
						class="flex h-8 items-center justify-center rounded-md text-xs font-medium"
						style:background={theme.primary}
						style:color={theme.primaryForeground}
					>
						{m.colorSample.buy}
					</span>
					<span
						class="flex h-8 items-center justify-center rounded-md border text-xs font-medium"
						style:border-color={theme.primaryStrong}
						style:color={theme.primaryStrong}
					>
						{m.colorSample.cart}
					</span>
				</div>
			</div>
			<div
				class="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-100 px-4 py-3 text-xs"
				style:background={bottom?.background}
				style:border-color={bottom?.border}
			>
				<span
					class="truncate text-sm font-bold"
					style:color={bottom?.foreground ?? theme.primaryStrong}
				>
					{name}
				</span>
				<span class="flex shrink-0 gap-3 text-slate-600" style:color={bottom?.muted}>
					<span>{m.colorSample.help}</span>
					<span>{m.colorSample.about}</span>
				</span>
			</div>
		</div>
	</div>
</div>

<div class="mt-6 grid gap-x-6 gap-y-5 border-t pt-5 md:grid-cols-2">
	<SurfaceField id="st-header" label={m.surfaceHeader} bind:value={header} {theme} />
	<SurfaceField id="st-footer" label={m.surfaceFooter} bind:value={footer} {theme} />
</div>
