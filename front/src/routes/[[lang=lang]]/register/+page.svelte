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
	const loginHref = $derived(
		href('/login') + (redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : '')
	);
	const err = (field: string) =>
		form?.errors?.[field] ? fieldText(field, form.errors[field], m.errors) : undefined;
	let submitting = $state(false);
</script>

<Seo title={m.registerTitle} noindex />

<div class="mx-auto max-w-md px-4 py-10 sm:px-6">
	<h1 class="text-2xl font-bold">{m.registerHeading}</h1>
	<p class="mt-2 text-muted-foreground">{m.registerIntro}</p>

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
			id="register-name"
			name="name"
			label={m.name}
			value={form?.values?.name}
			autocomplete="name"
			maxlength={100}
			required
			error={err('name')}
		/>
		<FormField
			id="register-email"
			name="email"
			type="email"
			label={m.email}
			value={form?.values?.email}
			autocomplete="email"
			maxlength={254}
			required
			error={err('email')}
		/>
		<FormField
			id="register-phone"
			name="phone"
			type="tel"
			label={m.phone}
			value={form?.values?.phone}
			autocomplete="tel"
			inputmode="tel"
			maxlength={20}
			optional
			error={err('phone')}
		/>
		<FormField
			id="register-password"
			name="password"
			type="password"
			label={m.password}
			hint={m.passwordHint}
			autocomplete="new-password"
			minlength={8}
			maxlength={72}
			required
			error={err('password')}
		/>
		<Button type="submit" class="h-11 w-full md:h-10" disabled={submitting}>
			{submitting ? m.submitting : m.registerSubmit}
		</Button>
	</form>

	<p class="mt-6 text-sm text-muted-foreground">
		{m.haveAccount}
		<a href={loginHref} class="font-medium text-primary underline-offset-4 hover:underline">
			{m.loginLink}
		</a>
	</p>
</div>
