<script lang="ts">
	import type { Snippet } from 'svelte';
	import Logo from '$lib/components/layout/Logo.svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Dna, ShieldCheck, Atom } from '@lucide/svelte';

	let {
		title,
		subtitle,
		children,
		footer
	}: {
		title: string;
		subtitle: string;
		children: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<div class="grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
	<!-- Brand panel -->
	<div class="relative hidden overflow-hidden border-r border-lab-line/80 lg:block">
		<div class="lab-grid absolute inset-0 opacity-40"></div>
		<div
			class="absolute top-1/3 -left-24 size-[520px] rounded-full bg-accent/[0.07] blur-3xl"
		></div>
		<div class="relative flex h-full flex-col justify-between p-10 xl:p-14">
			<Logo />
			<div class="max-w-md">
				<Badge variant="neutral">Genome Forge · Module 01</Badge>
				<h2 class="mt-5 text-4xl leading-[1.05] font-semibold tracking-tight">
					A laboratory you can hold in your browser.
				</h2>
				<p class="mt-4 text-sm leading-relaxed text-lab-muted">
					Build DNA, transcribe a message, operate a ribosome and assemble amino acids into a real
					molecular component. Progress syncs across every session.
				</p>
				<div class="mt-8 grid gap-3">
					<div
						class="flex items-start gap-3 rounded-lg border border-lab-line bg-white/[0.025] p-3.5"
					>
						<Dna size={17} class="mt-0.5 text-accent" />
						<div>
							<p class="text-xs font-medium text-lab-text">Six connected missions</p>
							<p class="mt-0.5 text-[11px] text-lab-faint">From nucleotide to flagellin.</p>
						</div>
					</div>
					<div
						class="flex items-start gap-3 rounded-lg border border-lab-line bg-white/[0.025] p-3.5"
					>
						<Atom size={17} class="mt-0.5 text-violet" />
						<div>
							<p class="text-xs font-medium text-lab-text">A living molecular encyclopedia</p>
							<p class="mt-0.5 text-[11px] text-lab-faint">
								Entries unlock as concepts are earned.
							</p>
						</div>
					</div>
					<div
						class="flex items-start gap-3 rounded-lg border border-lab-line bg-white/[0.025] p-3.5"
					>
						<ShieldCheck size={17} class="mt-0.5 text-good" />
						<div>
							<p class="text-xs font-medium text-lab-text">
								Scientifically labelled simplifications
							</p>
							<p class="mt-0.5 text-[11px] text-lab-faint">No invented structures or claims.</p>
						</div>
					</div>
				</div>
			</div>
			<p class="font-mono text-[10px] tracking-[0.18em] text-lab-faint uppercase">
				Interactive molecular education
			</p>
		</div>
	</div>

	<!-- Form panel -->
	<div class="flex items-center justify-center px-4 py-12 sm:px-8">
		<div class="w-full max-w-md">
			<div class="mb-8 lg:hidden"><Logo /></div>
			<p class="micro-label">Account access</p>
			<h1 class="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
			<p class="mt-2 text-sm text-lab-muted">{subtitle}</p>
			<div class="mt-7">
				{@render children()}
			</div>
			{#if footer}
				<div class="mt-6 text-center text-xs text-lab-muted">{@render footer()}</div>
			{/if}
			<p class="mt-8 text-center text-[11px] leading-relaxed text-lab-faint">
				Guest progress is saved on this device and merged into your account when you sign in.
			</p>
		</div>
	</div>
</div>
