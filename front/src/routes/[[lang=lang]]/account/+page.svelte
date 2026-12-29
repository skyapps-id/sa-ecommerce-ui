<script lang="ts">
	import { enhance } from '$app/forms';
	import Seo from '#lib/components/Seo.svelte';
	import ProfileCard from '#lib/components/account/ProfileCard.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().account);
	const a = $derived(t().auth);
	const values = $derived(form && 'values' in form ? form.values : undefined);
	const err = (field: string) => {
		const reason = form && 'errors' in form ? form.errors?.[field] : undefined;
		return reason ? fieldText(field, reason, a.errors) : undefined;
	};

	let busy = $state(false);
</script>

<Seo title={m.title} noindex />

<div class="space-y-4 md:space-y-6">
	<ProfileCard account={data.account} loyalty={data.loyalty?.enabled ? data.loyalty : null} />

	<section class="rounded-xl border bg-card shadow-xs" aria-labelledby="profile-title">
		<header class="border-b px-5 py-4 sm:px-6">
			<h2 id="profile-title" class="text-lg font-semibold">{m.profileTitle}</h2>
			<p class="mt-0.5 text-sm text-muted-foreground">{m.profileHelp}</p>
		</header>
		<form
			method="post"
			action="?/profile"
			{@attach enhance(() => {
				busy = true;
				return async ({ update }) => {
					await update({ reset: false });
					busy = false;
				};
			})}
		>
			<div class="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
				<div class="empty:hidden sm:col-span-2">
					<FormAlert
						code={form && 'code' in form ? form.code : undefined}
						success={form && 'saved' in form ? m.profileSaved : undefined}
					/>
				</div>
				<div class="sm:col-span-2">
					<FormField
						id="account-name"
						name="name"
						label={a.name}
						value={values?.name ?? data.account.name}
						autocomplete="name"
						maxlength={100}
						required
						error={err('name')}
					/>
				</div>
				<FormField
					id="account-phone"
					name="phone"
					type="tel"
					label={a.phone}
					value={values?.phone ?? data.account.phone ?? ''}
					autocomplete="tel"
					inputmode="tel"
					maxlength={20}
					optional
					error={err('phone')}
				/>
				<FormField
					id="account-email"
					name="email"
					label={a.email}
					value={data.account.email}
					hint={m.emailFixed}
					readonly
				/>
			</div>
			<div class="flex justify-end border-t px-5 py-4 sm:px-6">
				<Button type="submit" class="h-11 max-sm:w-full md:h-10" disabled={busy}>
					{busy ? m.saving : m.saveProfile}
				</Button>
			</div>
		</form>
	</section>
</div>
