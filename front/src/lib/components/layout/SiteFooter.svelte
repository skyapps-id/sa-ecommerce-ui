<script lang="ts">
	import { SITE } from '#lib/config.js';
	import { href, t } from '#lib/i18n/page.js';

	const year = new Date().getFullYear();
	const m = $derived(t());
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

<footer class="mt-16 border-t bg-muted">
	<div class="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
		<div>
			<p class="font-heading text-lg font-bold text-primary">{SITE.name}</p>
			<p class="mt-2 text-sm text-muted-foreground">{m.site.description}</p>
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
	</div>
	<p class="border-t py-4 text-center text-xs text-muted-foreground">
		© {year}
		{SITE.name}. {m.footer.rights}
	</p>
</footer>
