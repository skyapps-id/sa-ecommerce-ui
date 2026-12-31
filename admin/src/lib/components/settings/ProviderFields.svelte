<script lang="ts">
	import { toast } from 'svelte-sonner';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import DicesIcon from '@lucide/svelte/icons/dices';
	import type { Provider, ProviderField } from '@sa-ecommerce/api';
	import { Button } from '@sa-ecommerce/ui/components/ui/button/index.js';
	import { Input } from '@sa-ecommerce/ui/components/ui/input/index.js';
	import { Label } from '@sa-ecommerce/ui/components/ui/label/index.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { fieldText, rebound } from '#lib/integrations.js';
	import { nativeSelect } from '#lib/stock.js';

	interface Props {
		provider: Provider;
		values: Record<string, string>;
		/** Only what was typed. */
		secrets: Record<string, string>;
		/** As the server names them: "values.region". */
		errors: Record<string, string>;
	}
	let { provider, values = $bindable(), secrets = $bindable(), errors }: Props = $props();

	const mi = $derived(t().integrations);
	let generated = $state<string | null>(null);

	// Keeps the two halves of a key, and a bucket and its address, side by side.
	const wide = (i: number) =>
		provider.kind === 'storage' &&
		provider.fields.length % 2 === 0 &&
		(i === 0 || i === provider.fields.length - 1);

	const another = $derived(rebound(provider, values));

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
</script>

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
					placeholder={provider.secrets[f.key] && !another ? mi.saved(provider.secrets[f.key]) : ''}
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
