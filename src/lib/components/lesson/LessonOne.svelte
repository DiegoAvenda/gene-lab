<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Check, Eraser, Dna, ArrowRight } from '@lucide/svelte';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import { complementDnaSequence } from '$lib/game-engine/genetics/dna';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import LabScaffold from './LabScaffold.svelte';
	import { cn } from '$lib/utils';

	let { oncomplete }: { oncomplete: (stats: { hintsUsed: number; mistakes: number }) => void } =
		$props();

	const lesson = getLesson(1);
	const TEMPLATE = 'TACCCGAA';
	const EXPECTED = complementDnaSequence(TEMPLATE).split('');

	let partner = $state<(string | null)[]>(Array(TEMPLATE.length).fill(null));
	let selected = $state(0);
	let hintsUsed = $state(0);
	let mistakes = $state(0);
	let hint = $state<string | null>(null);
	let message = $state<{ tone: 'good' | 'bad' | 'info'; text: string } | null>({
		tone: 'info',
		text: 'Select a position on the partner strand, then choose a base from the palette.'
	});
	let errorIndex = $state<number | null>(null);
	let notified = false;
	let errorTimer: ReturnType<typeof setTimeout> | null = null;

	const filled = $derived(partner.filter(Boolean).length);
	const allFilled = $derived(filled === TEMPLATE.length);
	const complete = $derived(allFilled && partner.every((base, index) => base === EXPECTED[index]));
	const stepIndex = $derived(complete ? 2 : filled > 0 ? 1 : 0);
	const sceneState = $derived({
		template: TEMPLATE,
		partner,
		target: EXPECTED.join(''),
		complete,
		errorIndex
	});

	function choose(base: string) {
		if (complete) return;
		partner[selected] = base;
		if (base !== EXPECTED[selected]) {
			mistakes += 1;
			errorIndex = selected;
			message = {
				tone: 'bad',
				text: `${base} does not pair with ${TEMPLATE[selected]} at position ${selected + 1}. Check the pairing rule.`
			};
			if (errorTimer) clearTimeout(errorTimer);
			errorTimer = setTimeout(() => (errorIndex = null), 1000);
		} else {
			errorIndex = null;
			message = {
				tone: 'good',
				text: `${TEMPLATE[selected]} pairs with ${base}. ${filled + 1} of ${TEMPLATE.length} positions paired.`
			};
			const next = partner.findIndex((value, index) => index > selected && !value);
			if (next !== -1) selected = next;
		}
		partner = [...partner];

		if (partner.every((value, index) => value === EXPECTED[index]) && !notified) {
			notified = true;
			message = {
				tone: 'good',
				text: 'Every base is correctly paired. The strands twist into a double helix — the module has recorded your completion.'
			};
			setTimeout(() => oncomplete({ hintsUsed, mistakes }), 900);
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
			'Pair each template base with its complement: A with T, and C with G. The first template base is T, so position 1 needs A.';
	}

	onDestroy(() => {
		if (errorTimer) clearTimeout(errorTimer);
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
>
	<section class="panel rounded-xl p-4 sm:p-5" data-testid="lesson-dna-workbench">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<Dna size={15} class="text-accent" />
					<p class="micro-label">Base pairing bench</p>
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
							onclick={() => (selected = index)}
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
			<span>A pairs with T</span>
			<span>C pairs with G</span>
			<span>Strands are antiparallel</span>
		</div>
	</section>
</LabScaffold>
