<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { adminName } from '#lib/brand.svelte.js';
	import { session } from '#lib/session.svelte.js';

	const m = $derived(t());

	let email = $state('');
	let password = $state('');
	let submitting = $state(false);
	let error = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		submitting = true;
		error = '';
		try {
			// The layout sees the session and moves on to the redirect target.
			session.admin = await api.admin.auth.login({ email, password });
		} catch (e) {
			error = errorMessage(e);
			password = '';
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>{m.auth.title} · {adminName()}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<Card.Root class="w-full max-w-sm">
	<Card.Header>
		<Card.Title><h1 class="text-xl font-semibold">{m.auth.title}</h1></Card.Title>
		<Card.Description>{m.auth.subtitle}</Card.Description>
	</Card.Header>
	<Card.Content>
		<form class="space-y-4" onsubmit={submit}>
			<div class="space-y-2">
				<Label for="login-email">{m.auth.email}</Label>
				<Input
					id="login-email"
					type="email"
					autocomplete="username"
					required
					bind:value={email}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? 'login-error' : undefined}
				/>
			</div>
			<div class="space-y-2">
				<Label for="login-password">{m.auth.password}</Label>
				<Input
					id="login-password"
					type="password"
					autocomplete="current-password"
					required
					bind:value={password}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? 'login-error' : undefined}
				/>
			</div>
			{#if error}
				<p id="login-error" role="alert" class="text-sm text-destructive">{error}</p>
			{/if}
			<Button type="submit" class="w-full" disabled={submitting}>
				{submitting ? m.auth.submitting : m.auth.submit}
			</Button>
		</form>
	</Card.Content>
</Card.Root>
