<script lang="ts">
	import { enhance } from '$app/forms';
	import Seo from '#lib/components/Seo.svelte';
	import LoyaltyCard from '#lib/components/account/LoyaltyCard.svelte';
	import FormAlert from '#lib/components/form/FormAlert.svelte';
	import FormField from '#lib/components/form/FormField.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { t } from '#lib/i18n/page.js';
	import { fieldText } from '#lib/forms.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const m = $derived(t().account);
	const e = $derived(t().auth.errors);
	const a = $derived(t().auth);
	const profileForm = $derived(form?.form === 'profile' ? form : null);
	const passwordForm = $derived(form?.form === 'password' ? form : null);
	const err = (f: typeof form, field: string) => {
		const reason = f && 'errors' in f ? f.errors?.[field] : undefined;
		return reason ? fieldText(field, reason, e) : undefined;
	};

	let busy = $state<'' | 'profile' | 'password'>('');
	function submitting(which: 'profile' | 'password') {
		return () => {
			busy = which;
			return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
				await update({ reset: which === 'password' });
				busy = '';
			};
		};
	}
</script>

<Seo title={m.title} noindex />

<div class="space-y-6">
	{#if data.loyalty?.enabled}<LoyaltyCard loyalty={data.loyalty} />{/if}

	<Card.Root>
		<Card.Header>
			<Card.Title><h1 class="text-xl font-semibold">{m.profileTitle}</h1></Card.Title>
		</Card.Header>
		<Card.Content>
			<form
				method="post"
				action="?/profile"
				class="space-y-4"
				{@attach enhance(submitting('profile'))}
			>
				<FormAlert
					code={profileForm && 'code' in profileForm ? profileForm.code : undefined}
					success={profileForm && 'saved' in profileForm ? m.profileSaved : undefined}
				/>
				<FormField
					id="account-email"
					name="email"
					label={a.email}
					value={data.account.email}
					disabled
				/>
				<FormField
					id="account-name"
					name="name"
					label={a.name}
					value={profileForm && 'values' in profileForm
						? profileForm.values?.name
						: data.account.name}
					autocomplete="name"
					maxlength={100}
					required
					error={err(profileForm, 'name')}
				/>
				<FormField
					id="account-phone"
					name="phone"
					type="tel"
					label={a.phone}
					value={profileForm && 'values' in profileForm
						? profileForm.values?.phone
						: (data.account.phone ?? '')}
					autocomplete="tel"
					inputmode="tel"
					maxlength={20}
					optional
					error={err(profileForm, 'phone')}
				/>
				<Button type="submit" class="h-11 md:h-10" disabled={busy === 'profile'}>
					{busy === 'profile' ? m.saving : m.saveProfile}
				</Button>
			</form>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>
				<h2 class="text-xl font-semibold">
					{data.account.has_password ? m.passwordTitle : m.setPasswordTitle}
				</h2>
			</Card.Title>
			{#if !data.account.has_password}
				<Card.Description>{m.setPasswordHelp}</Card.Description>
			{/if}
		</Card.Header>
		<Card.Content>
			<form
				method="post"
				action="?/password"
				class="space-y-4"
				{@attach enhance(submitting('password'))}
			>
				<FormAlert
					code={passwordForm && 'code' in passwordForm ? passwordForm.code : undefined}
					success={passwordForm && 'saved' in passwordForm ? m.passwordChanged : undefined}
				/>
				<!-- Lets password managers pair the new password with the account. -->
				<input type="hidden" name="username" autocomplete="username" value={data.account.email} />
				{#if data.account.has_password}
					<FormField
						id="account-current-password"
						name="current_password"
						type="password"
						label={m.currentPassword}
						autocomplete="current-password"
						required
						error={err(passwordForm, 'current_password')}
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
					error={err(passwordForm, 'new_password')}
				/>
				<Button type="submit" class="h-11 md:h-10" disabled={busy === 'password'}>
					{busy === 'password' ? m.saving : m.changePassword}
				</Button>
			</form>
		</Card.Content>
	</Card.Root>
</div>
