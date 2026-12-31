<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { api, errorMessage } from '#lib/api.js';
	import { t } from '#lib/i18n/locale.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import PasswordInput from './PasswordInput.svelte';

	interface Props {
		title: string;
		subtitle: string;
		/** For thumbs: bigger fields, and no card around them. */
		large?: boolean;
	}
	let { title, subtitle, large = false }: Props = $props();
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
			// SessionGate sees the session and moves on to the redirect target.
			session.admin = await api.admin.auth.login({ email, password });
		} catch (e) {
			error = errorMessage(e);
			password = '';
		} finally {
			submitting = false;
		}
	}
</script>

{#snippet fields()}
	<form class="space-y-4" onsubmit={submit}>
		<div class="space-y-1.5">
			<Label for="login-email">{m.auth.email}</Label>
			<Input
				id="login-email"
				type="email"
				autocomplete="username"
				required
				bind:value={email}
				class={large ? 'h-12 text-base' : ''}
				aria-invalid={error ? true : undefined}
				aria-describedby={error ? 'login-error' : undefined}
			/>
		</div>
		<PasswordInput
			id="login-password"
			label={m.auth.password}
			autocomplete="current-password"
			required
			bind:value={password}
			inputClass={large ? 'h-12 text-base' : undefined}
		/>
		{#if error}
			<p id="login-error" role="alert" class="text-sm text-destructive">{error}</p>
		{/if}
		<Button
			type="submit"
			class={large ? 'mt-2 h-12 w-full text-base' : 'w-full'}
			disabled={submitting}
		>
			{submitting ? m.auth.submitting : m.auth.submit}
		</Button>
	</form>
{/snippet}

{#if large}
	<div class="w-full max-w-sm">
		<h1 class="text-title font-bold tracking-tight">{title}</h1>
		<p class="mt-1 mb-6 text-base text-muted-foreground">{subtitle}</p>
		{@render fields()}
	</div>
{:else}
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<Card.Title><h1 class="text-xl font-semibold">{title}</h1></Card.Title>
			<Card.Description>{subtitle}</Card.Description>
		</Card.Header>
		<Card.Content>{@render fields()}</Card.Content>
	</Card.Root>
{/if}
