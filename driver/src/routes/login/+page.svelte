<script lang="ts">
	import StoreIcon from '@lucide/svelte/icons/store';
	import { brand } from '@sa-ecommerce/ui/brand.svelte.js';
	import LoginForm from '@sa-ecommerce/ui/components/account/LoginForm.svelte';
	import Vehicle from '#lib/components/Vehicle.svelte';
	import { own } from '#lib/i18n/locale.svelte.js';

	const m = $derived(own());
</script>

<svelte:head><title>{m.title}{brand.name ? ` | ${brand.name}` : ''}</title></svelte:head>

<main class="flex min-h-svh flex-col bg-primary lg:flex-row dark:bg-indigo-800">
	<div
		class="relative isolate flex min-h-64 flex-1 flex-col justify-between overflow-hidden px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 text-white lg:p-10"
	>
		<!-- A trip on its way: driven, the vehicle, and the stops ahead. -->
		<div class="absolute inset-0 -z-10 grid place-items-center" aria-hidden="true">
			<div class="relative h-60 w-120 shrink-0 lg:scale-125">
				<svg viewBox="0 0 480 240" fill="none" class="size-full overflow-visible">
					<g stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">
						<path d="M-160 226 H96 Q120 226 130 206 L150 166 Q158 150 176 150 H240" opacity=".25" />
						<path d="M240 150 H300 Q318 150 326 134 L344 98 Q352 82 370 82 H640" opacity=".7" />
					</g>
					<g fill="currentColor">
						<circle cx="335" cy="116" r="13" />
						<circle cx="420" cy="82" r="13" />
					</g>
					<g class="fill-primary dark:fill-indigo-800">
						<circle cx="335" cy="116" r="6" />
						<circle cx="420" cy="82" r="6" />
					</g>
				</svg>
				<div class="absolute top-17 left-48"><Vehicle heading={60} /></div>
			</div>
		</div>
		<p class="flex items-center gap-2 text-base font-semibold">
			{#if brand.icon}
				<img src={brand.icon} alt="" class="size-6 rounded-md bg-white object-contain" />
			{:else}
				<StoreIcon class="size-5" aria-hidden="true" />
			{/if}
			{brand.name}
		</p>
	</div>
	<div
		class="flex justify-center rounded-t-3xl bg-card px-6 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] lg:w-1/2 lg:items-center lg:rounded-none"
	>
		<LoginForm title={m.title} subtitle={m.subtitle} large />
	</div>
</main>
