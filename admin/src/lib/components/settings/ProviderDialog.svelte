<script lang="ts">
	import { untrack } from 'svelte';
	import { useQueryClient } from '@tanstack/svelte-query';
	import { toast } from 'svelte-sonner';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import PlugZapIcon from '@lucide/svelte/icons/plug-zap';
	import type { Provider, ProviderTest } from '@sa-ecommerce/api';
	import ProviderFields from './ProviderFields.svelte';
	import * as AlertDialog from '@sa-ecommerce/ui/components/ui/alert-dialog/index.js';
	import * as Dialog from '@sa-ecommerce/ui/components/ui/dialog/index.js';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { api, errorMessage, fieldErrors } from '@sa-ecommerce/ui/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { providerInput } from '#lib/integrations.js';

	interface Props {
		open: boolean;
		provider: Provider;
		canStore: boolean;
	}
	let { open = $bindable(), provider, canStore }: Props = $props();

	const m = $derived(t());
	const mi = $derived(m.integrations);
	const queryClient = useQueryClient();

	// The dialog is made anew for each provider it opens on.
	let values = $state<Record<string, string>>(untrack(() => ({ ...provider.values })));
	let secrets = $state<Record<string, string>>({});
	let errors = $state<Record<string, string>>({});
	let result = $state<ProviderTest | null>(null);
	let busy = $state<'save' | 'test' | 'disconnect' | null>(null);
	let disconnecting = $state(false);

	const local = $derived(/^https?:\/\/(localhost|127\.|\[::1\])/.test(provider.webhook_url));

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
			errors = fieldErrors(e);
			if (Object.keys(errors).length === 0) toast.error(errorMessage(e));
		} finally {
			busy = null;
		}
	}

	const refresh = () => queryClient.invalidateQueries({ queryKey: ['settings'] });

	const save = () =>
		run('save', async () => {
			await api.admin.integrations.save(provider.id, providerInput(values, secrets));
			toast.success(mi.savedToast(provider.name));
			open = false;
			void refresh();
		});

	const test = () =>
		run('test', async () => {
			result = await api.admin.integrations.test(provider.id, providerInput(values, secrets));
		});

	const disconnect = () =>
		run('disconnect', async () => {
			await api.admin.integrations.disconnect(provider.id);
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
			<ProviderFields {provider} bind:values bind:secrets {errors} />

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

			<div aria-live="polite">
				{#if result}
					<p
						class="flex items-start gap-2 text-sm {result.ok
							? 'text-success-text'
							: 'text-destructive'}"
					>
						{#if result.ok}
							<CircleCheckIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />{mi.testOk}
						{:else}
							<CircleXIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{result.reason ? mi.testRefused(result.reason) : mi.testNoAnswer}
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
				{mi.disconnectBody}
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
