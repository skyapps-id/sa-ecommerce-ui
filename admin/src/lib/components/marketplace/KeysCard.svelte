<script lang="ts">
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate } from '$app/navigation';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import KeyIcon from '@lucide/svelte/icons/key-round';
	import type { MarketplaceApp, MarketplaceMode } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import RoutesFooter from '#lib/components/settings/RoutesFooter.svelte';
	import SettingsCard from '#lib/components/settings/SettingsCard.svelte';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { changesApp, isLocal } from '#lib/marketplace.js';
	import { t } from '#lib/i18n/locale.svelte.js';

	interface Props {
		app: MarketplaceApp;
		/** Some shop is connected now. */
		connected: boolean;
	}
	let { app, connected }: Props = $props();

	const m = $derived(t());
	const mi = $derived(m.integrations);
	const ms = $derived(m.marketplace.settings);
	const queryClient = useQueryClient();

	let mode = $state<MarketplaceMode>('production');
	let partnerId = $state('');
	let partnerKey = $state('');
	let pushKey = $state('');
	let errors = $state<Record<string, string>>({});
	let busy = $state(false);
	let asking = $state(false);

	function load() {
		mode = app.mode;
		partnerId = app.partner_id;
		partnerKey = '';
		pushKey = '';
		errors = {};
	}
	let loadedFrom: MarketplaceApp | undefined;
	$effect(() => {
		if (app !== loadedFrom) {
			loadedFrom = app;
			load();
		}
	});

	const modes = $derived<MarketplaceMode[]>(
		app.simulator ? ['simulator', 'sandbox', 'production'] : ['sandbox', 'production']
	);
	const real = $derived(mode !== 'simulator');
	const another = $derived(changesApp(app, { mode, partner_id: partnerId.trim() }));
	const dirty = $derived(
		mode !== app.mode ||
			(real && (partnerId.trim() !== app.partner_id || !!partnerKey || !!pushKey))
	);

	beforeNavigate(({ cancel, type }) => {
		if (dirty && !busy && (type === 'leave' || !confirm(m.settings.leave))) cancel();
	});

	async function copy(text: string) {
		await navigator.clipboard.writeText(text);
		toast.success(mi.copied);
	}

	async function save() {
		busy = true;
		errors = {};
		try {
			const next = await api.admin.marketplace.saveApp({
				mode,
				// The simulator hides these fields: what is typed there does not count.
				partner_id: real ? partnerId.trim() : app.partner_id,
				partner_key: real && partnerKey ? partnerKey : undefined,
				push_key: real && pushKey ? pushKey : undefined
			});
			queryClient.setQueryData(['marketplace', 'app'], next);
			void queryClient.invalidateQueries({ queryKey: ['marketplace', 'shops'] });
			toast.success(ms.keysSaved);
		} catch (e) {
			const found = fieldErrors(e);
			errors = {
				...(found.partner_id && { partner_id: ms.digits }),
				...(found.partner_key && { partner_key: app.can_store ? ms.keyWrong : mi.secretMissing }),
				...(found.push_key && { push_key: ms.keyWrong })
			};
			if (!Object.keys(errors).length) toast.error(errorMessage(e));
		} finally {
			busy = false;
			asking = false;
		}
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (another && connected) asking = true;
		else void save();
	}
</script>

<SettingsCard id="sec-keys" icon={KeyIcon} title={ms.keys} help={ms.keysHelp}>
	<form onsubmit={submit} autocomplete="off" novalidate>
		{#if !app.can_store || app.unreadable}
			<p class="mb-5 rounded-md bg-warning/10 px-3 py-2 text-sm text-warning-text">
				{app.can_store ? mi.unreadableHelp : mi.secretMissing}
			</p>
		{/if}

		<fieldset>
			<legend class="mb-2 text-sm font-medium">{ms.mode}</legend>
			<div class="grid gap-2 {modes.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}">
				{#each modes as value (value)}
					<label
						class="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/5"
					>
						<input
							type="radio"
							name="shopee-mode"
							{value}
							bind:group={mode}
							class="mt-0.5 size-4 shrink-0 accent-primary"
						/>
						<span>
							<span class="block font-medium">{ms.modes[value]}</span>
							<span class="text-xs text-muted-foreground">{ms.modeHelp[value]}</span>
						</span>
					</label>
				{/each}
			</div>
		</fieldset>

		{#if real}
			<div class="mt-5 grid items-start gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="partner-id">{ms.partnerId}</Label>
					<Input
						id="partner-id"
						bind:value={partnerId}
						inputmode="numeric"
						maxlength={20}
						spellcheck={false}
						class="font-mono"
						aria-invalid={!!errors.partner_id}
						aria-describedby="partner-id-note"
					/>
					<p id="partner-id-note" class="text-xs text-destructive">{errors.partner_id ?? ''}</p>
				</div>
				{@render secret('partner_key', ms.partnerKey, app.key_hint, '')}
				{@render secret('push_key', ms.pushKey, app.push_key_hint, ms.pushKeyHelp)}
			</div>

			<div class="mt-5 space-y-3 rounded-lg bg-muted/50 p-3">
				<p class="text-sm font-medium">{ms.register}</p>
				{@render address(ms.redirectUrl, app.redirect_url)}
				{@render address(ms.pushUrl, app.push_url)}
				{#if isLocal(app.redirect_url)}
					<p class="text-xs text-warning-text">{ms.local}</p>
				{/if}
			</div>
		{/if}

		<RoutesFooter {dirty} saving={busy} blocked={!app.can_store} ondiscard={load} />
	</form>
</SettingsCard>

{#snippet secret(key: 'partner_key' | 'push_key', label: string, hint: string, help: string)}
	<div class="space-y-1.5">
		<Label for={key}>{label}</Label>
		<Input
			id={key}
			type="password"
			bind:value={
				() => (key === 'push_key' ? pushKey : partnerKey),
				(v) => {
					if (key === 'push_key') pushKey = v;
					else partnerKey = v;
				}
			}
			placeholder={hint && !another ? mi.saved(hint) : ''}
			maxlength={300}
			autocomplete="new-password"
			spellcheck={false}
			class="font-mono placeholder:font-sans"
			aria-invalid={!!errors[key]}
			aria-describedby="{key}-note"
		/>
		<p id="{key}-note" class="text-xs {errors[key] ? 'text-destructive' : 'text-muted-foreground'}">
			{errors[key] ?? [help, hint && !another ? ms.keep : ''].filter(Boolean).join(' ')}
		</p>
	</div>
{/snippet}

{#snippet address(label: string, url: string)}
	<div class="flex items-center gap-2">
		<div class="min-w-0 flex-1">
			<p class="text-xs text-muted-foreground">{label}</p>
			<code class="text-xs break-all">{url}</code>
		</div>
		<Button variant="outline" size="sm" aria-label="{mi.copy} {label}" onclick={() => copy(url)}>
			<CopyIcon aria-hidden="true" />{mi.copy}
		</Button>
	</div>
{/snippet}

<AlertDialog.Root bind:open={asking}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{ms.changeTitle}</AlertDialog.Title>
			<AlertDialog.Description>{ms.changeBody}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" disabled={busy} onclick={save}>
				{ms.change}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
