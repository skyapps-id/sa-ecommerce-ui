<script lang="ts">
	import { enhance } from '$app/forms';
	import Seo from '#lib/components/Seo.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().account);
	const a = $derived(t().auth);
	/** Accounts made with Google have none yet. */
	const has = $derived(data.account.has_password);
	const title = $derived(has ? m.passwordTitle : m.setPasswordTitle);
	const err = (field: string) => {
		const reason = form && 'errors' in form ? form.errors?.[field] : undefined;
		return reason ? fieldText(field, reason, a.errors) : undefined;
	};

	let busy = $state(false);
</script>

<Seo {title} noindex />

<section class="rounded-xl border bg-card shadow-xs" aria-labelledby="password-title">
	<header class="border-b px-5 py-4 sm:px-6">
		<h1 id="password-title" class="text-xl font-semibold">{title}</h1>
		<p class="mt-0.5 text-sm text-muted-foreground">
			{has ? m.passwordHelp : m.setPasswordHelp}
		</p>
	</header>
	<form
		method="post"
		{@attach enhance(() => {
			busy = true;
			return async ({ update }) => {
				await update();
				busy = false;
			};
		})}
	>
		<!-- Lets password managers pair the new password with the account. -->
		<input type="hidden" name="username" autocomplete="username" value={data.account.email} />
		<div class="grid gap-4 p-5 sm:p-6 {has ? 'sm:grid-cols-2' : ''}">
			<div class="col-span-full empty:hidden">
				<FormAlert
					code={form && 'code' in form ? form.code : undefined}
					success={form && 'saved' in form ? m.passwordChanged : undefined}
				/>
			</div>
			{#if has}
				<FormField
					id="account-current-password"
					name="current_password"
					type="password"
					label={m.currentPassword}
					autocomplete="current-password"
					required
					error={err('current_password')}
				/>
			{/if}
			<FormField
				id="account-new-password"
				name="new_password"
				type="password"
				label={m.newPassword}
				hint={a.passwordHint}
				autocomplete="new-password"
				minlength={8}
				maxlength={72}
				required
				error={err('new_password')}
			/>
		</div>
		<div class="flex justify-end border-t px-5 py-4 sm:px-6">
			<Button type="submit" class="h-11 max-sm:w-full md:h-10" disabled={busy}>
				{busy ? m.saving : has ? m.changePassword : m.setPassword}
			</Button>
		</div>
	</form>
</section>
