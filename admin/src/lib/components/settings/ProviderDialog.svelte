<script lang="ts">
	import { untrack } from 'svelte';
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import DicesIcon from '@lucide/svelte/icons/dices';
	import PlugZapIcon from '@lucide/svelte/icons/plug-zap';
	import type { Provider, ProviderField, ProviderTest } from '@sa-ecommerce/api';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import {
		fieldText,
		providerInput,
		providerSource,
		rebound,
		storageRefusal
	} from '#lib/integrations.js';
	import { nativeSelect } from '#lib/stock.js';

	interface Props {
		open: boolean;
		provider: Provider;
		canStore: boolean;
	}
	let { open = $bindable(), provider, canStore }: Props = $props();

	const m = $derived(t());
	const mi = $derived(m.integrations);
	const queryClient = useQueryClient();
	const storage = $derived(provider.kind === 'storage');
	const source = $derived(providerSource(provider.kind));

	// The dialog is made anew for each provider it opens on.
	let values = $state<Record<string, string>>(untrack(() => ({ ...provider.values })));
	let secrets = $state<Record<string, string>>({});
	let generated = $state<string | null>(null);
	let errors = $state<Record<string, string>>({});
	let result = $state<ProviderTest | null>(null);
	let busy = $state<'save' | 'test' | 'disconnect' | null>(null);
	let disconnecting = $state(false);

	// Keeps the two halves of a key, and a bucket and its address, side by side.
	const wide = (i: number) =>
		storage && provider.fields.length % 2 === 0 && (i === 0 || i === provider.fields.length - 1);

	const another = $derived(rebound(provider, values));
	const local = $derived(/^https?:\/\/(localhost|127\.|\[::1\])/.test(provider.webhook_url));

	const err = (f: ProviderField) =>
		fieldText(errors[`${f.secret ? 'secrets' : 'values'}.${f.key}`], mi.errors);

	function hintOf(f: ProviderField): string | undefined {
		if (f.secret && provider.secrets[f.key]) return another ? mi.refill : mi.keep;
		return mi.hints[f.key];
	}

	function generate(key: string) {
		const bytes = crypto.getRandomValues(new Uint8Array(24));
		secrets[key] = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
		generated = key;
	}

	async function copy(text: string) {
		await navigator.clipboard.writeText(text);
		toast.success(mi.copied);
	}

	async function run(what: 'save' | 'test' | 'disconnect', action: () => Promise<void>) {
		busy = what;
		errors = {};
		result = null;
		try {
			await action();
		} catch (e) {
			if (e instanceof ApiError && e.code === 'STORAGE_REFUSED') {
				result = { ok: false, reason: fieldErrors(e).connection ?? '' };
				return;
			}
			errors = fieldErrors(e);
			if (Object.keys(errors).length === 0) toast.error(errorMessage(e));
		} finally {
			busy = null;
		}
	}

	const refresh = () => queryClient.invalidateQueries({ queryKey: source.key });

	const save = () =>
		run('save', async () => {
			await source.api.save(provider.id, providerInput(values, secrets));
			toast.success((storage ? m.storage : mi).savedToast(provider.name));
			open = false;
			void refresh();
		});

	const test = () =>
		run('test', async () => {
			result = await source.api.test(provider.id, providerInput(values, secrets));
		});

	const disconnect = () =>
		run('disconnect', async () => {
			await source.api.disconnect(provider.id);
			toast.success(mi.disconnected(provider.name));
			open = false;
			void refresh();
		}).finally(() => (disconnecting = false));
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>{mi.dialogTitle(provider.name)}</Dialog.Title>
			<Dialog.Description>{mi.dialogHelp}</Dialog.Description>
		</Dialog.Header>
		<form
			class="space-y-5"
			autocomplete="off"
			novalidate
			onsubmit={(e) => {
				e.preventDefault();
				void save();
			}}
		>
			{#if !canStore || provider.unreadable}
				<p class="rounded-md bg-warning/10 px-3 py-2 text-sm text-warning-text">
					{canStore ? mi.unreadableHelp : mi.secretMissing}
				</p>
			{/if}
			<div class="grid items-start gap-x-4 gap-y-4 sm:grid-cols-2">
				{#each provider.fields as f, i (f.key)}
					<div class="space-y-1.5 sm:last:odd:col-span-2 {wide(i) ? 'sm:col-span-2' : ''}">
						<div class="flex h-5 items-center justify-between gap-2">
							<Label for="pf-{f.key}">
								{mi.fields[f.key] ?? f.key}
								{#if !f.required}
									<span class="font-normal text-muted-foreground">({mi.optional})</span>
								{/if}
							</Label>
							{#if f.key === 'webhook_secret'}
								<span class="flex items-center gap-1">
									<Button variant="ghost" size="xs" onclick={() => generate(f.key)}>
										<DicesIcon aria-hidden="true" />{mi.generate}
									</Button>
									{#if generated === f.key && secrets[f.key]}
										<Button variant="ghost" size="xs" onclick={() => copy(secrets[f.key])}>
											<CopyIcon aria-hidden="true" />{mi.copy}
										</Button>
									{/if}
								</span>
							{/if}
						</div>
						{#if f.options.length > 0}
							<select
								id="pf-{f.key}"
								bind:value={values[f.key]}
								class="{nativeSelect} w-full"
								aria-invalid={!!err(f)}
								aria-describedby="pf-{f.key}-note"
							>
								{#each f.options as o (o)}
									<option value={o}>{mi.options[o] ?? o}</option>
								{/each}
							</select>
						{:else if f.secret}
							<Input
								id="pf-{f.key}"
								type={generated === f.key ? 'text' : 'password'}
								bind:value={secrets[f.key]}
								placeholder={provider.secrets[f.key] && !another
									? mi.saved(provider.secrets[f.key])
									: ''}
								maxlength={300}
								autocomplete="new-password"
								spellcheck={false}
								class="font-mono placeholder:font-sans"
								aria-invalid={!!err(f)}
								aria-describedby="pf-{f.key}-note"
							/>
						{:else}
							<Input
								id="pf-{f.key}"
								bind:value={values[f.key]}
								maxlength={300}
								autocomplete="off"
								spellcheck={false}
								class="font-mono"
								aria-invalid={!!err(f)}
								aria-describedby="pf-{f.key}-note"
							/>
						{/if}
						<p
							id="pf-{f.key}-note"
							class="text-xs {err(f) ? 'text-destructive' : 'text-muted-foreground'}"
						>
							{err(f) ?? hintOf(f) ?? ''}
						</p>
					</div>
				{/each}
			</div>

			{#if storage}
				<div class="space-y-1.5 rounded-lg bg-muted/50 p-3 text-sm">
					<p class="font-medium">{m.storage.guideTitle}</p>
					<ul class="list-disc space-y-1 pl-5 text-muted-foreground">
						{#each m.storage.guides[provider.id] ?? [] as line (line)}<li>{line}</li>{/each}
					</ul>
				</div>
			{:else}
				<div class="space-y-1.5 rounded-lg bg-muted/50 p-3">
					<p class="text-sm font-medium">{mi.webhookUrl}</p>
					<div class="flex items-center gap-2">
						<code class="min-w-0 flex-1 text-xs break-all">{provider.webhook_url}</code>
						<Button variant="outline" size="sm" onclick={() => copy(provider.webhook_url)}>
							<CopyIcon aria-hidden="true" />{mi.copy}
						</Button>
					</div>
					<p class="text-xs {local ? 'text-warning-text' : 'text-muted-foreground'}">
						{local ? mi.webhookLocal : mi.webhookHelp(provider.name)}
					</p>
				</div>
			{/if}

			<div aria-live="polite">
				{#if result}
					<p
						class="flex items-start gap-2 text-sm {result.ok
							? 'text-success-text'
							: 'text-destructive'}"
					>
						{#if result.ok}
							<CircleCheckIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{storage
								? m.storage.testOk
								: mi.testOk}
						{:else}
							<CircleXIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{!result.reason
								? mi.testNoAnswer
								: storage
									? storageRefusal(result.reason, m.storage)
									: mi.testRefused(result.reason)}
						{/if}
					</p>
				{/if}
			</div>

			<Dialog.Footer>
				{#if provider.configured || provider.unreadable}
					<Button
						variant="ghost"
						class="text-destructive hover:text-destructive sm:mr-auto"
						disabled={!!busy}
						onclick={() => (disconnecting = true)}
					>
						{mi.disconnect}
					</Button>
				{/if}
				<Button variant="outline" disabled={!!busy} onclick={test}>
					<PlugZapIcon aria-hidden="true" />{busy === 'test' ? mi.testing : mi.test}
				</Button>
				<Button type="submit" disabled={!!busy || !canStore}>
					{busy === 'save' ? m.common.saving : m.common.save}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root bind:open={disconnecting}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{mi.disconnectTitle(provider.name)}</AlertDialog.Title>
			<AlertDialog.Description>
				{storage ? m.storage.disconnectBody : mi.disconnectBody}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common.cancel}</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" disabled={!!busy} onclick={disconnect}>
				{mi.disconnect}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
