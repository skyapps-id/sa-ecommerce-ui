<script lang="ts">
	import ClockIcon from '@lucide/svelte/icons/clock';
	import MailIcon from '@lucide/svelte/icons/mail';
	import MapPinIcon from '@lucide/svelte/icons/map-pin';
	import MessageCircleIcon from '@lucide/svelte/icons/message-circle';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import { href, store, t } from '#lib/i18n/page.js';
	import { socialLinks, whatsappUrl } from '#lib/store.js';

	/** Its own colours (lib/theme.ts); none is the light footer. */
	let { surface }: { surface?: string } = $props();

	const year = new Date().getFullYear();
	const m = $derived(t());
	const s = $derived(store());
	const social = $derived(socialLinks(s));
	const contacts = $derived(
		[
			{ icon: MessageCircleIcon, text: s.whatsapp, url: whatsappUrl(s.whatsapp), name: 'WhatsApp' },
			{ icon: PhoneIcon, text: s.phone, url: `tel:${s.phone}` },
			{ icon: MailIcon, text: s.email, url: `mailto:${s.email}` },
			{ icon: MapPinIcon, text: s.address },
			{ icon: ClockIcon, text: s.hours }
		].filter((c) => c.text)
	);
	const help = $derived([
		{ path: '/help/how-to-shop', label: m.footer.howToShop },
		{ path: '/help/shipping', label: m.footer.shipping },
		{ path: '/help/returns', label: m.footer.returns }
	]);
	const about = $derived([
		{ path: '/about', label: m.footer.aboutUs },
		{ path: '/privacy-policy', label: m.footer.privacy },
		{ path: '/terms', label: m.footer.terms }
	]);
</script>

<footer
	class="mt-16 border-t text-foreground {surface ? 'bg-background' : 'bg-muted'}"
	style={surface}
>
	<div
		class="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 {contacts.length
			? 'lg:grid-cols-[1.5fr_1fr_1fr_1.5fr]'
			: 'lg:grid-cols-[2fr_1fr_1fr]'}"
	>
		<div>
			<p class="font-heading text-lg font-bold text-primary">{s.name}</p>
			{#if s.description}
				<p class="mt-2 text-sm text-muted-foreground">{s.description}</p>
			{/if}
			{#if social.length}
				<h2 class="mt-5 text-sm font-semibold">{m.footer.follow}</h2>
				<ul class="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
					{#each social as l (l.label)}
						<li>
							<a
								class="hover:text-foreground hover:underline"
								href={l.url}
								target="_blank"
								rel="noopener noreferrer"
							>
								{l.label}
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
		{#each [{ title: m.footer.help, links: help }, { title: m.footer.about, links: about }] as group (group.title)}
			<nav aria-label={group.title}>
				<h2 class="text-sm font-semibold">{group.title}</h2>
				<ul class="mt-3 space-y-2 text-sm text-muted-foreground">
					{#each group.links as link (link.path)}
						<li>
							<a class="hover:text-foreground hover:underline" href={href(link.path)}>
								{link.label}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/each}
		{#if contacts.length}
			<div>
				<h2 class="text-sm font-semibold">{m.footer.contact}</h2>
				<ul class="mt-3 space-y-2 text-sm text-muted-foreground">
					{#each contacts as c (c.icon)}
						<li class="flex items-start gap-2">
							<c.icon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{#if c.url}
								<a
									class="min-w-0 wrap-break-word hover:text-foreground hover:underline"
									href={c.url}
								>
									{#if c.name}<span class="sr-only">{c.name}:</span>{/if}
									{c.text}
								</a>
							{:else}
								<span class="min-w-0 wrap-break-word whitespace-pre-line">{c.text}</span>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
	<p class="border-t py-4 text-center text-xs text-muted-foreground">
		© {year}
		{s.name}. {m.footer.rights}
	</p>
</footer>
