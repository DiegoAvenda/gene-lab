<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { authClient } from '$lib/auth-client';
	import { progressStore } from '$lib/stores/progress.svelte';
	import { signUpInputSchema } from '$lib/shared/schemas/auth';
	import AuthShell from '$lib/components/auth/AuthShell.svelte';
	import { ArrowRight, AlertCircle, Loader2, Check } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let confirm = $state('');
	let message = $state('');
	let fieldErrors = $state<Record<string, string>>({});
	let pending = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		message = '';
		fieldErrors = {};
		const parsed = signUpInputSchema.safeParse({ name, email, password });
		if (!parsed.success) {
			for (const issue of parsed.error.issues) {
				fieldErrors[String(issue.path[0])] = issue.message;
			}
			return;
		}
		if (password !== confirm) {
			fieldErrors.confirm = 'Passwords do not match.';
			return;
		}
		pending = true;
		try {
			const { error } = await authClient.signUp.email({
				name: parsed.data.name,
				email: parsed.data.email,
				password: parsed.data.password,
				callbackURL: '/app'
			});
			if (error) {
				message = error.message || 'Account creation failed. Try a different email.';
				return;
			}
			await progressStore.mergeGuestIntoAccount(true);
			await invalidateAll();
			await goto(data.next);
		} catch {
			message = 'The authentication service is unavailable. Try again in a moment.';
		} finally {
			pending = false;
		}
	}

	async function google() {
		pending = true;
		message = '';
		try {
			await authClient.signIn.social({ provider: 'google', callbackURL: data.next });
		} catch {
			message = 'Google sign-in is unavailable right now.';
			pending = false;
		}
	}
</script>

<svelte:head><title>Create account — Genome Forge</title></svelte:head>

<AuthShell
	title="Create your lab record"
	subtitle="Save missions, best scores and encyclopedia entries across every device."
>
	{#if data.googleEnabled}
		<Button variant="secondary" class="w-full" onclick={google} disabled={pending}>
			<svg viewBox="0 0 24 24" class="size-4" aria-hidden="true">
				<path
					fill="#4285F4"
					d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8Z"
				/>
				<path
					fill="#34A853"
					d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8H1.3v3.1A12 12 0 0 0 12 24Z"
				/>
				<path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
				<path
					fill="#EA4335"
					d="M12 4.8c1.8 0 3.4.6 4.7 1.8l3.5-3.5A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z"
				/>
			</svg>
			Continue with Google
		</Button>
		<div class="my-5 flex items-center gap-3">
			<span class="h-px flex-1 bg-lab-line"></span>
			<span class="font-mono text-[10px] tracking-[0.16em] text-lab-faint uppercase">or email</span>
			<span class="h-px flex-1 bg-lab-line"></span>
		</div>
	{/if}

	<form onsubmit={submit} class="space-y-4" novalidate>
		<div>
			<label for="name" class="mb-1.5 block text-xs text-lab-muted">Display name</label>
			<Input
				id="name"
				name="name"
				autocomplete="name"
				bind:value={name}
				placeholder="Ada Lovelace"
				data-testid="signup-name"
			/>
			{#if fieldErrors.name}<p class="mt-1 text-[11px] text-bad">{fieldErrors.name}</p>{/if}
		</div>
		<div>
			<label for="email" class="mb-1.5 block text-xs text-lab-muted">Email address</label>
			<Input
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				bind:value={email}
				placeholder="you@example.org"
				data-testid="signup-email"
			/>
			{#if fieldErrors.email}<p class="mt-1 text-[11px] text-bad">{fieldErrors.email}</p>{/if}
		</div>
		<div>
			<label for="password" class="mb-1.5 block text-xs text-lab-muted">Password</label>
			<Input
				id="password"
				name="password"
				type="password"
				autocomplete="new-password"
				bind:value={password}
				placeholder="At least 8 characters"
				data-testid="signup-password"
			/>
			{#if fieldErrors.password}<p class="mt-1 text-[11px] text-bad">{fieldErrors.password}</p>{/if}
		</div>
		<div>
			<label for="confirm" class="mb-1.5 block text-xs text-lab-muted">Confirm password</label>
			<Input
				id="confirm"
				name="confirm"
				type="password"
				autocomplete="new-password"
				bind:value={confirm}
				placeholder="Repeat password"
				data-testid="signup-confirm"
			/>
			{#if fieldErrors.confirm}<p class="mt-1 text-[11px] text-bad">{fieldErrors.confirm}</p>{/if}
		</div>
		{#if message}
			<div
				class="flex items-start gap-2 rounded-md border border-bad/25 bg-bad/[0.07] px-3 py-2.5 text-xs text-bad"
				role="alert"
			>
				<AlertCircle size={14} class="mt-0.5 shrink-0" />
				{message}
			</div>
		{/if}
		<div
			class="flex items-start gap-2 rounded-md border border-lab-line bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-lab-faint"
		>
			<Check size={13} class="mt-0.5 shrink-0 text-good" />
			Guest progress on this device is merged automatically. Your password is managed by Better Auth and
			never stored by the game.
		</div>
		<Button type="submit" class="w-full" disabled={pending} data-testid="signup-submit">
			{#if pending}<Loader2 size={16} class="animate-spin" />{:else}<ArrowRight size={16} />{/if}
			{pending ? 'Creating account…' : 'Create account'}
		</Button>
	</form>

	{#snippet footer()}
		Already have an account?
		<a href="/auth/sign-in" class="ml-1 text-accent hover:underline">Sign in</a>
	{/snippet}
</AuthShell>
