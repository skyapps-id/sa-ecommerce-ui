<script lang="ts">
	import MailCheckIcon from '@lucide/svelte/icons/mail-check';
	import { enhance } from '$app/forms';
	import Seo from '#lib/components/Seo.svelte';
	import AuthResult from '#lib/components/form/AuthResult.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const m = $derived(t().auth);
	const error = $derived(
		form && 'errors' in form && form.errors?.email
			? fieldText('email', form.errors.email, m.errors)
			: undefined
	);
	let submitting = $state(false);
</script>

<Seo title={m.forgotTitle} noindex />

<div class="mx-auto max-w-md px-4 py-10 sm:px-6">
	{#if form && 'sent' in form}
		<AuthResult
			icon={MailCheckIcon}
			title={m.forgotSentTitle}
			text={m.forgotSent(form.email)}
			action={{ label: m.backToLogin, href: href('/login') }}
		>
			<p class="mt-3 text-sm text-muted-foreground">
				{m.forgotSpam}
				<a
					href={href('/forgot-password')}
					class="font-medium text-primary underline-offset-4 hover:underline"
				>
					{m.forgotAgain}
				</a>
			</p>
		</AuthResult>
	{:else}
		<h1 class="text-2xl font-bold">{m.forgotTitle}</h1>
		<p class="mt-2 text-muted-foreground">{m.forgotIntro}</p>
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
			<FormAlert code={form && 'code' in form ? form.code : undefined} />
			<FormField
				id="forgot-email"
				name="email"
				type="email"
				label={m.email}
				value={form?.email}
				autocomplete="email"
				required
				{error}
			/>
			<Button type="submit" class="h-11 w-full md:h-10" disabled={submitting}>
				{submitting ? m.submitting : m.forgotSubmit}
			</Button>
		</form>
		<p class="mt-6 text-sm">
			<a href={href('/login')} class="font-medium text-primary underline-offset-4 hover:underline">
				{m.backToLogin}
			</a>
		</p>
	{/if}
</div>
