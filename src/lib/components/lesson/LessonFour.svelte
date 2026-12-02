<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		ArrowRight,
		Check,
		FlaskConical,
		Play,
		RotateCcw,
		ShieldAlert,
		Sparkles,
		X
	} from '@lucide/svelte';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import { splitCodons } from '$lib/game-engine/genetics/codons';
	import { getAminoAcid, type AminoAcidCode } from '$lib/game-engine/amino-acids/amino-acids';
	import { translateExample } from '$lib/game-engine/translation/translation';
	import { ALL_CODONS, lookupCodon } from '$lib/game-engine/translation/genetic-code';
	import {
		buildTrnaChoices,
		trnaMatchesCodon,
		TRNA_MODEL_NOTE,
		type TrnaSpec
	} from '$lib/game-engine/translation/trna';
	import type { TranslationPhase } from '$lib/three/scenes/types';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import LabScaffold from './LabScaffold.svelte';
	import { cn } from '$lib/utils';

	let { oncomplete }: { oncomplete: (stats: { hintsUsed: number; mistakes: number }) => void } =
		$props();

	const lesson = getLesson(4);
	const MRNA = 'AUGGGCUUUUAA';
	const CODON_LIST = splitCodons(MRNA);
	const RESULT = translateExample(MRNA);
	const SENSE_CODONS = RESULT.steps.filter((step) => !step.isStop).map((step) => step.codon);
	const STOP_CODON = RESULT.stopCodon ?? 'UAA';

	let loaded = $state(false);
	let codonIndex = $state(0);
	let phase = $state<TranslationPhase>('load');
	let selectedTrna = $state<TrnaSpec | null>(null);
	let choices = $state<TrnaSpec[]>([]);
	let chain = $state<string[]>([]);
	let terminated = $state(false);
	let errorNonce = $state(0);
	let hintsUsed = $state(0);
	let mistakes = $state(0);
	let hint = $state<string | null>(null);
	let message = $state<{ tone: 'good' | 'bad' | 'info'; text: string } | null>({
		tone: 'info',
		text: 'Load the mRNA into the ribosome, then staff the A site with the correct aminoacyl-tRNA.'
	});
	let notified = false;
	let timer: ReturnType<typeof setTimeout> | null = null;

	const currentCodon = $derived(CODON_LIST[codonIndex] ?? STOP_CODON);
	const currentEntry = $derived(lookupCodon(currentCodon));
	const atStop = $derived(codonIndex >= SENSE_CODONS.length);
	const stepIndex = $derived(!loaded ? 0 : !terminated ? 1 : 2);
	const sceneState = $derived({
		mrna: MRNA,
		codonIndex,
		phase,
		selectedTrna: selectedTrna
			? { anticodon: selectedTrna.anticodon, aminoAcid: selectedTrna.aminoAcid }
			: null,
		chain,
		terminated,
		errorNonce
	});

	function refreshChoices() {
		selectedTrna = null;
		choices = atStop ? [] : buildTrnaChoices(currentCodon, ALL_CODONS, 4);
	}

	function loadMrna() {
		loaded = true;
		codonIndex = 0;
		chain = [];
		terminated = false;
		phase = 'select';
		message = {
			tone: 'good',
			text: 'mRNA loaded. AUG is positioned in the A site — the start codon is recognised.'
		};
		refreshChoices();
	}

	function pickTrna(choice: TrnaSpec) {
		if (phase !== 'select' || terminated) return;
		selectedTrna = choice;
		message = {
			tone: 'info',
			text: `Selected tRNA with anticodon 3′-${choice.anticodon}-5′ carrying ${getAminoAcid(choice.aminoAcid!).name}. Check it against ${currentCodon}.`
		};
	}

	function dock() {
		if (phase !== 'select' || !selectedTrna || terminated) return;
		if (trnaMatchesCodon(selectedTrna.anticodon, currentCodon)) {
			phase = 'dock';
			message = {
				tone: 'good',
				text: `Anticodon 3′-${selectedTrna.anticodon}-5′ is complementary to codon 5′-${currentCodon}-3′. The tRNA is docked in the A site.`
			};
		} else {
			mistakes += 1;
			errorNonce += 1;
			message = {
				tone: 'bad',
				text: `That anticodon does not pair with ${currentCodon}. The codon and anticodon must be antiparallel and complementary.`
			};
		}
	}

	function bond() {
		if (phase !== 'dock' || !selectedTrna) return;
		phase = 'bond';
		chain = [...chain, selectedTrna.aminoAcid as string];
		message = {
			tone: 'good',
			text: `Peptide bond formed. The chain now contains ${chain.length} amino acid${chain.length === 1 ? '' : 's'}.`
		};
	}

	function translocate() {
		if (phase !== 'bond') return;
		phase = 'translocate';
		codonIndex = Math.min(codonIndex + 1, SENSE_CODONS.length);
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => {
			phase = 'select';
			selectedTrna = null;
			if (codonIndex >= SENSE_CODONS.length) {
				message = {
					tone: 'info',
					text: `Stop codon ${STOP_CODON} is now in the A site. No tRNA has an anticodon for a stop codon — use a release factor.`
				};
				choices = [];
			} else {
				message = {
					tone: 'info',
					text: `Ribosome translocated. ${currentCodon} is in the A site; choose the next aminoacyl-tRNA.`
				};
				refreshChoices();
			}
		}, 520);
	}

	function terminate() {
		if (!atStop || phase !== 'select' || terminated) return;
		terminated = true;
		phase = 'terminate';
		message = {
			tone: 'good',
			text: `Release factor recognised ${STOP_CODON}. The polypeptide Met–Gly–Phe was released, and translation is complete.`
		};
		if (!notified) {
			notified = true;
			timer = setTimeout(() => oncomplete({ hintsUsed, mistakes }), 1000);
		}
	}

	function tryTrnaAtStop() {
		mistakes += 1;
		errorNonce += 1;
		message = {
			tone: 'bad',
			text: `${STOP_CODON} is not read by a tRNA. Stop codons are recognised by a release factor instead.`
		};
	}

	function reset() {
		if (timer) clearTimeout(timer);
		loaded = false;
		codonIndex = 0;
		phase = 'load';
		selectedTrna = null;
		choices = [];
		chain = [];
		terminated = false;
		errorNonce = 0;
		notified = false;
		message = { tone: 'info', text: 'Ribosome reset. Load the mRNA to begin again.' };
	}

	function revealHint() {
		hintsUsed += 1;
		hint = atStop
			? 'A stop codon is not decoded by a tRNA. Recruit the release factor instead.'
			: `The anticodon is complementary and antiparallel to the codon. For 5′-${currentCodon}-3′, find the tRNA whose anticodon is 3′-${currentCodon
					.split('')
					.map((base) => ({ A: 'U', U: 'A', C: 'G', G: 'C' })[base] ?? '?')
					.join('')}-5′.`;
	}

	onDestroy(() => {
		if (timer) clearTimeout(timer);
	});
</script>

<LabScaffold
	{lesson}
	{stepIndex}
	sceneKind="ribosome"
	{sceneState}
	{hintsUsed}
	{mistakes}
	{hint}
	{message}
	onhint={revealHint}
>
	<section class="panel rounded-xl p-4 sm:p-5" data-testid="lesson-ribosome-workbench">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<FlaskConical size={15} class="text-accent" />
					<p class="micro-label">Ribosome control console</p>
				</div>
				<p class="mt-2 text-[13px] leading-relaxed text-lab-muted">
					You control the A site. Match each codon with a charged tRNA, form the peptide bond, and
					translocate. Terminate correctly at the stop codon.
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<Badge variant="neutral">codon {Math.min(codonIndex + 1, 4)} / 4</Badge>
				<Badge variant={terminated ? 'good' : 'neutral'}>{chain.length} aa delivered</Badge>
			</div>
		</div>

		{#if !loaded}
			<div
				class="mt-5 flex flex-col items-center gap-4 rounded-lg border border-dashed border-lab-line p-6 text-center"
			>
				<span
					class="grid size-12 place-items-center rounded-full border border-accent/30 bg-accent/10 text-accent"
				>
					<Play size={20} />
				</span>
				<div>
					<p class="text-sm font-medium text-lab-text">Load the messenger RNA</p>
					<p class="mt-1 max-w-md text-[12px] leading-relaxed text-lab-muted">
						The 12-nucleotide mRNA carries the reading frame AUG · GGC · UUU · UAA. Position it in
						the small subunit to expose the first codon in the A site.
					</p>
				</div>
				<Button onclick={loadMrna} data-testid="load-mrna"><Play size={14} /> Load mRNA</Button>
			</div>
		{:else if !terminated}
			<div class="mt-5">
				<!-- A-site readout -->
				<div class="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
					<div class="rounded-lg border border-accent/25 bg-accent/[0.045] p-4">
						<p class="micro-label text-accent">A site codon</p>
						<div class="mt-2 flex gap-1.5">
							{#each currentCodon.split('') as base}
								<span
									class="grid size-9 place-items-center rounded-md border border-rose/30 bg-rose/10 font-mono text-sm text-rose"
									>{base}</span
								>
							{/each}
						</div>
						<p class="mt-2 text-[11px] text-lab-muted">
							{currentCodon} · {atStop
								? 'stop signal — no amino acid'
								: currentEntry?.aminoAcid
									? getAminoAcid(currentEntry.aminoAcid).name
									: ''}
						</p>
					</div>
					<ArrowRight size={18} class="mx-auto hidden text-lab-faint sm:block" />
					<div class="rounded-lg border border-lab-line bg-white/[0.02] p-4">
						<p class="micro-label">Peptide chain</p>
						<div class="mt-2 flex min-h-9 flex-wrap items-center gap-1.5">
							{#if chain.length === 0}
								<span class="text-[11px] text-lab-faint">No peptide bonds yet</span>
							{:else}
								{#each chain as code, index}
									{@const amino = getAminoAcid(code as AminoAcidCode)}
									<span
										class="inline-flex items-center gap-1 rounded-md border border-amber/25 bg-amber/10 px-2 py-1 font-mono text-[10px] text-amber"
									>
										{index > 0 ? '–' : ''}{amino.threeLetter}
									</span>
								{/each}
							{/if}
						</div>
					</div>
				</div>

				{#if atStop}
					<div
						class="mt-4 rounded-lg border border-rose/30 bg-rose/[0.05] p-4"
						data-testid="stop-codon-panel"
					>
						<div class="flex items-center gap-2 text-rose">
							<ShieldAlert size={15} />
							<p class="text-sm font-medium">Stop codon in the A site</p>
						</div>
						<p class="mt-1.5 text-[12px] leading-relaxed text-lab-muted">
							{STOP_CODON} does not specify an amino acid. A release factor — not a tRNA — recognises
							it. How will you release the finished polypeptide?
						</p>
						<div class="mt-3 flex flex-wrap gap-2">
							<Button size="sm" onclick={terminate} data-testid="release-factor">
								<Check size={13} /> Use release factor
							</Button>
							<Button
								variant="danger"
								size="sm"
								onclick={tryTrnaAtStop}
								data-testid="try-trna-stop"
							>
								<X size={13} /> Try another tRNA
							</Button>
						</div>
					</div>
				{:else}
					<div class="mt-4">
						<div class="flex items-center justify-between">
							<p class="micro-label">Aminoacyl-tRNA tray · select one</p>
							<span class="font-mono text-[10px] text-lab-faint">anticodon written 3′ → 5′</span>
						</div>
						<div class="mt-2 grid gap-2 sm:grid-cols-2">
							{#each choices as choice}
								<button
									class={cn(
										'flex items-center gap-3 rounded-lg border p-3 text-left transition',
										selectedTrna?.anticodon === choice.anticodon
											? 'border-accent/50 bg-accent/[0.07]'
											: 'border-lab-line bg-white/[0.015] hover:border-accent/25'
									)}
									onclick={() => pickTrna(choice)}
									data-testid={`trna-${choice.anticodon}`}
									aria-pressed={selectedTrna?.anticodon === choice.anticodon}
								>
									<span
										class="grid size-8 shrink-0 place-items-center rounded-md border border-sky/30 bg-sky/10 font-mono text-[10px] text-sky"
										>tRNA</span
									>
									<div class="min-w-0">
										<p class="font-mono text-xs text-lab-text">{choice.formatted}</p>
										<p class="mt-0.5 text-[10px] text-lab-muted">
											{choice.aminoAcid ? getAminoAcid(choice.aminoAcid).threeLetter : ''} · {choice.aminoAcid
												? getAminoAcid(choice.aminoAcid).name
												: ''}
										</p>
									</div>
									{#if selectedTrna?.anticodon === choice.anticodon}
										<Check size={14} class="ml-auto shrink-0 text-accent" />
									{/if}
								</button>
							{/each}
						</div>
					</div>

					<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-lab-line/70 pt-4">
						{#if phase === 'select'}
							<Button onclick={dock} disabled={!selectedTrna} data-testid="dock-trna">
								<ArrowRight size={14} /> Dock in A site
							</Button>
							<span class="text-[11px] text-lab-faint">Choose a tRNA first.</span>
						{:else if phase === 'dock'}
							<Button onclick={bond} data-testid="form-bond">
								<Sparkles size={14} /> Form peptide bond
							</Button>
						{:else if phase === 'bond'}
							<Button onclick={translocate} data-testid="translocate">
								<ArrowRight size={14} /> Translocate ribosome
							</Button>
						{:else}
							<span class="font-mono text-[10px] tracking-wider text-lab-faint uppercase"
								>Translocating…</span
							>
						{/if}
						<Button variant="ghost" size="sm" class="ml-auto" onclick={reset}>
							<RotateCcw size={13} /> Reset
						</Button>
					</div>
				{/if}
			</div>
		{:else}
			<div
				class="mt-5 rounded-lg border border-good/30 bg-good/[0.06] p-5"
				data-testid="translation-complete"
			>
				<div class="flex items-center gap-2 text-good">
					<Check size={16} />
					<p class="text-sm font-medium">Polypeptide released</p>
				</div>
				<p class="mt-2 text-[12px] leading-relaxed text-lab-muted">
					The ribosome read AUG → GGC → UUU and stopped at {STOP_CODON}. The resulting peptide is
					<span class="font-mono text-lab-text">Met–Gly–Phe</span>. Stop codons are not amino acids.
				</p>
			</div>
		{/if}

		<div class="mt-5 rounded-lg border border-amber/20 bg-amber/[0.03] p-3.5">
			<p class="font-mono text-[9px] tracking-[0.16em] text-amber uppercase">
				Model simplification
			</p>
			<p class="mt-1.5 text-[11px] leading-relaxed text-lab-faint">
				{TRNA_MODEL_NOTE} In this model the first tRNA is shown entering the A site; real initiation places
				the initiator tRNA in the P site.
			</p>
		</div>
	</section>
</LabScaffold>
