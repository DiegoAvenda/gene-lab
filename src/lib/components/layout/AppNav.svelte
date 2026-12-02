<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { Flame, BookOpen, User, LogIn, ChevronDown, LogOut, LayoutGrid } from '@lucide/svelte';
	import { authClient } from '$lib/auth-client';
	import { progressStore } from '$lib/stores/progress.svelte';
	import Logo from './Logo.svelte';
	import { Button, buttonVariants } from '$lib/components/ui/button';
	import { cn } from '$lib/utils';
	import { goto, invalidateAll } from '$app/navigation';

	let accountOpen = $state(false);
	let mounted = $state(false);
	onMount(() => (mounted = true));

	async function signOut() {
		accountOpen = false;
		await authClient.signOut();
		progressStore.hydrate(null, null);
		await invalidateAll();
		await goto('/');
	}

	const navLinks = [
		{ href: '/app', label: 'Overview', icon: LayoutGrid },
		{ href: '/encyclopedia', label: 'Encyclopedia', icon: BookOpen }
	];
</script>

<header class="sticky top-0 z-40 border-b border-lab-line/80 bg-lab-void/85 backdrop-blur-xl">
	<div class="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6">
		<div class="flex items-center gap-6">
			<Logo />
			<nav class="hidden items-center gap-1 sm:flex" aria-label="Application">
				{#each navLinks as link}
					<a
						href={link.href}
						class={cn(
							'flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] text-lab-muted transition hover:bg-white/[0.04] hover:text-lab-text',
							page.url.pathname === link.href && 'bg-white/[0.04] text-lab-text'
						)}
					>
						<link.icon size={14} />
						{link.label}
					</a>
				{/each}
			</nav>
		</div>

		<div class="flex items-center gap-2">
			<a
				href="/laboratory/1"
				class="hidden items-center gap-2 rounded-md border border-lab-line bg-white/[0.03] px-3 py-1.5 text-xs text-lab-muted transition hover:text-lab-text sm:flex"
			>
				<Flame size={13} class="text-amber" />
				<span class="font-mono text-lab-text">{progressStore.progress.xp}</span>
				<span>XP</span>
			</a>
			{#if mounted && progressStore.user}
				<div class="relative">
					<button
						class="flex items-center gap-2 rounded-md border border-lab-line bg-white/[0.03] px-2.5 py-1.5 text-xs text-lab-text transition hover:bg-white/[0.06]"
						onclick={() => (accountOpen = !accountOpen)}
						aria-expanded={accountOpen}
						aria-haspopup="menu"
					>
						<span
							class="grid size-6 place-items-center rounded-full bg-violet/20 text-[10px] font-semibold text-violet"
						>
							{progressStore.user.name?.charAt(0)?.toUpperCase() ?? 'F'}
						</span>
						<span class="hidden max-w-28 truncate sm:inline">{progressStore.user.name}</span>
						<ChevronDown size={13} class="text-lab-faint" />
					</button>
					{#if accountOpen}
						<div
							class="panel absolute right-0 mt-2 w-56 rounded-lg p-1.5 text-sm shadow-2xl"
							role="menu"
						>
							<div class="px-2.5 py-2">
								<p class="truncate text-xs font-medium text-lab-text">{progressStore.user.name}</p>
								<p class="truncate text-[11px] text-lab-faint">{progressStore.user.email}</p>
							</div>
							<div class="my-1 h-px bg-lab-line"></div>
							<a
								href="/account"
								class="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-lab-muted hover:bg-white/[0.05] hover:text-lab-text"
								role="menuitem"
							>
								<User size={14} /> Account & progress
							</a>
							<button
								class="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-lab-muted hover:bg-white/[0.05] hover:text-lab-text"
								onclick={signOut}
								role="menuitem"
							>
								<LogOut size={14} /> Sign out
							</button>
						</div>
					{/if}
				</div>
			{:else if mounted}
				<a href="/auth/sign-in" class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
					<LogIn size={14} /> Sign in
				</a>
			{/if}
			<Button size="sm" class="hidden sm:inline-flex" onclick={() => goto('/app')}>
				Continue training
			</Button>
		</div>
	</div>
</header>
