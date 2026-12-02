<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Check, Eraser, Dna, ArrowRight, Sparkles, Info, ChevronDown } from '@lucide/svelte';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import { complementDnaSequence } from '$lib/game-engine/genetics/dna';
	import type { DnaPlacementEvent } from '$lib/three/scenes/types';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import LabScaffold from './LabScaffold.svelte';
	import { cn } from '$lib/utils';

	let { oncomplete }: { oncomplete: (stats: { hintsUsed: number; mistakes: number }) => void } =
		$props();

	const lesson = getLesson(1);
	const TEMPLATE = 'TACCCGAA';
	const EXPECTED = complementDnaSequence(TEMPLATE).split('');

	const BASE_META: Record<
		string,
		{
			name: string;
			ringClass: string;
			pairWith: string;
			bonds: number;
			badgeClass: string;
		}
	> = {
		A: {
			name: 'Adenine',
			ringClass: 'Purine · 2 rings',
			pairWith: 'T',
			bonds: 2,
			badgeClass: 'border-base-a/40 bg-base-a/10 text-base-a'
		},
		T: {
			name: 'Thymine',
			ringClass: 'Pyrimidine · 1 ring',
			pairWith: 'A',
			bonds: 2,
			badgeClass: 'border-base-t/40 bg-base-t/10 text-base-t'
		},
		C: {
			name: 'Cytosine',
			ringClass: 'Pyrimidine · 1 ring',
			pairWith: 'G',
			bonds: 3,
			badgeClass: 'border-base-c/40 bg-base-c/10 text-base-c'
		},
		G: {
			name: 'Guanine',
			ringClass: 'Purine · 2 rings',
			pairWith: 'C',
			bonds: 3,
			badgeClass: 'border-base-g/40 bg-base-g/10 text-base-g'
		}
	};

	let introOpen = $state(true);
	let partner = $state<(string | null)[]>(Array(TEMPLATE.length).fill(null));
	let selected = $state(0);
	let hoveredIndex = $state<number | null>(null);
	let highlightedBase = $state<string | null>(null);
	let lastPlaced = $state<DnaPlacementEvent | null>(null);
	let placementNonce = 0;
	let hintsUsed = $state(0);
	let mistakes = $state(0);
	let hint = $state<string | null>(null);
	let message = $state<{ tone: 'good' | 'bad' | 'info'; text: string } | null>({
		tone: 'info',
		text: 'Select a position on the partner strand (or click a nucleotide in 3D), then choose a complementary base.'
	});
	let errorIndex = $state<number | null>(null);
	let notified = false;
	let errorTimer: ReturnType<typeof setTimeout> | null = null;
	let completeTimer: ReturnType<typeof setTimeout> | null = null;

	const filled = $derived(partner.filter(Boolean).length);
	const allFilled = $derived(filled === TEMPLATE.length);
	const complete = $derived(allFilled && partner.every((base, index) => base === EXPECTED[index]));
	const stepIndex = $derived(complete ? 2 : filled > 0 ? 1 : 0);
	const activeInspectIndex = $derived(hoveredIndex ?? selected);
	const inspectedTemplate = $derived(TEMPLATE[activeInspectIndex] ?? TEMPLATE[0]);
	const inspectedPartner = $derived(partner[activeInspectIndex] ?? null);
	const inspectedMeta = $derived(BASE_META[inspectedTemplate]);

	const sceneState = $derived({
		template: TEMPLATE,
		partner,
		target: EXPECTED.join(''),
		complete,
		errorIndex,
		selectedIndex: selected,
		introMode: introOpen && filled === 0,
		highlightedBase,
		lastPlaced
	});

	function parseSceneSlot(name: string | null): number | null {
		if (!name) return null;
		const idx = Number(name.split(':')[1]);
		return Number.isInteger(idx) && idx >= 0 && idx < TEMPLATE.length ? idx : null;
	}

	function handleSceneHover(name: string | null) {
		hoveredIndex = parseSceneSlot(name);
	}

	function handleScenePick(name: string) {
		const idx = parseSceneSlot(name);
		if (idx === null) return;
		introOpen = false;
		selected = idx;
		const tBase = TEMPLATE[idx];
		const tMeta = BASE_META[tBase];
		const pBase = partner[idx];
		if (pBase && pBase === EXPECTED[idx]) {
			const pMeta = BASE_META[pBase];
			message = {
				tone: 'good',
				text: `Position ${idx + 1}: ${tBase} (${tMeta.name}) paired with ${pBase} (${pMeta.name}) via ${tMeta.bonds} hydrogen bonds.`
			};
		} else {
			message = {
				tone: 'info',
				text: `Position ${idx + 1} selected: template 3′-${tBase} (${tMeta.name}, ${tMeta.ringClass.toLowerCase()}). Choose its complement below.`
			};
		}
	}

	function selectSlot(index: number) {
		introOpen = false;
		selected = index;
	}

	function choose(base: string) {
		if (complete) return;
		introOpen = false;
		const targetIndex = selected;
		const isCorrect = base === EXPECTED[targetIndex];
		partner[targetIndex] = base;
		placementNonce += 1;
		lastPlaced = {
			index: targetIndex,
			base,
			correct: isCorrect,
			nonce: placementNonce
		};

		if (!isCorrect) {
			mistakes += 1;
			errorIndex = targetIndex;
			message = {
				tone: 'bad',
				text: `${base} does not pair with ${TEMPLATE[targetIndex]} at position ${targetIndex + 1}. Check the pairing rule.`
			};
			if (errorTimer) clearTimeout(errorTimer);
			errorTimer = setTimeout(() => (errorIndex = null), 1000);
		} else {
			errorIndex = null;
			const nextCount = partner.filter(Boolean).length;
			message = {
				tone: 'good',
				text: `${TEMPLATE[targetIndex]} pairs with ${base} (${BASE_META[base].bonds} H-bonds). ${nextCount} of ${TEMPLATE.length} positions paired.`
			};
			const next = partner.findIndex((value, index) => index > targetIndex && !value);
			if (next !== -1) selected = next;
		}
		partner = [...partner];

		if (partner.every((value, index) => value === EXPECTED[index]) && !notified) {
			notified = true;
			message = {
				tone: 'good',
				text: 'Every base is correctly paired. The antiparallel double helix is complete — recording your mission.'
			};
			completeTimer = setTimeout(() => oncomplete({ hintsUsed, mistakes }), 1200);
		}
	}

	function clearStrand() {
		if (complete) return;
		partner = Array(TEMPLATE.length).fill(null);
		selected = 0;
		errorIndex = null;
		message = { tone: 'info', text: 'Partner strand cleared. Start again from the left.' };
	}

	function revealHint() {
		hintsUsed += 1;
		hint =
			'Pair each template base with its complement: A with T (2 H-bonds), and C with G (3 H-bonds). The first template base is T, so position 1 needs A.';
	}

	onDestroy(() => {
		if (errorTimer) clearTimeout(errorTimer);
		if (completeTimer) clearTimeout(completeTimer);
	});
</script>

<LabScaffold
	{lesson}
	{stepIndex}
	sceneKind="dna"
	{sceneState}
	{hintsUsed}
	{mistakes}
	{hint}
	{message}
	onhint={revealHint}
	onpick={handleScenePick}
	onhover={handleSceneHover}
>
	{#snippet sceneOverlay()}
		<div
			class="pointer-events-none absolute top-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-md border border-lab-line/70 bg-lab-panel/75 px-2.5 py-1 font-mono text-[9px] tracking-[0.12em] text-lab-faint uppercase backdrop-blur md:block"
		>
			Educational molecular model · not an atomic structure
		</div>

		<div
			class="pointer-events-none absolute bottom-3 left-3 z-10 max-w-[78%] rounded-lg border border-lab-line/80 bg-lab-panel/85 px-3 py-2 backdrop-blur sm:max-w-sm"
		>
			<div class="flex flex-wrap items-center gap-2">
				<span class="font-mono text-[9px] tracking-[0.16em] text-lab-faint uppercase">
					Pos {activeInspectIndex + 1}/{TEMPLATE.length}
				</span>
				<span class="font-mono text-[10px] font-semibold text-lab-text">
					3′-{inspectedTemplate} ({inspectedMeta.name})
				</span>
				<span class="font-mono text-[9px] text-lab-faint">{inspectedMeta.ringClass}</span>
			</div>
			<p class="mt-0.5 font-mono text-[10px]">
				{#if inspectedPartner === EXPECTED[activeInspectIndex]}
					<span class="text-good">
						Paired with 5′-{inspectedPartner} ({BASE_META[inspectedPartner].name}) · {inspectedMeta.bonds}
						H-bonds
					</span>
				{:else if errorIndex === activeInspectIndex && inspectedPartner}
					<span class="text-bad">
						{inspectedPartner} mismatch — incompatible pairing geometry
					</span>
				{:else}
					<span class="text-lab-muted">
						5′→3′ partner slot · choose a complementary base below
					</span>
				{/if}
			</p>
		</div>
	{/snippet}

	<section class="panel rounded-xl p-4 sm:p-5" data-testid="lesson-dna-workbench">
		{#if introOpen}
			<div
				class="mb-5 rounded-xl border border-accent/25 bg-gradient-to-br from-accent/[0.07] via-lab-panel-2/70 to-sky/[0.05] p-4"
				data-testid="lesson-dna-intro"
			>
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div>
						<div class="flex items-center gap-2">
							<Sparkles size={14} class="text-accent" />
							<span class="font-mono text-[10px] tracking-[0.16em] text-accent uppercase">
								Mission briefing · Four-letter code
							</span>
						</div>
						<p class="mt-2 text-[13px] leading-relaxed text-lab-text">
							Inspect the 3D double helix above: the <span class="text-accent">3′→5′ template</span>
							carries sequence <span class="font-mono text-amber">TACCCGAA</span>. Your objective is
							to synthesize the antiparallel <span class="text-sky">5′→3′ partner strand</span>.
						</p>
					</div>
					<Button size="sm" onclick={() => (introOpen = false)} data-testid="begin-synthesis">
						Begin synthesis <ArrowRight size={13} />
					</Button>
				</div>

				<div class="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
					{#each ['A', 'T', 'C', 'G'] as base}
						{@const meta = BASE_META[base]}
						<button
							type="button"
							class={cn(
								'rounded-lg border p-2.5 text-left transition',
								highlightedBase === base
									? 'border-accent/60 bg-white/[0.06]'
									: 'border-lab-line/80 bg-black/25 hover:border-lab-line hover:bg-white/[0.04]'
							)}
							onmouseenter={() => (highlightedBase = base)}
							onmouseleave={() => (highlightedBase = null)}
							onfocus={() => (highlightedBase = base)}
							onblur={() => (highlightedBase = null)}
							onclick={() => (highlightedBase = highlightedBase === base ? null : base)}
						>
							<div class="flex items-center justify-between gap-1.5">
								<span
									class={cn(
										'grid size-6 place-items-center rounded border font-mono text-xs font-bold',
										meta.badgeClass
									)}
								>
									{base}
								</span>
								<span class="font-mono text-[9px] text-lab-faint">{meta.bonds} H-bonds</span>
							</div>
							<p class="mt-1.5 text-xs font-medium text-lab-text">{meta.name}</p>
							<p class="text-[10px] text-lab-faint">{meta.ringClass}</p>
							<p class="mt-0.5 font-mono text-[10px] text-lab-muted">Pairs with {meta.pairWith}</p>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<Dna size={15} class="text-accent" />
					<p class="micro-label">Base pairing bench</p>
					{#if !introOpen}
						<button
							type="button"
							class="inline-flex items-center gap-1 rounded border border-lab-line/80 bg-white/[0.02] px-2 py-0.5 font-mono text-[9px] tracking-wider text-lab-muted uppercase transition hover:text-lab-text"
							onclick={() => (introOpen = true)}
						>
							<Info size={10} /> Brief <ChevronDown size={10} />
						</button>
					{/if}
				</div>
				<p class="mt-2 text-[13px] leading-relaxed text-lab-muted">
					Build the partner strand for the template below. The template is written 3′ → 5′; your
					partner is built 5′ → 3′.
				</p>
			</div>
			<div class="flex items-center gap-2">
				<Badge variant="neutral">{filled}/{TEMPLATE.length} placed</Badge>
				{#if complete}<Badge variant="good"><Check size={10} /> Paired</Badge>{/if}
			</div>
		</div>

		<div class="mt-5 overflow-x-auto pb-1">
			<div class="mx-auto flex w-max min-w-full justify-center gap-1.5">
				{#each TEMPLATE.split('') as base, index}
					<div class="flex w-11 shrink-0 flex-col items-center gap-1">
						<span class="font-mono text-[9px] tracking-wider text-lab-faint uppercase">3′</span>
						<div
							class="grid size-10 place-items-center rounded-lg border border-amber/30 bg-amber/10 font-mono text-sm font-semibold text-amber"
							title={`Template base ${base} at position ${index + 1}`}
						>
							{base}
						</div>
						<div
							class={cn(
								'h-4 w-px',
								partner[index] === EXPECTED[index] ? 'bg-good/60' : 'bg-lab-line'
							)}
						></div>
						<button
							class={cn(
								'nucleotide size-10 text-sm',
								selected === index
									? 'ring-2 ring-accent/60 ring-offset-1 ring-offset-lab-panel'
									: '',
								partner[index] === null
									? 'border-lab-line bg-white/[0.02] text-lab-faint hover:border-accent/30'
									: partner[index] === EXPECTED[index]
										? 'border-good/40 bg-good/10 text-good'
										: 'border-bad/50 bg-bad/10 text-bad'
							)}
							onclick={() => selectSlot(index)}
							onmouseenter={() => (hoveredIndex = index)}
							onmouseleave={() => (hoveredIndex = null)}
							aria-label={`Partner position ${index + 1}`}
							data-testid={`partner-slot-${index}`}
						>
							{partner[index] ?? '·'}
						</button>
						<span class="font-mono text-[9px] text-lab-faint">{index + 1}</span>
					</div>
				{/each}
				<div class="flex w-8 shrink-0 flex-col justify-end pb-6">
					<span class="font-mono text-[9px] tracking-wider text-lab-faint uppercase">5′</span>
				</div>
			</div>
		</div>

		<div
			class="mt-5 flex flex-col gap-4 border-t border-lab-line/70 pt-4 sm:flex-row sm:items-end sm:justify-between"
		>
			<div>
				<p class="micro-label">Base palette</p>
				<div class="mt-2 flex gap-2">
					{#each ['A', 'T', 'C', 'G'] as base}
						<button
							class={cn(
								'nucleotide h-10 w-12 text-sm',
								base === 'A'
									? 'border-base-a/40 bg-base-a/10 text-base-a hover:bg-base-a/20'
									: base === 'T'
										? 'border-base-t/40 bg-base-t/10 text-base-t hover:bg-base-t/20'
										: base === 'C'
											? 'border-base-c/40 bg-base-c/10 text-base-c hover:bg-base-c/20'
											: 'border-base-g/40 bg-base-g/10 text-base-g hover:bg-base-g/20'
							)}
							onclick={() => choose(base)}
							onmouseenter={() => (highlightedBase = base)}
							onmouseleave={() => (highlightedBase = null)}
							onfocus={() => (highlightedBase = base)}
							onblur={() => (highlightedBase = null)}
							disabled={complete}
							data-testid={`base-palette-${base}`}
						>
							{base}
						</button>
					{/each}
				</div>
			</div>
			<div class="flex items-center gap-2">
				<Button variant="ghost" size="sm" onclick={clearStrand} disabled={complete}>
					<Eraser size={13} /> Clear
				</Button>
				{#if complete}
					<span
						class="inline-flex items-center gap-1.5 rounded-md border border-good/30 bg-good/10 px-3 py-2 text-xs text-good"
					>
						<Check size={13} /> Strand complete <ArrowRight size={12} />
					</span>
				{/if}
			</div>
		</div>

		<div
			class="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10px] tracking-wider text-lab-faint uppercase"
		>
			<span>A pairs with T (2 H-bonds)</span>
			<span>C pairs with G (3 H-bonds)</span>
			<span>Strands are antiparallel</span>
		</div>
	</section>
</LabScaffold>
