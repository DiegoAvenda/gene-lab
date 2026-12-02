<script lang="ts">
	import { onDestroy } from 'svelte';
	import { ArrowRight, Check, FoldVertical, Layers, Sparkles, Compass } from '@lucide/svelte';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import {
		PROTEIN_STRUCTURE_LEVELS,
		PROTEIN_MODEL_NOTE,
		type ProteinStructureLevel
	} from '$lib/game-engine/amino-acids/protein';
	import { Badge } from '$lib/components/ui/badge';
	import LabScaffold from './LabScaffold.svelte';
	import { cn } from '$lib/utils';

	let { oncomplete }: { oncomplete: (stats: { hintsUsed: number; mistakes: number }) => void } =
		$props();

	const lesson = getLesson(5);
	const CARD_ORDER: ProteinStructureLevel['id'][] = [
		'secondary',
		'quaternary',
		'primary',
		'tertiary'
	];
	const FUNCTION_OPTIONS = [
		{
			id: 'context',
			text: "A protein's shape is closely tied to its function, but folding, modifications, binding partners and cellular context also matter."
		},
		{
			id: 'sequence',
			text: 'Once the amino acid sequence is known, the protein’s function is fully determined.'
		},
		{
			id: 'quaternary',
			text: 'Every functional protein must have quaternary structure.'
		},
		{
			id: 'unrelated',
			text: 'Structure and function are independent properties of a protein.'
		}
	];

	let placed = $state<string[]>([]);
	let level = $state<ProteinStructureLevel['id']>('primary');
	let explored = $state<string[]>([]);
	let reviewDone = $state(false);
	let answer = $state<string | null>(null);
	let complete = $state(false);
	let wrongLevel = $state<string | null>(null);
	let hintsUsed = $state(0);
	let mistakes = $state(0);
	let hint = $state<string | null>(null);
	let notified = false;
	let timer: ReturnType<typeof setTimeout> | null = null;
	let wrongTimer: ReturnType<typeof setTimeout> | null = null;
	let message = $state<{ tone: 'good' | 'bad' | 'info'; text: string } | null>({
		tone: 'info',
		text: 'Place the four structure levels in order, from the amino acid sequence outward. Each correct choice changes the molecular view.'
	});

	const nextExpected = $derived(PROTEIN_STRUCTURE_LEVELS[placed.length] ?? null);
	const stepIndex = $derived(placed.length < 4 ? 0 : !reviewDone ? 1 : 2);
	const sceneState = $derived({ level, placed });

	function place(id: ProteinStructureLevel['id']) {
		if (complete || placed.length >= 4) return;
		const expected = nextExpected?.id;
		if (id !== expected) {
			mistakes += 1;
			wrongLevel = id;
			message = {
				tone: 'bad',
				text: `${PROTEIN_STRUCTURE_LEVELS.find((entry) => entry.id === id)?.name} is not the next level. Begin at the smallest scale: the amino acid sequence.`
			};
			if (wrongTimer) clearTimeout(wrongTimer);
			wrongTimer = setTimeout(() => (wrongLevel = null), 900);
			return;
		}
		placed = [...placed, id];
		level = id;
		message = {
			tone: 'good',
			text: `${PROTEIN_STRUCTURE_LEVELS.find((entry) => entry.id === id)?.name} placed. ${placed.length} of 4 levels ordered.`
		};
		if (placed.length === 4) {
			message = {
				tone: 'info',
				text: 'All four levels are ordered. Use the review tabs to inspect each representation, then continue to the function question.'
			};
		}
	}

	function explore(id: ProteinStructureLevel['id']) {
		if (placed.length < 4) return;
		level = id;
		if (!explored.includes(id)) explored = [...explored, id];
		reviewDone = explored.length === 4;
		if (reviewDone) {
			message = {
				tone: 'good',
				text: 'You have reviewed all four representations. Now connect structure to function.'
			};
		}
	}

	function chooseAnswer(id: string) {
		if (!reviewDone || complete) return;
		answer = id;
		if (id === 'context') {
			complete = true;
			message = {
				tone: 'good',
				text: 'Correct. Structure is closely related to function, but the relationship depends on folding, modifications, partners, localisation and the cellular environment.'
			};
			if (!notified) {
				notified = true;
				timer = setTimeout(() => oncomplete({ hintsUsed, mistakes }), 950);
			}
		} else {
			mistakes += 1;
			message = {
				tone: 'bad',
				text: 'That statement overstates or ignores part of the relationship. Sequence matters, but it does not fully determine function on its own.'
			};
		}
	}

	function revealHint() {
		hintsUsed += 1;
		hint =
			'Start with primary structure (the sequence), then secondary (local patterns), tertiary (one folded chain) and quaternary (multiple chains).';
	}

	onDestroy(() => {
		if (timer) clearTimeout(timer);
		if (wrongTimer) clearTimeout(wrongTimer);
	});
</script>

<LabScaffold
	{lesson}
	{stepIndex}
	sceneKind="protein"
	{sceneState}
	{hintsUsed}
	{mistakes}
	{hint}
	{message}
	onhint={revealHint}
>
	<section class="panel rounded-xl p-4 sm:p-5" data-testid="lesson-protein-workbench">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<FoldVertical size={15} class="text-amber" />
					<p class="micro-label">Folding bench</p>
				</div>
				<p class="mt-2 text-[13px] leading-relaxed text-lab-muted">
					Order the four levels of protein structure. Begin at the smallest scale and move outward.
				</p>
			</div>
			<Badge variant={placed.length === 4 ? 'good' : 'neutral'}>{placed.length}/4 placed</Badge>
		</div>

		<div class="mt-5 grid gap-2 sm:grid-cols-2">
			{#each CARD_ORDER as id}
				{@const definition =
					PROTEIN_STRUCTURE_LEVELS.find((entry) => entry.id === id) ?? PROTEIN_STRUCTURE_LEVELS[0]}
				{@const isPlaced = placed.includes(id)}
				{@const isWrong = wrongLevel === id}
				<button
					class={cn(
						'rounded-lg border p-3.5 text-left transition',
						isPlaced
							? 'border-good/30 bg-good/[0.05]'
							: isWrong
								? 'border-bad/50 bg-bad/[0.06]'
								: 'border-lab-line bg-white/[0.015] hover:border-accent/30 hover:bg-white/[0.03]'
					)}
					onclick={() => place(id)}
					disabled={isPlaced || complete || placed.length >= 4}
					data-testid={`structure-level-${id}`}
				>
					<div class="flex items-center justify-between gap-2">
						<span class="font-mono text-[10px] tracking-wider text-lab-faint uppercase"
							>{definition.short}</span
						>
						{#if isPlaced}<Check size={14} class="text-good" />{:else}<span
								class="grid size-5 place-items-center rounded-full border border-lab-line font-mono text-[9px] text-lab-faint"
								>{placed.length + 1}</span
							>{/if}
					</div>
					<p class="mt-2 text-sm font-medium text-lab-text">{definition.name}</p>
					<p class="mt-1 text-[11px] leading-relaxed text-lab-muted">{definition.description}</p>
				</button>
			{/each}
		</div>

		{#if placed.length === 4}
			<div class="mt-4 rounded-lg border border-lab-line bg-black/20 p-3.5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<Layers size={14} class="text-accent" />
						<p class="text-[12px] text-lab-text">Review each representation</p>
					</div>
					<span class="font-mono text-[10px] text-lab-faint">{explored.length}/4 inspected</span>
				</div>
				<div class="mt-2.5 flex flex-wrap gap-1.5">
					{#each PROTEIN_STRUCTURE_LEVELS as definition}
						<button
							class={cn(
								'rounded-md border px-2.5 py-1.5 font-mono text-[10px] tracking-wider uppercase transition',
								level === definition.id
									? 'border-accent/40 bg-accent/10 text-accent'
									: explored.includes(definition.id)
										? 'border-good/30 bg-good/[0.04] text-good'
										: 'border-lab-line text-lab-muted hover:text-lab-text'
							)}
							onclick={() => explore(definition.id)}
							data-testid={`explore-${definition.id}`}
						>
							{definition.short}
						</button>
					{/each}
				</div>
				{#if reviewDone}
					<div
						class="mt-3 flex items-center gap-2 border-t border-lab-line/60 pt-3 text-[11px] text-good"
					>
						<Compass size={13} /> All four representations reviewed.
					</div>
				{/if}
			</div>
		{/if}

		{#if reviewDone}
			<div
				class="mt-4 rounded-lg border border-violet/25 bg-violet/[0.04] p-4"
				data-testid="function-question"
			>
				<div class="flex items-center gap-2">
					<Sparkles size={14} class="text-violet" />
					<p class="text-sm font-medium text-lab-text">Connect shape to function</p>
				</div>
				<p class="mt-1.5 text-[12px] leading-relaxed text-lab-muted">
					Which statement best describes the relationship between protein structure and function?
				</p>
				<div class="mt-3 space-y-2">
					{#each FUNCTION_OPTIONS as option}
						<button
							class={cn(
								'flex w-full items-start gap-2 rounded-md border p-2.5 text-left text-[12px] leading-relaxed transition',
								answer === option.id
									? option.id === 'context'
										? 'border-good/40 bg-good/[0.06] text-good'
										: 'border-bad/40 bg-bad/[0.06] text-bad'
									: 'border-lab-line text-lab-muted hover:border-violet/30 hover:text-lab-text'
							)}
							onclick={() => chooseAnswer(option.id)}
							disabled={complete}
							data-testid={`function-${option.id}`}
						>
							<span
								class="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-current font-mono text-[8px]"
							>
								{String.fromCharCode(65 + FUNCTION_OPTIONS.indexOf(option))}
							</span>
							{option.text}
						</button>
					{/each}
				</div>
			</div>
		{/if}

		{#if complete}
			<div
				class="mt-4 flex items-center gap-2 rounded-lg border border-good/30 bg-good/[0.06] px-3.5 py-3 text-[12px] text-good"
			>
				<Check size={14} /> Sequence → structure → function, with cellular context.
			</div>
		{/if}

		<div class="mt-4 flex items-start gap-2 rounded-lg border border-amber/15 bg-amber/[0.02] p-3">
			<ArrowRight size={13} class="mt-0.5 shrink-0 text-amber" />
			<p class="text-[11px] leading-relaxed text-lab-faint">{PROTEIN_MODEL_NOTE}</p>
		</div>
	</section>
</LabScaffold>
