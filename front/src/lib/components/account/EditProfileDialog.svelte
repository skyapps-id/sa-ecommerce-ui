<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Customer } from '@sa-ecommerce/api';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { fieldText, type FormFailure } from '#lib/forms.js';
	import { t } from '#lib/i18n/page.js';

	interface Props {
		open: boolean;
		account: Customer;
		onsaved: () => void;
	}
	let { open = $bindable(), account, onsaved }: Props = $props();

	const m = $derived(t().account);
	const a = $derived(t().auth);
	/** The last refusal; forgotten when the dialog opens again. */
	let failure = $state<FormFailure>({});
	let busy = $state(false);
	$effect(() => {
		if (open) failure = {};
	});
	const err = (field: string) => {
		const reason = failure.errors?.[field];
		return reason ? fieldText(field, reason, a.errors) : undefined;
	};
</script>

<Dialog.Root bind:open>
	<Dialog.Content closeLabel={t().addresses.close}>
		<Dialog.Header>
			<Dialog.Title class="text-lg font-semibold">{m.editTitle}</Dialog.Title>
			<Dialog.Description>{m.profileHelp}</Dialog.Description>
		</Dialog.Header>
		<form
			method="post"
			action="?/profile"
			class="space-y-4"
			{@attach enhance(() => {
				busy = true;
				return async ({ result, update }) => {
					await update({ reset: false });
					busy = false;
					if (result.type === 'failure') failure = result.data ?? {};
					if (result.type === 'success') {
						open = false;
						onsaved();
					}
				};
			})}
		>
			<FormAlert code={failure.code} />
			<FormField
				id="account-name"
				name="name"
				label={a.name}
				value={account.name}
				autocomplete="name"
				maxlength={100}
				required
				error={err('name')}
			/>
			<FormField
				id="account-phone"
				name="phone"
				type="tel"
				label={a.phone}
				value={account.phone ?? ''}
				autocomplete="tel"
				inputmode="tel"
				maxlength={20}
				optional
				error={err('phone')}
			/>
			<Button type="submit" class="h-11 w-full md:h-10" disabled={busy}>
				{busy ? m.saving : m.saveProfile}
			</Button>
		</form>
	</Dialog.Content>
</Dialog.Root>
