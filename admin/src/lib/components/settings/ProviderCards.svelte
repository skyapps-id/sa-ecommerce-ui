<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import PlugIcon from '@lucide/svelte/icons/plug';
	import Settings2Icon from '@lucide/svelte/icons/settings-2';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { Provider } from '@sa-ecommerce/api';
	import ProviderDialog from './ProviderDialog.svelte';
	import SettingsCard from './SettingsCard.svelte';
	import { Badge } from '@sa-ecommerce/ui/components/ui/badge/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Skeleton } from '@sa-ecommerce/ui/components/ui/skeleton/index.js';
	import { errorMessage } from '@sa-ecommerce/ui/api.js';
	import { locale, t } from '#lib/i18n/locale.svelte.js';
	import { providerSource, type ProviderKind } from '#lib/integrations.js';
	import { formatDateTime } from '@sa-ecommerce/ui/format.js';

	let { kind }: { kind: ProviderKind } = $props();

	const m = $derived(t());
	const mi = $derived(m.integrations);
	const source = $derived(providerSource(kind));
	const title = $derived(
		{ payment: mi.paymentTitle, shipping: mi.shippingTitle, storage: m.storage.providersTitle }[
			kind
		]
	);
	const help = $derived(
		{ payment: mi.paymentHelp, shipping: mi.shippingHelp, storage: m.storage.providersHelp }[kind]
	);
	const listQ = createQuery(() => ({
		queryKey: [...source.key, 'providers'],
		queryFn: () => source.api.providers()
	}));
	const rows = $derived((listQ.data?.list ?? []).filter((p) => p.kind === kind));

	let open = $state(false);
	let editing = $state<Provider | null>(null);

	function edit(p: Provider) {
		editing = p;
		open = true;
	}

	function uses(p: Provider): string {
		const names: Record<string, string> = {
			payment: mi.kinds,
			shipping: mi.groups,
			storage: { images: m.storage.images, backups: m.storage.backups }
		}[kind];
		return p.used_for.map((g) => (g === 'hosted' ? mi.hosted(p.name) : names[g])).join(', ');
	}
</script>

<SettingsCard id="sec-providers" icon={PlugIcon} {title} {help}>
	{#if listQ.isError}
		<p class="text-sm text-destructive">{errorMessage(listQ.error)}</p>
		<Button variant="outline" size="sm" class="mt-3" onclick={() => listQ.refetch()}>
			{m.common.retry}
		</Button>
	{:else if !listQ.data}
		<Skeleton class="h-32 w-full" />
	{:else}
		{#if !listQ.data.can_store_keys}
			<p
				class="mb-4 flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2 text-sm text-warning-text"
			>
				<TriangleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				{mi.secretMissing}
			</p>
		{/if}
		<!-- Five are three over two, without a gap at the end. -->
		<ul
			class="grid grid-cols-1 gap-3 sm:grid-cols-2 {rows.length === 5
				? 'xl:grid-cols-6'
				: rows.length > 2
					? 'xl:grid-cols-3'
					: ''}"
		>
			{#each rows as p, i (p.id)}
				<li
					class="flex flex-col gap-3 rounded-lg border p-4 {rows.length === 5
						? `sm:last:col-span-2 ${i < 3 ? 'xl:col-span-2' : 'xl:col-span-3 xl:last:col-span-3'}`
						: ''}"
				>
					<div class="flex items-center gap-3">
						<span
							class="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold"
							aria-hidden="true"
						>
							{#if p.sandbox}
								<FlaskConicalIcon class="size-5 text-muted-foreground" />
							{:else}
								{p.name.slice(0, 2).toUpperCase()}
							{/if}
						</span>
						<div class="min-w-0 flex-1">
							<h3 class="font-medium">{p.name}</h3>
							{#if p.values.mode && p.configured}
								<p class="text-xs text-muted-foreground">{mi.options[p.values.mode]}</p>
							{/if}
						</div>
						{#if p.sandbox}
							<Badge variant="muted">{mi.builtIn}</Badge>
						{:else if p.unreadable}
							<Badge variant="destructive">{mi.unreadable}</Badge>
						{:else if p.configured}
							<Badge variant="success">{mi.connected}</Badge>
						{:else}
							<Badge variant="muted">{mi.notConnected}</Badge>
						{/if}
					</div>
					<div class="flex-1 space-y-1 text-sm text-muted-foreground">
						{#if p.sandbox}
							<p>{kind === 'payment' ? mi.sandboxPayment : mi.sandboxShipping}</p>
						{/if}
						{#if p.used_for.length > 0}
							<p>{mi.usedFor}: <span class="text-foreground">{uses(p)}</span></p>
						{:else if p.configured}
							<p>{mi.unused}</p>
						{/if}
						{#if p.source === 'env' && p.configured}
							<p class="flex items-center gap-1.5 text-xs">
								<KeyRoundIcon class="size-3.5" aria-hidden="true" />{mi.fromEnv}
							</p>
						{:else if p.keys_updated_at}
							<p class="flex items-center gap-1.5 text-xs">
								<KeyRoundIcon class="size-3.5" aria-hidden="true" />
								{mi.keysUpdated(formatDateTime(p.keys_updated_at, locale.current))}
							</p>
						{/if}
					</div>
					{#if !p.sandbox}
						<Button variant="outline" size="sm" class="self-start" onclick={() => edit(p)}>
							{#if p.configured || p.unreadable}
								<Settings2Icon aria-hidden="true" />{mi.setUp}
							{:else}
								<PlugIcon aria-hidden="true" />{mi.connect}
							{/if}
							<span class="sr-only">{p.name}</span>
						</Button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</SettingsCard>

{#if editing}
	{#key editing}
		<ProviderDialog bind:open provider={editing} canStore={listQ.data?.can_store_keys ?? false} />
	{/key}
{/if}
