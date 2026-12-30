<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { href, t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const m = $derived(t().auth);
	const redirectParam = $derived(page.url.searchParams.get('redirect'));
	const registerHref = $derived(
		href('/register') + (redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : '')
	);
	const err = (field: string) =>
		form?.errors?.[field] ? fieldText(field, form.errors[field], m.errors) : undefined;
	let submitting = $state(false);
</script>

<Seo title={m.loginTitle} noindex />

<div class="mx-auto max-w-md px-4 py-10 sm:px-6">
	<h1 class="text-2xl font-bold">{m.loginHeading}</h1>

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
		<FormAlert code={form?.code} />
		<FormField
			id="login-email"
			name="email"
			type="email"
			label={m.email}
			value={form?.email}
			autocomplete="email"
			required
			error={err('email')}
		/>
		<FormField
			id="login-password"
			name="password"
			type="password"
			label={m.password}
			autocomplete="current-password"
			required
			error={err('password')}
		/>
		<p class="text-right text-sm">
			<a
				href={href('/forgot-password')}
				class="inline-flex min-h-6 items-center font-medium text-primary underline-offset-4 hover:underline"
			>
				{m.forgotLink}
			</a>
		</p>
		<Button type="submit" class="h-11 w-full md:h-10" disabled={submitting}>
			{submitting ? m.submitting : m.loginSubmit}
		</Button>
	</form>

	<p class="mt-6 text-sm text-muted-foreground">
		{m.noAccount}
		<a href={registerHref} class="font-medium text-primary underline-offset-4 hover:underline">
			{m.registerLink}
		</a>
	</p>
</div>
