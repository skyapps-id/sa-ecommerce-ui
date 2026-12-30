<script lang="ts">
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import Link2OffIcon from '@lucide/svelte/icons/link-2-off';
	import { enhance } from '$app/forms';
	import Seo from '#lib/components/Seo.svelte';
	import AuthResult from '#lib/components/form/AuthResult.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().auth);
	const code = $derived(form && 'code' in form ? form.code : undefined);
	const error = $derived(
		form && 'errors' in form && form.errors?.password
			? fieldText('password', form.errors.password, m.errors)
			: undefined
	);
	let submitting = $state(false);
</script>

<Seo title={m.resetTitle} noindex />

<div class="mx-auto max-w-md px-4 py-10 sm:px-6">
	{#if form && 'done' in form}
		<AuthResult
			icon={CircleCheckIcon}
			title={m.resetDoneTitle}
			text={m.resetDone}
			action={{ label: m.loginSubmit, href: href('/login') }}
		/>
	{:else if !data.token || code === 'LINK_INVALID'}
		<AuthResult
			icon={Link2OffIcon}
			problem
			title={m.linkInvalidTitle}
			text={m.resetInvalid}
			action={{ label: m.askNewLink, href: href('/forgot-password') }}
		/>
	{:else}
		<h1 class="text-2xl font-bold">{m.resetTitle}</h1>
		<p class="mt-2 text-muted-foreground">{m.resetIntro}</p>
		<form
			method="post"
			class="mt-6 space-y-4"
			{@attach enhance(() => {
				submitting = true;
				return async ({ update }) => {
					await update({ reset: false });
					submitting = false;
				};
			})}
		>
			<input type="hidden" name="token" value={data.token} />
			<FormAlert {code} />
			<FormField
				id="reset-password"
				name="password"
				type="password"
				label={t().account.newPassword}
				hint={m.passwordHint}
				autocomplete="new-password"
				minlength={8}
				maxlength={72}
				required
				{error}
			/>
			<Button type="submit" class="h-11 w-full md:h-10" disabled={submitting}>
				{submitting ? m.submitting : m.resetSubmit}
			</Button>
		</form>
	{/if}
</div>
