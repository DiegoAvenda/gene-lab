<script lang="ts">
	import { onDestroy } from 'svelte';
	import { ArrowRight, Check, Eraser, Mail, Sparkles } from '@lucide/svelte';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import { normalizeSequence } from '$lib/game-engine/genetics/dna';
	import { codingStrandFromTemplate, transcribeDnaTemplate } from '$lib/game-engine/genetics/rna';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import LabScaffold from './LabScaffold.svelte';
	import { cn } from '$lib/utils';

	let { oncomplete }: { oncomplete: (stats: { hintsUsed: number; mistakes: number }) => void } =
		$props();

	const lesson = getLesson(2);
	const TEMPLATE = normalizeSequence('TAC CCG AAA ATT');
	const TARGET = transcribeDnaTemplate(TEMPLATE);
	const CODING = codingStrandFromTemplate(TEMPLATE);

	let built = $state<(string | null)[]>(Array(TEMPLATE.length).fill(null));
	let selected = $state(0);
	let released = $state(false);
	let hintsUsed = $state(0);
	let mistakes = $state(0);
	let hint = $state<string | null>(null);
	let message = $state<{ tone: 'good' | 'bad' | 'info'; text: string } | null>({
		tone: 'info',
		text: 'RNA polymerase reads the template and adds complementary mRNA nucleotides. Choose a base, then release the finished transcript.'
	});
	let errorIndex = $state<number | null>(null);
	let notified = false;
	let errorTimer: ReturnType<typeof setTimeout> | null = null;
	let completeTimer: ReturnType<typeof setTimeout> | null = null;

	const filled = $derived(built.filter(Boolean).length);
	const allBuilt = $derived(filled === TARGET.length);
	const correct = $derived(allBuilt && built.every((base, index) => base === TARGET[index]));
	const complete = $derived(released);
	const stepIndex = $derived(complete ? 2 : filled > 0 ? 1 : 0);
	const sceneState = $derived({
		template: TEMPLATE,
		coding: CODING,
		built,
		target: TARGET,
		complete,
		errorIndex
	});

	function choose(base: string) {
		if (released) return;
		built[selected] = base;
		if (base !== TARGET[selected]) {
			mistakes += 1;
			errorIndex = selected;
			message = {
				tone: 'bad',
				text: `${TEMPLATE[selected]} in the template does not pair with ${base} in mRNA. RNA uses U instead of T.`
			};
			if (errorTimer) clearTimeout(errorTimer);
			errorTimer = setTimeout(() => (errorIndex = null), 1000);
		} else {
			errorIndex = null;
			message = {
				tone: 'good',
				text: `${TEMPLATE[selected]} → ${base}. ${filled + 1} of ${TARGET.length} mRNA nucleotides built.`
			};
			const next = built.findIndex((value, index) => index > selected && !value);
			if (next !== -1) selected = next;
		}
		built = [...built];
	}

	function release() {
		if (!correct || released) return;
		released = true;
		message = {
			tone: 'good',
			text: 'The transcript is complete and released from the template. The mRNA is ready for translation.'
		};
		if (!notified) {
			notified = true;
			completeTimer = setTimeout(() => oncomplete({ hintsUsed, mistakes }), 1000);
		}
	}

	function clearStrand() {
		if (released) return;
		built = Array(TEMPLATE.length).fill(null);
		selected = 0;
		errorIndex = null;
		message = {
			tone: 'info',
			text: 'Transcript cleared. Rebuild it from the 3′ end of the template.'
		};
	}

	function revealHint() {
		hintsUsed += 1;
		hint =
			'For transcription, template A becomes U, T becomes A, C becomes G and G becomes C. The first template base is T, so the first mRNA base is A.';
	}

	onDestroy(() => {
		if (errorTimer) clearTimeout(errorTimer);
		if (completeTimer) clearTimeout(completeTimer);
	});
</script>

<LabScaffold
	{lesson}
	{stepIndex}
	sceneKind="transcription"
	{sceneState}
	{hintsUsed}
	{mistakes}
	{hint}
	{message}
	onhint={revealHint}
>
	<section class="panel rounded-xl p-4 sm:p-5" data-testid="lesson-transcription-workbench">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<Mail size={15} class="text-rose" />
					<p class="micro-label">Transcription bench</p>
				</div>
				<p class="mt-2 text-[13px] leading-relaxed text-lab-muted">
					Assemble mRNA from the DNA template. Read the template in the 3′ → 5′ direction and build
					mRNA 5′ → 3′.
				</p>
			</div>
			<Badge variant={correct ? 'good' : 'neutral'}>{filled}/{TARGET.length} built</Badge>
		</div>

		<div class="mt-5 space-y-3 overflow-x-auto pb-1">
			<!-- Template -->
			<div class="flex min-w-max items-center gap-2">
				<span
					class="w-24 shrink-0 text-right font-mono text-[9px] tracking-wider text-amber uppercase"
					>3′ template</span
				>
				<div class="flex gap-1">
					{#each TEMPLATE.split('') as base, index}
						<span
							class="grid size-8 place-items-center rounded-md border border-amber/25 bg-amber/[0.07] font-mono text-xs text-amber"
							title={`Template position ${index + 1}`}
						>
							{base}
						</span>
					{/each}
				</div>
				<span class="font-mono text-[9px] text-lab-faint">5′</span>
			</div>

			<!-- Coding strand -->
			<div class="flex min-w-max items-center gap-2 opacity-60">
				<span
					class="w-24 shrink-0 text-right font-mono text-[9px] tracking-wider text-lab-faint uppercase"
					>5′ coding</span
				>
				<div class="flex gap-1">
					{#each CODING.split('') as base}
						<span
							class="grid size-8 place-items-center rounded-md border border-lab-line bg-white/[0.015] font-mono text-[10px] text-lab-faint"
							>{base}</span
						>
					{/each}
				</div>
				<span class="font-mono text-[9px] text-lab-faint">3′</span>
			</div>

			<div class="flex min-w-max items-center gap-2 border-t border-lab-line/60 pt-3">
				<span
					class="w-24 shrink-0 text-right font-mono text-[9px] tracking-wider text-rose uppercase"
					>5′ mRNA</span
				>
				<div class="flex gap-1">
					{#each TARGET.split('') as _, index}
						<button
							class={cn(
								'nucleotide size-8 text-[11px]',
								selected === index
									? 'ring-2 ring-accent/60 ring-offset-1 ring-offset-lab-panel'
									: '',
								built[index] === null
									? 'border-lab-line bg-white/[0.02] text-lab-faint'
									: built[index] === TARGET[index]
										? 'border-good/40 bg-good/10 text-good'
										: 'border-bad/50 bg-bad/10 text-bad'
							)}
							onclick={() => (selected = index)}
							disabled={released}
							aria-label={`mRNA position ${index + 1}`}
							data-testid={`mrna-slot-${index}`}
						>
							{built[index] ?? '·'}
						</button>
					{/each}
				</div>
				<span class="font-mono text-[9px] text-lab-faint">3′</span>
			</div>
		</div>

		<div
			class="mt-5 flex flex-col gap-4 border-t border-lab-line/70 pt-4 sm:flex-row sm:items-end sm:justify-between"
		>
			<div>
				<p class="micro-label">RNA nucleotide palette</p>
				<div class="mt-2 flex gap-2">
					{#each ['U', 'A', 'G', 'C'] as base}
						<button
							class={cn(
								'nucleotide h-10 w-12 text-sm',
								base === 'A'
									? 'border-base-a/40 bg-base-a/10 text-base-a hover:bg-base-a/20'
									: base === 'U'
										? 'border-base-u/40 bg-base-u/10 text-base-u hover:bg-base-u/20'
										: base === 'C'
											? 'border-base-c/40 bg-base-c/10 text-base-c hover:bg-base-c/20'
											: 'border-base-g/40 bg-base-g/10 text-base-g hover:bg-base-g/20'
							)}
							onclick={() => choose(base)}
							disabled={released}
							data-testid={`rna-palette-${base}`}
						>
							{base}
						</button>
					{/each}
				</div>
			</div>
			<div class="flex flex-wrap items-center gap-2">
				<Button variant="ghost" size="sm" onclick={clearStrand} disabled={released}>
					<Eraser size={13} /> Clear
				</Button>
				<Button
					size="sm"
					onclick={release}
					disabled={!correct || released}
					data-testid="release-mrna"
				>
					{#if released}<Check size={13} /> mRNA released{:else}<Sparkles size={13} /> Release mRNA{/if}
				</Button>
			</div>
		</div>

		{#if correct && !released}
			<div
				class="mt-4 flex items-center justify-between gap-3 rounded-lg border border-good/25 bg-good/[0.05] px-3.5 py-2.5"
			>
				<p class="text-[12px] text-good">
					All 12 nucleotides match the template. Release the transcript to finish.
				</p>
				<ArrowRight size={14} class="shrink-0 text-good" />
			</div>
		{/if}
	</section>
</LabScaffold>
