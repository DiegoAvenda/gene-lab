<script lang="ts">
	import { page } from '$app/state';
	import { ArrowLeft, FlaskConical, Home, RotateCcw } from '@lucide/svelte';
	import SiteNav from '$lib/components/layout/SiteNav.svelte';
	import { buttonVariants } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';

	const status = $derived(page.status);
	const message = $derived(
		page.error?.message ?? 'An unexpected error interrupted this experiment.'
	);
	const isNotFound = $derived(status === 404);
</script>

<svelte:head><title>{status} — Genome Forge</title></svelte:head>

<div class="min-h-dvh">
	<SiteNav />

	<main
		class="relative mx-auto flex min-h-[78dvh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center"
	>
		<div
			class="lab-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)] opacity-25"
		></div>

		<div class="relative">
			<span
				class="grid size-16 place-items-center rounded-2xl border border-lab-line bg-white/[0.03] text-accent"
			>
				<FlaskConical size={28} />
			</span>

			<p class="mt-6 font-mono text-[11px] tracking-[0.24em] text-lab-faint uppercase">
				Error {status}
			</p>
			<h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
				{isNotFound ? 'This specimen is not in the archive.' : 'The experiment was interrupted.'}
			</h1>
			<p class="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-lab-muted">
				{isNotFound
					? 'The page or mission you requested does not exist. It may belong to a later module that has not been released.'
					: message}
			</p>

			<div class="mt-8 flex flex-wrap justify-center gap-2">
				<a href="/" class={buttonVariants()}>
					<Home size={14} /> Return home
				</a>
				<a href="/app" class={buttonVariants({ variant: 'secondary' })}>
					<ArrowLeft size={14} /> Module overview
				</a>
				{#if !isNotFound}
					<button class={buttonVariants({ variant: 'ghost' })} onclick={() => location.reload()}>
						<RotateCcw size={14} /> Try again
					</button>
				{/if}
			</div>

			<Badge variant="neutral" class="mt-8">Genome Forge · Module 01</Badge>
		</div>
	</main>
</div>
