<script lang="ts">
	import { page } from '$app/state';
	import { Menu, X, ArrowRight } from '@lucide/svelte';
	import Logo from './Logo.svelte';
	import { buttonVariants } from '$lib/components/ui/button';
	import { cn } from '$lib/utils';

	let open = $state(false);
	let { variant = 'marketing' }: { variant?: 'marketing' | 'app' } = $props();

	const links = [
		{ href: '/app', label: 'Module' },
		{ href: '/encyclopedia', label: 'Encyclopedia' },
		{ href: '/#about', label: 'About' }
	];
</script>

<header
	class={cn(
		'sticky top-0 z-40 border-b border-lab-line/70 bg-lab-void/80 backdrop-blur-xl',
		variant === 'marketing' && 'border-transparent bg-transparent'
	)}
>
	<div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
		<div class="flex items-center gap-8">
			<Logo />
			<nav class="hidden items-center gap-1 md:flex" aria-label="Primary">
				{#each links as link}
					<a
						href={link.href}
						class={cn(
							'rounded-md px-3 py-1.5 text-[13px] text-lab-muted transition hover:bg-white/[0.04] hover:text-lab-text',
							page.url.pathname === link.href && 'text-lab-text'
						)}
					>
						{link.label}
					</a>
				{/each}
			</nav>
		</div>

		<div class="hidden items-center gap-2 md:flex">
			{#if variant === 'marketing'}
				<a href="/encyclopedia" class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
					Molecular Encyclopedia
				</a>
			{/if}
			<a href="/app" class={buttonVariants({ variant: 'secondary', size: 'sm' })}> Laboratory </a>
			<a href="/laboratory/1" class={buttonVariants({ size: 'sm' })}>
				Start training
				<ArrowRight size={14} />
			</a>
		</div>

		<button
			class="grid size-9 place-items-center rounded-md border border-lab-line text-lab-muted md:hidden"
			onclick={() => (open = !open)}
			aria-label={open ? 'Close navigation' : 'Open navigation'}
			aria-expanded={open}
		>
			{#if open}<X size={18} />{:else}<Menu size={18} />{/if}
		</button>
	</div>

	{#if open}
		<div class="border-t border-lab-line bg-lab-panel px-4 py-3 md:hidden">
			<nav class="flex flex-col gap-1" aria-label="Mobile">
				{#each links as link}
					<a
						href={link.href}
						class="rounded-md px-3 py-2 text-sm text-lab-muted hover:bg-white/[0.04] hover:text-lab-text"
						onclick={() => (open = false)}>{link.label}</a
					>
				{/each}
				<a href="/laboratory/1" class={cn(buttonVariants(), 'mt-2')} onclick={() => (open = false)}>
					Enter Protein Foundry
				</a>
			</nav>
		</div>
	{/if}
</header>
