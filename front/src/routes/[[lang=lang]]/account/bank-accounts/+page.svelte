<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import type { BankAccount } from '@sa-ecommerce/api';
	import Landmark from '@lucide/svelte/icons/landmark';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import Star from '@lucide/svelte/icons/star';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Seo from '#lib/components/Seo.svelte';
	import BankFields from '#lib/components/bank/BankFields.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { MAX_BANK_ACCOUNTS } from '#lib/bank.js';
	import type { FormFailure } from '#lib/forms.js';
	import { t } from '#lib/i18n/page.js';
	import { cn } from '#lib/utils.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().banks);
	const done = $derived(page.url.searchParams.get('done'));
	const full = $derived(data.accounts.length >= MAX_BANK_ACCOUNTS);
	const listCode = $derived(form && form.action !== 'save' ? form.code : undefined);

	let open = $state(false);
	/** The account being changed; null adds one. */
	let editing = $state<BankAccount | null>(null);
	let saving = $state(false);
	let failure = $state<FormFailure>({});
	function edit(a: BankAccount | null) {
		editing = a;
		failure = {};
		open = true;
	}

	let toDelete = $state<BankAccount | null>(null);
	let deleting = $state(false);
</script>

<Seo title={m.title} noindex />

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-xl font-semibold">{m.title}</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.intro}
				{#if data.accounts.length > 0}
					<span aria-hidden="true">·</span>
					<span class="tabular-nums">{m.count(data.accounts.length, MAX_BANK_ACCOUNTS)}</span>
				{/if}
			</p>
		</div>
		{#if data.accounts.length > 0}
			<Button disabled={full} class="max-sm:w-full" onclick={() => edit(null)}>
				<Plus aria-hidden="true" />{m.add}
			</Button>
		{/if}
	</div>

	<FormAlert
		code={listCode ?? (full ? 'BANK_ACCOUNT_LIMIT_REACHED' : undefined)}
		success={done === 'saved' ? m.saved : done === 'deleted' ? m.deleted : undefined}
	/>

	{#if data.accounts.length === 0}
		<div
			class="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-14 text-center"
		>
			<span class="grid size-16 place-items-center rounded-full bg-secondary text-primary">
				<Landmark class="size-8" aria-hidden="true" />
			</span>
			<p class="mt-1 font-heading text-lg font-medium">{m.empty}</p>
			<p class="max-w-xs text-sm text-muted-foreground">{m.emptyHelp}</p>
			<Button class="mt-2" onclick={() => edit(null)}><Plus aria-hidden="true" />{m.add}</Button>
		</div>
	{:else}
		<ul class="space-y-3">
			{#each data.accounts as a (a.id)}
				<li
					class={cn(
						'flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border bg-card p-4 sm:p-5',
						a.is_default && 'border-primary/50 bg-secondary/40'
					)}
				>
					<span
						class={cn(
							'grid size-11 shrink-0 place-items-center rounded-xl',
							a.is_default ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
						)}
						aria-hidden="true"
					>
						<Landmark class="size-5" />
					</span>
					<div class="min-w-0 flex-1 basis-32 text-sm">
						<h2 class="flex flex-wrap items-center gap-2 font-heading text-base font-semibold">
							{a.bank_name}
							{#if a.is_default}<Badge>{m.main}</Badge>{/if}
						</h2>
						<p class="font-medium tabular-nums">{a.account_number}</p>
						<p class="wrap-break-word text-muted-foreground">{a.account_holder}</p>
					</div>
					<div
						class={cn(
							'flex items-center gap-1',
							!a.is_default && 'max-sm:w-full max-sm:border-t max-sm:pt-3'
						)}
					>
						{#if !a.is_default}
							<form method="post" action="?/makeDefault" {@attach enhance()}>
								<input type="hidden" name="id" value={a.id} />
								<Button type="submit" variant="ghost">
									<Star aria-hidden="true" />{m.makeMain}
									<span class="sr-only">{a.bank_name} {a.account_number}</span>
								</Button>
							</form>
						{/if}
						<Button
							variant="ghost"
							size="icon"
							class="ml-auto"
							aria-label="{m.edit} {a.bank_name} {a.account_number}"
							onclick={() => edit(a)}
						>
							<Pencil aria-hidden="true" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							class="text-destructive hover:bg-destructive/10 hover:text-destructive"
							aria-label="{m.delete} {a.bank_name} {a.account_number}"
							onclick={() => (toDelete = a)}
						>
							<Trash2 aria-hidden="true" />
						</Button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<Dialog.Root
	bind:open={
		() => open,
		(v) => {
			if (!saving) open = v;
		}
	}
>
	<Dialog.Content closeLabel={t().addresses.close} class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title class="text-lg font-semibold">
				{editing ? m.editTitle : m.addTitle}
			</Dialog.Title>
		</Dialog.Header>
		<form
			method="post"
			action="?/save"
			class="space-y-4"
			{@attach enhance(() => {
				saving = true;
				failure = {};
				return async ({ result, update }) => {
					await update({ reset: false });
					saving = false;
					if (result.type === 'failure') failure = result.data ?? {};
					else open = false;
				};
			})}
		>
			<input type="hidden" name="id" value={editing?.id ?? ''} />
			<FormAlert code={failure.code} />
			<BankFields banks={data.banks} account={editing} errors={failure.errors} />
			{#if data.accounts.length > 0 && !editing?.is_default}
				<label class="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:min-h-9">
					<input type="checkbox" name="is_default" class="size-4 shrink-0 accent-primary" />
					{m.useMain}
				</label>
			{/if}
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={saving} onclick={() => (open = false)}>
					{m.keep}
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}<LoaderCircle class="animate-spin" aria-hidden="true" />{m.saving}
					{:else}{m.save}{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root
	bind:open={
		() => !!toDelete,
		(v) => {
			if (!v && !deleting) toDelete = null;
		}
	}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.deleteTitle}</AlertDialog.Title>
			<AlertDialog.Description>
				{toDelete?.bank_name}
				{toDelete?.account_number}. {m.deleteText}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<form
			method="post"
			action="?/delete"
			{@attach enhance(() => {
				deleting = true;
				return async ({ update }) => {
					await update();
					deleting = false;
					toDelete = null;
				};
			})}
		>
			<input type="hidden" name="id" value={toDelete?.id ?? ''} />
			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={deleting}>{m.keep}</AlertDialog.Cancel>
				<Button
					type="submit"
					class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
					disabled={deleting}
				>
					{#if deleting}<LoaderCircle class="animate-spin" aria-hidden="true" />{m.deleting}
					{:else}{m.delete}{/if}
				</Button>
			</AlertDialog.Footer>
		</form>
	</AlertDialog.Content>
</AlertDialog.Root>
