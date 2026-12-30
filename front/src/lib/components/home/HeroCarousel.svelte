<script lang="ts">
	import { onMount } from 'svelte';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import type { PublicBanner } from '@sa-ecommerce/api';
	import { bannerHref, isExternal } from '#lib/banner.js';
	import { cn } from '#lib/utils.js';
	import { currentLocale, t } from '#lib/i18n/page.js';

	const INTERVAL_MS = 5000;
	/** After a swipe or tap, wait this long before autoplay goes on. */
	const RESUME_AFTER_TOUCH_MS = 8000;

	interface Props {
		banners: PublicBanner[];
	}

	let { banners }: Props = $props();

	const m = $derived(t().home);
	const slides = $derived(
		banners.map((b) => {
			const link = bannerHref(b.link_url, currentLocale());
			return { ...b, link, external: link ? isExternal(link) : false };
		})
	);
	const many = $derived(slides.length > 1);

	let track: HTMLDivElement | undefined = $state();
	let current = $state(0);
	// Autoplay stops for the user's pause, pointer or keyboard focus on the
	// carousel, a recent touch, a hidden tab, and for reduced motion.
	let paused = $state(false);
	let hovered = $state(false);
	let focused = $state(false);
	let touchedAt = $state(0);
	let reducedMotion = $state(true);
	let hidden = $state(false);

	function goTo(i: number) {
		if (!track) return;
		const n = slides.length;
		const next = ((i % n) + n) % n;
		track.scrollTo({
			left: next * track.clientWidth,
			behavior: reducedMotion ? 'instant' : 'smooth'
		});
	}

	// The scroll position is the source of truth: swipes, keys and buttons all
	// move it, and the dots follow.
	let frame = 0;
	function onScroll() {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => {
			if (track && track.clientWidth > 0) {
				current = Math.round(track.scrollLeft / track.clientWidth);
			}
		});
	}

	onMount(() => {
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		const readMotion = () => (reducedMotion = motion.matches);
		const readVisibility = () => (hidden = document.hidden);
		readMotion();
		readVisibility();
		motion.addEventListener('change', readMotion);
		document.addEventListener('visibilitychange', readVisibility);
		return () => {
			cancelAnimationFrame(frame);
			motion.removeEventListener('change', readMotion);
			document.removeEventListener('visibilitychange', readVisibility);
		};
	});

	const autoplay = $derived(many && !reducedMotion && !paused);

	$effect(() => {
		if (!autoplay || hovered || focused || hidden) return;
		const timer = setInterval(() => {
			if (Date.now() - touchedAt < RESUME_AFTER_TOUCH_MS) return;
			goTo(current + 1);
		}, INTERVAL_MS);
		return () => clearInterval(timer);
	});

	function onFocusOut(event: FocusEvent) {
		const to = event.relatedTarget as Node | null;
		if (!to || !(event.currentTarget as HTMLElement).contains(to)) focused = false;
	}
</script>

<section
	class="group/carousel relative"
	aria-roledescription="carousel"
	aria-label={m.bannersLabel}
	onpointerenter={(e) => e.pointerType === 'mouse' && (hovered = true)}
	onpointerleave={() => (hovered = false)}
	onpointerdown={() => (touchedAt = Date.now())}
	onfocusin={() => (focused = true)}
	onfocusout={onFocusOut}
>
	<div
		bind:this={track}
		onscroll={onScroll}
		class="flex snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain rounded-2xl bg-secondary [&::-webkit-scrollbar]:hidden"
		aria-live={autoplay && !hovered && !focused ? 'off' : 'polite'}
	>
		{#each slides as b, i (b.id)}
			<div
				class="w-full shrink-0 snap-start snap-always"
				role="group"
				aria-roledescription="slide"
				aria-label={m.slideOf(i + 1, slides.length)}
				inert={many && i !== current}
			>
				{#snippet picture()}
					<picture>
						{#if b.mobile_image_url}
							<source media="(max-width: 639px)" srcset={b.mobile_image_url} />
						{/if}
						<img
							src={b.image_url}
							alt={b.title}
							class="aspect-2/1 w-full object-cover sm:aspect-3/1"
							loading={i === 0 ? 'eager' : 'lazy'}
							fetchpriority={i === 0 ? 'high' : 'auto'}
							decoding={i === 0 ? 'sync' : 'async'}
							draggable="false"
						/>
					</picture>
				{/snippet}
				{#if b.link}
					<a
						href={b.link}
						rel={b.external ? 'noopener' : undefined}
						class="block rounded-2xl focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
					>
						{@render picture()}
					</a>
				{:else}
					{@render picture()}
				{/if}
			</div>
		{/each}
	</div>

	{#if many}
		<button
			type="button"
			class="absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-background/90 text-foreground shadow-md transition-opacity duration-200 hover:bg-background focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none md:grid md:opacity-0 md:group-hover/carousel:opacity-100"
			onclick={() => goTo(current - 1)}
			aria-label={m.previousSlide}
		>
			<ChevronLeftIcon class="size-5" aria-hidden="true" />
		</button>
		<button
			type="button"
			class="absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-background/90 text-foreground shadow-md transition-opacity duration-200 hover:bg-background focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none md:grid md:opacity-0 md:group-hover/carousel:opacity-100"
			onclick={() => goTo(current + 1)}
			aria-label={m.nextSlide}
		>
			<ChevronRightIcon class="size-5" aria-hidden="true" />
		</button>

		<div
			class="mt-1 flex items-center justify-center gap-1 lg:absolute lg:right-4 lg:bottom-4 lg:mt-0 lg:h-9 lg:rounded-full lg:bg-background/90 lg:pr-2 lg:shadow-md"
		>
			<!-- Hidden by CSS, not script: it must not pop in after the page shows. -->
			<button
				type="button"
				class="grid size-11 cursor-pointer place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hidden"
				onclick={() => (paused = !paused)}
				aria-label={paused ? m.playSlides : m.pauseSlides}
			>
				{#if paused}
					<PlayIcon class="size-4" aria-hidden="true" />
				{:else}
					<PauseIcon class="size-4" aria-hidden="true" />
				{/if}
			</button>
			{#each slides as b, i (b.id)}
				<!-- 44px tap target around a small dot. -->
				<button
					type="button"
					class="group/dot grid h-11 w-8 cursor-pointer place-items-center focus-visible:outline-none"
					onclick={() => goTo(i)}
					aria-label={m.goToSlide(i + 1)}
					aria-current={i === current ? 'true' : undefined}
				>
					<span
						class={cn(
							'block h-2 rounded-full transition-all duration-300 group-focus-visible/dot:ring-3 group-focus-visible/dot:ring-ring',
							i === current ? 'w-5 bg-primary' : 'w-2 bg-muted-foreground/40'
						)}
					></span>
				</button>
			{/each}
		</div>
	{/if}
</section>
