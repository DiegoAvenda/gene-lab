<script lang="ts">
	import SiteNav from '$lib/components/layout/SiteNav.svelte';
	import HelixArtwork from '$lib/components/marketing/HelixArtwork.svelte';
	import { buttonVariants } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { Progress } from '$lib/components/ui';
	import { LESSONS } from '$lib/game-engine/missions/protein-foundry';
	import { progressStore } from '$lib/stores/progress.svelte';
	import {
		ArrowRight,
		ArrowUpRight,
		Lock,
		Check,
		Play,
		Dna,
		Atom,
		Beaker,
		ShieldCheck,
		Sparkles,
		Layers
	} from '@lucide/svelte';
	import { cn } from '$lib/utils';
</script>

<div class="min-h-dvh">
	<SiteNav />

	<main>
		<!-- Hero -->
		<section class="relative overflow-hidden">
			<div
				class="lab-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_40%,black,transparent_72%)] opacity-[0.35]"
			></div>
			<div
				class="relative mx-auto grid max-w-7xl gap-14 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:px-8 lg:pt-24 lg:pb-28"
			>
				<div class="rise-in max-w-2xl">
					<div class="flex flex-wrap items-center gap-2">
						<Badge>Module 01 · Available now</Badge>
						<span class="font-mono text-[10px] tracking-[0.18em] text-lab-faint uppercase"
							>No account required to start</span
						>
					</div>
					<h1
						class="mt-7 text-[clamp(2.6rem,6vw,4.6rem)] leading-[0.98] font-semibold tracking-[-0.045em]"
					>
						Build a protein.<br />
						<span class="text-lab-muted">Then find the machine</span><br />
						<span class="text-glow text-accent">it belongs to.</span>
					</h1>
					<p class="mt-6 max-w-xl text-[15px] leading-relaxed text-lab-muted sm:text-base">
						Protein Foundry is an interactive molecular laboratory. Read DNA, transcribe an mRNA
						message, operate a ribosome with your own hands, and assemble the building block of a
						bacterial propeller.
					</p>
					<div class="mt-9 flex flex-wrap items-center gap-3">
						<a
							href="/laboratory/{progressStore.progress.currentLessonId}"
							class={cn(buttonVariants({ size: 'lg' }), 'group')}
							data-testid="hero-start"
						>
							<Play size={16} fill="currentColor" />
							{progressStore.completedCount > 0 ? 'Continue training' : 'Enter the laboratory'}
							<ArrowRight size={16} class="transition group-hover:translate-x-0.5" />
						</a>
						<a href="/app" class={buttonVariants({ variant: 'secondary', size: 'lg' })}>
							View module map
						</a>
					</div>
					<div
						class="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 font-mono text-[11px] tracking-[0.14em] text-lab-faint uppercase"
					>
						<span class="flex items-center gap-2"><Layers size={14} /> 6 missions</span>
						<span class="flex items-center gap-2"><Dna size={14} /> 64 codons</span>
						<span class="flex items-center gap-2"><Atom size={14} /> Real PDB structure</span>
					</div>
				</div>
				<div class="relative flex justify-center lg:justify-end">
					<HelixArtwork />
				</div>
			</div>
		</section>

		<!-- Premise strip -->
		<section class="border-y border-lab-line/80 bg-lab-panel/40">
			<div
				class="mx-auto grid max-w-7xl divide-y divide-lab-line/70 px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8"
			>
				<div class="py-6 sm:px-6">
					<p class="micro-label">The premise</p>
					<p class="mt-2 text-sm leading-relaxed text-lab-text">
						Information becomes a molecule. You follow that transformation from base pair to folded
						protein.
					</p>
				</div>
				<div class="py-6 sm:px-6">
					<p class="micro-label">The method</p>
					<p class="mt-2 text-sm leading-relaxed text-lab-text">
						Every lesson is a manipulation of the molecular system — not a quiz with a 3D
						background.
					</p>
				</div>
				<div class="py-6 sm:px-6">
					<p class="micro-label">The destination</p>
					<p class="mt-2 text-sm leading-relaxed text-lab-text">
						Flagellin: one real protein, verified against UniProt and the Protein Data Bank.
					</p>
				</div>
			</div>
		</section>

		<!-- Module map -->
		<section id="module" class="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
			<div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
				<div class="max-w-xl">
					<Badge variant="neutral">Module 01 / Protein Foundry</Badge>
					<h2 class="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
						Six missions. One functional component.
					</h2>
					<p class="mt-3 text-sm leading-relaxed text-lab-muted">
						Each mission unlocks the next. Hints are always available; understanding is what moves
						you forward.
					</p>
				</div>
				<div class="w-full max-w-xs">
					<div class="flex items-center justify-between text-[11px] text-lab-faint">
						<span class="micro-label">Module progress</span>
						<span class="font-mono">{progressStore.percent}%</span>
					</div>
					<Progress value={progressStore.percent} class="mt-2" label="Module progress" />
				</div>
			</div>

			<div class="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each LESSONS as lesson}
					{@const unlocked = progressStore.isUnlocked(lesson.id)}
					{@const completed = progressStore.isCompleted(lesson.id)}
					<svelte:element
						this={unlocked ? 'a' : 'div'}
						href={unlocked ? `/laboratory/${lesson.id}` : undefined}
						class={cn(
							'group panel relative flex flex-col rounded-xl p-5 transition',
							unlocked
								? 'hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-[0_20px_50px_-30px_rgba(69,224,200,0.5)]'
								: 'opacity-60'
						)}
						data-testid={`marketing-lesson-${lesson.id}`}
					>
						<div class="flex items-center justify-between">
							<span class="font-mono text-[11px] text-lab-faint">0{lesson.order}</span>
							{#if completed}
								<span
									class="flex items-center gap-1 font-mono text-[10px] tracking-wider text-good uppercase"
								>
									<Check size={12} /> Complete
								</span>
							{:else if unlocked}
								<span class="font-mono text-[10px] tracking-wider text-accent uppercase"
									>Available</span
								>
							{:else}
								<Lock size={13} class="text-lab-faint" />
							{/if}
						</div>
						<h3 class="mt-8 text-lg font-medium tracking-tight text-lab-text">{lesson.title}</h3>
						<p class="mt-1 text-xs text-lab-faint">{lesson.subtitle}</p>
						<p class="mt-4 text-sm leading-relaxed text-lab-muted">{lesson.concept}</p>
						<div class="mt-6 flex items-center justify-between border-t border-lab-line/70 pt-4">
							<span class="font-mono text-[10px] tracking-wider text-lab-faint uppercase">
								{lesson.estimatedMinutes} min · {lesson.xp} XP
							</span>
							{#if unlocked}
								<ArrowUpRight
									size={15}
									class="text-lab-faint transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
								/>
							{:else}
								<span class="text-[10px] text-lab-faint">Locked</span>
							{/if}
						</div>
					</svelte:element>
				{/each}
			</div>
			<p class="mt-4 text-xs text-lab-faint">
				Guest progress is saved on this device. Create an account at any time to sync it.
			</p>
		</section>

		<!-- Laboratory preview -->
		<section id="about" class="border-y border-lab-line/80 bg-lab-panel/30">
			<div
				class="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-28"
			>
				<div class="relative">
					<div class="panel overflow-hidden rounded-2xl">
						<div class="flex items-center justify-between border-b border-lab-line px-4 py-2.5">
							<div class="flex items-center gap-1.5">
								<span class="size-1.5 rounded-full bg-bad/70"></span>
								<span class="size-1.5 rounded-full bg-amber/70"></span>
								<span class="size-1.5 rounded-full bg-good/70"></span>
							</div>
							<span class="font-mono text-[9px] tracking-[0.2em] text-lab-faint uppercase"
								>Ribosome / elongation</span
							>
						</div>
						<div class="lab-grid relative h-[300px] bg-[#060b10]">
							<svg viewBox="0 0 640 300" class="h-full w-full" aria-hidden="true">
								<defs>
									<radialGradient id="ribo" cx="50%" cy="45%">
										<stop offset="0" stop-color="#45e0c8" stop-opacity="0.28" />
										<stop offset="1" stop-color="#0a151c" stop-opacity="0" />
									</radialGradient>
								</defs>
								<ellipse cx="330" cy="140" rx="180" ry="120" fill="url(#ribo)" />
								<!-- large subunit -->
								<path
									d="M210 120 C 210 55, 450 45, 468 112 C 482 165, 430 196, 344 198 C 258 200, 210 172, 210 120Z"
									fill="#12333a"
									stroke="#2e7775"
									stroke-width="1.4"
								/>
								<!-- small subunit -->
								<path
									d="M220 188 C 250 158, 430 158, 462 188 C 480 212, 420 238, 340 238 C 260 238, 202 214, 220 188Z"
									fill="#11232f"
									stroke="#31546d"
									stroke-width="1.4"
								/>
								<!-- mRNA -->
								<line
									x1="40"
									y1="214"
									x2="610"
									y2="214"
									stroke="#41525e"
									stroke-width="6"
									stroke-linecap="round"
								/>
								<!-- codons -->
								<g font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">
									<rect x="72" y="206" width="54" height="16" rx="4" fill="#f2b84b" opacity=".22" />
									<text x="99" y="221" fill="#f2b84b">AUG</text>
									<rect
										x="188"
										y="206"
										width="54"
										height="16"
										rx="4"
										fill="#45e0c8"
										opacity=".22"
									/>
									<text x="215" y="221" fill="#45e0c8">GGC</text>
									<rect
										x="304"
										y="206"
										width="54"
										height="16"
										rx="4"
										fill="#9b8cff"
										opacity=".28"
									/>
									<text x="331" y="221" fill="#c3b9ff">UUU</text>
									<rect
										x="420"
										y="206"
										width="54"
										height="16"
										rx="4"
										fill="#fb7185"
										opacity=".22"
									/>
									<text x="447" y="221" fill="#fb7185">UAA</text>
								</g>
								<!-- tRNA -->
								<path
									d="M330 120 L330 160 L360 190"
									stroke="#45e0c8"
									stroke-width="4"
									fill="none"
									stroke-linecap="round"
								/>
								<circle cx="330" cy="112" r="10" fill="#f2b84b" />
								<text
									x="330"
									y="116"
									text-anchor="middle"
									font-family="JetBrains Mono, monospace"
									font-size="8"
									fill="#1a1204">G</text
								>
								<text
									x="372"
									y="198"
									font-family="JetBrains Mono, monospace"
									font-size="9"
									fill="#45e0c8">3'-CCG-5'</text
								>
								<!-- chain -->
								<g>
									<circle cx="330" cy="88" r="8" fill="#f2b84b" />
									<circle cx="310" cy="70" r="8" fill="#45e0c8" />
									<path d="M330 88 L310 70" stroke="#8aa3b1" stroke-width="2" />
									<text
										x="266"
										y="66"
										font-family="JetBrains Mono, monospace"
										font-size="9"
										fill="#8399a8">M–G</text
									>
								</g>
							</svg>
							<div class="absolute top-4 left-4">
								<p class="micro-label">A site</p>
								<p class="font-mono text-xs text-accent">Codon 02</p>
							</div>
							<div
								class="absolute right-4 bottom-4 rounded-md border border-lab-line bg-lab-panel/90 px-2.5 py-1.5"
							>
								<p class="micro-label">Peptide</p>
								<p class="font-mono text-xs text-lab-text">Met–Gly</p>
							</div>
						</div>
						<div
							class="grid grid-cols-3 divide-x divide-lab-line border-t border-lab-line text-center"
						>
							<div class="p-3">
								<p class="micro-label">Stage</p>
								<p class="mt-1 text-xs text-lab-text">Elongation</p>
							</div>
							<div class="p-3">
								<p class="micro-label">Substrate</p>
								<p class="mt-1 text-xs text-lab-text">GGC</p>
							</div>
							<div class="p-3">
								<p class="micro-label">Amino acid</p>
								<p class="mt-1 text-xs text-accent">Glycine</p>
							</div>
						</div>
					</div>
					<p
						class="mt-3 text-center font-mono text-[10px] tracking-[0.16em] text-lab-faint uppercase"
					>
						Illustrative interface · live 3D scene is WebGL
					</p>
				</div>

				<div>
					<Badge variant="neutral">Designed as a laboratory</Badge>
					<h2 class="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
						Manipulate the molecules.<br />Don’t just read about them.
					</h2>
					<p class="mt-4 text-sm leading-relaxed text-lab-muted">
						The 3D scene is the workspace. The interface gives you the instruments: nucleotide
						trays, codon cards, tRNA candidates and a molecular encyclopedia that unlocks as you
						learn.
					</p>
					<ul class="mt-8 space-y-5">
						<li class="flex gap-4">
							<span
								class="grid size-9 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent/[0.07] text-accent"
								><Beaker size={17} /></span
							>
							<div>
								<p class="text-sm font-medium text-lab-text">Interaction before explanation</p>
								<p class="mt-1 text-xs leading-relaxed text-lab-muted">
									You build, dock and decode first. The science arrives exactly when it explains
									what you just did.
								</p>
							</div>
						</li>
						<li class="flex gap-4">
							<span
								class="grid size-9 shrink-0 place-items-center rounded-lg border border-violet/25 bg-violet/[0.07] text-violet"
								><ShieldCheck size={17} /></span
							>
							<div>
								<p class="text-sm font-medium text-lab-text">Scientific accuracy, stated plainly</p>
								<p class="mt-1 text-xs leading-relaxed text-lab-muted">
									Codon is never confused with amino acid. Flagellin is never called the motor.
									Simplifications are labelled where they occur.
								</p>
							</div>
						</li>
						<li class="flex gap-4">
							<span
								class="grid size-9 shrink-0 place-items-center rounded-lg border border-amber/25 bg-amber/[0.07] text-amber"
								><Sparkles size={17} /></span
							>
							<div>
								<p class="text-sm font-medium text-lab-text">
									Progress that respects understanding
								</p>
								<p class="mt-1 text-xs leading-relaxed text-lab-muted">
									No timers, no punishment for hints, no XP farming. Replay a mission to improve
									your best result.
								</p>
							</div>
						</li>
					</ul>
				</div>
			</div>
		</section>

		<!-- Next module -->
		<section class="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
			<div class="panel relative overflow-hidden rounded-2xl border-lab-line/80 p-8 sm:p-12">
				<div
					class="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full border border-lab-line/80 opacity-60"
				></div>
				<div
					class="pointer-events-none absolute -top-12 -right-8 size-44 rounded-full border border-lab-line/60 opacity-50"
				></div>
				<div class="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
					<div class="max-w-2xl">
						<div class="flex items-center gap-2">
							<Badge variant="neutral"><Lock size={11} /> Locked</Badge>
							<span class="font-mono text-[10px] tracking-[0.16em] text-lab-faint uppercase"
								>Module 02</span
							>
						</div>
						<h2 class="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
							Molecular Machines
						</h2>
						<p class="mt-3 text-sm leading-relaxed text-lab-muted">
							“You have created one of the building blocks. Now discover how multiple proteins work
							together to build a molecular machine.”
						</p>
					</div>
					<div class="flex items-center gap-3">
						<span
							class="grid size-12 place-items-center rounded-xl border border-lab-line bg-white/[0.03] text-lab-faint"
							><Lock size={20} /></span
						>
						<div>
							<p class="text-sm text-lab-text">Unlocks after Module 01</p>
							<p class="text-xs text-lab-faint">Six missions · Preview only</p>
						</div>
					</div>
				</div>
			</div>
		</section>

		<!-- Final CTA -->
		<section class="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
			<div
				class="relative overflow-hidden rounded-2xl border border-accent/20 bg-accent/[0.045] px-6 py-12 text-center sm:px-12 sm:py-16"
			>
				<div
					class="lab-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)] opacity-30"
				></div>
				<div class="relative">
					<p class="micro-label">Protein Foundry · 6 missions · ~35 minutes</p>
					<h2 class="mx-auto mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
						Start with four letters. Finish with a real molecular component.
					</h2>
					<div class="mt-8 flex flex-wrap justify-center gap-3">
						<a href="/laboratory/1" class={buttonVariants({ size: 'lg' })}>
							Start Lesson 01 <ArrowRight size={16} />
						</a>
						<a href="/auth/sign-up" class={buttonVariants({ variant: 'secondary', size: 'lg' })}>
							Create a free account
						</a>
					</div>
					<p class="mt-4 text-xs text-lab-faint">
						Guest mode available. No credit card. No installation.
					</p>
				</div>
			</div>
		</section>
	</main>

	<footer class="border-t border-lab-line/80 bg-lab-panel/30">
		<div
			class="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8"
		>
			<div>
				<div class="flex items-center gap-2">
					<span
						class="grid size-7 place-items-center rounded-md border border-accent/30 bg-accent/10 text-accent"
						><Dna size={15} /></span
					>
					<span class="font-mono text-[10px] tracking-[0.22em] text-lab-faint uppercase"
						>Genome Forge</span
					>
				</div>
				<p class="mt-4 max-w-sm text-xs leading-relaxed text-lab-muted">
					An interactive educational platform for molecular biology and genetic engineering. Module
					01: Protein Foundry is a playable MVP.
				</p>
				<p class="mt-3 text-[11px] text-lab-faint">
					Educational simulation. Not a clinical tool or a laboratory protocol.
				</p>
			</div>
			<div>
				<p class="micro-label">Explore</p>
				<ul class="mt-3 space-y-2 text-xs text-lab-muted">
					<li><a href="/app" class="hover:text-lab-text">Module overview</a></li>
					<li><a href="/encyclopedia" class="hover:text-lab-text">Molecular Encyclopedia</a></li>
					<li><a href="/laboratory/1" class="hover:text-lab-text">Enter the laboratory</a></li>
				</ul>
			</div>
			<div>
				<p class="micro-label">Scientific references</p>
				<ul class="mt-3 space-y-2 text-xs text-lab-muted">
					<li>
						<a
							href="https://www.uniprot.org/uniprotkb/P06179/entry"
							target="_blank"
							rel="noreferrer"
							class="hover:text-lab-text">UniProt P06179</a
						>
					</li>
					<li>
						<a
							href="https://www.rcsb.org/structure/1UCU"
							target="_blank"
							rel="noreferrer"
							class="hover:text-lab-text">RCSB PDB 1UCU</a
						>
					</li>
					<li>
						<a
							href="https://openstax.org/books/biology-2e/pages/15-5-ribosomes-and-protein-synthesis"
							target="_blank"
							rel="noreferrer"
							class="hover:text-lab-text">OpenStax Biology 2e</a
						>
					</li>
				</ul>
			</div>
		</div>
		<div
			class="border-t border-lab-line/70 py-5 text-center font-mono text-[10px] tracking-[0.16em] text-lab-faint uppercase"
		>
			Genome Forge · Module 01 · Protein Foundry
		</div>
	</footer>
</div>
