<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Binary, Check, Table2, Sparkles, Plus } from '@lucide/svelte';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import { splitCodons } from '$lib/game-engine/genetics/codons';
	import {
		AMINO_ACIDS,
		AMINO_ACID_BY_CODE,
		getAminoAcid,
		type AminoAcidCode
	} from '$lib/game-engine/amino-acids/amino-acids';
	import {
		codonMeaning,
		geneticCodeTable,
		lookupCodon
	} from '$lib/game-engine/translation/genetic-code';
	import { Badge } from '$lib/components/ui/badge';
	import LabScaffold from './LabScaffold.svelte';
	import { cn } from '$lib/utils';

	let { oncomplete }: { oncomplete: (stats: { hintsUsed: number; mistakes: number }) => void } =
		$props();

	const lesson = getLesson(3);
	const MRNA = 'AUGGGCUUUUAA';
	const CODONS = splitCodons(MRNA);
	const REQUIRED_BOUNDARIES = [3, 6, 9];
	const TABLE = geneticCodeTable();

	let boundaries = $state<number[]>([]);
	let assignments = $state<Record<string, string>>({});
	let selectedCodon = $state<string | null>('AUG');
	let hintsUsed = $state(0);
	let mistakes = $state(0);
	let hint = $state<string | null>(null);
	let synonymChoice = $state<string | null>(null);
	let complete = $state(false);
	let notified = false;
	let completeTimer: ReturnType<typeof setTimeout> | null = null;
	let message = $state<{ tone: 'good' | 'bad' | 'info'; text: string } | null>({
		tone: 'info',
		text: 'First find the reading frame: every codon is exactly three nucleotides.'
	});

	const grouped = $derived(REQUIRED_BOUNDARIES.every((value) => boundaries.includes(value)));
	const decodingCorrect = $derived(
		CODONS.every((codon) => {
			const expected = codon === 'UAA' ? 'STOP' : lookupCodon(codon)?.aminoAcid;
			return assignments[codon] === expected;
		})
	);
	const decodedCount = $derived(CODONS.filter((codon) => Boolean(assignments[codon])).length);
	const stepIndex = $derived(!grouped ? 0 : !decodingCorrect ? 1 : 2);
	const sceneState = $derived({
		mrna: MRNA,
		boundaries,
		assignments,
		selectedCodon,
		grouped
	});

	function addBoundary(boundary: number) {
		if (grouped || complete) return;
		if (boundary % 3 !== 0) {
			mistakes += 1;
			message = {
				tone: 'bad',
				text: `A divider after position ${boundary} does not create a triplet. Codons are three nucleotides long.`
			};
			return;
		}
		if (!boundaries.includes(boundary)) {
			boundaries = [...boundaries, boundary].sort((a, b) => a - b);
			message = {
				tone: 'info',
				text: `Divider placed after nucleotide ${boundary}. ${boundaries.length} of 3 dividers placed.`
			};
		}
		if (REQUIRED_BOUNDARIES.every((value) => boundaries.includes(value))) {
			message = {
				tone: 'good',
				text: 'Reading frame found. You now have four codons: AUG, GGC, UUU and UAA.'
			};
		}
	}

	function assign(codon: string, value: string) {
		if (!grouped || complete) return;
		assignments = { ...assignments, [codon]: value };
		selectedCodon = codon;
		const expected = codon === 'UAA' ? 'STOP' : lookupCodon(codon)?.aminoAcid;
		if (value !== expected) {
			mistakes += 1;
			message = {
				tone: 'bad',
				text: `${codon} does not mean ${value === 'STOP' ? 'STOP' : (AMINO_ACID_BY_CODE[value as AminoAcidCode]?.name ?? value)}. Consult the standard genetic code table.`
			};
			return;
		}
		if (
			CODONS.every((entry) => {
				const target = entry === 'UAA' ? 'STOP' : lookupCodon(entry)?.aminoAcid;
				return assignments[entry] === target;
			})
		) {
			message = {
				tone: 'good',
				text: 'All four codons decoded correctly. One more step: the code is degenerate.'
			};
		} else {
			message = {
				tone: 'info',
				text: `${codon} means ${expected === 'STOP' ? 'STOP (no amino acid)' : AMINO_ACID_BY_CODE[expected as AminoAcidCode].name}. Keep decoding.`
			};
		}
	}

	function chooseSynonym(codon: string) {
		if (!decodingCorrect || complete) return;
		synonymChoice = codon;
		const entry = lookupCodon(codon);
		if (entry?.aminoAcid === 'G') {
			complete = true;
			message = {
				tone: 'good',
				text: `${codon} also specifies glycine. GGU, GGC, GGA and GGG are synonymous codons — the code is degenerate.`
			};
			if (!notified) {
				notified = true;
				completeTimer = setTimeout(() => oncomplete({ hintsUsed, mistakes }), 950);
			}
		} else {
			mistakes += 1;
			message = {
				tone: 'bad',
				text: `${codon} does not specify glycine. Look at the four glycine codons in the table.`
			};
		}
	}

	function revealHint() {
		hintsUsed += 1;
		hint =
			'Insert dividers after nucleotides 3, 6 and 9. Then use the standard genetic code: AUG → Met, GGC → Gly, UUU → Phe, UAA → STOP.';
	}

	onDestroy(() => {
		if (completeTimer) clearTimeout(completeTimer);
	});
</script>

<LabScaffold
	{lesson}
	{stepIndex}
	sceneKind="codons"
	{sceneState}
	{hintsUsed}
	{mistakes}
	{hint}
	{message}
	onhint={revealHint}
>
	<section class="panel rounded-xl p-4 sm:p-5" data-testid="lesson-codon-workbench">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<Binary size={15} class="text-sky" />
					<p class="micro-label">Codon bench</p>
				</div>
				<p class="mt-2 text-[13px] leading-relaxed text-lab-muted">
					Divide the mRNA into codons, then decode each codon with the standard genetic code. A
					codon is an instruction — not an amino acid.
				</p>
			</div>
			<div class="flex gap-2">
				<Badge variant={grouped ? 'good' : 'neutral'}>{boundaries.length}/3 dividers</Badge>
				<Badge variant={decodingCorrect ? 'good' : 'neutral'}>{decodedCount}/4 decoded</Badge>
			</div>
		</div>

		<!-- mRNA with boundary controls -->
		<div class="mt-5 overflow-x-auto rounded-lg border border-lab-line/70 bg-black/20 p-4">
			<div class="flex min-w-max items-center justify-center gap-0.5">
				{#each MRNA.split('') as base, index}
					{@const active =
						grouped &&
						selectedCodon === MRNA.slice(Math.floor(index / 3) * 3, Math.floor(index / 3) * 3 + 3)}
					<button
						class={cn(
							'grid size-8 place-items-center rounded-md border font-mono text-xs transition',
							active
								? 'border-accent/50 bg-accent/15 text-accent'
								: 'border-lab-line bg-white/[0.02] text-rose'
						)}
						onclick={() =>
							(selectedCodon = MRNA.slice(
								Math.floor(index / 3) * 3,
								Math.floor(index / 3) * 3 + 3
							))}
						aria-label={`mRNA nucleotide ${base} at position ${index + 1}`}
					>
						{base}
					</button>
					{#if index < MRNA.length - 1}
						<button
							class={cn(
								'grid h-8 w-4 shrink-0 place-items-center rounded transition',
								boundaries.includes(index + 1)
									? 'text-accent'
									: 'text-lab-faint/50 hover:bg-white/[0.05] hover:text-lab-muted'
							)}
							onclick={() => addBoundary(index + 1)}
							disabled={grouped}
							aria-label={`Place divider after nucleotide ${index + 1}`}
							data-testid={`boundary-${index + 1}`}
							title="Place a codon divider"
						>
							{#if boundaries.includes(index + 1)}
								<span class="h-6 w-px bg-accent"></span>
							{:else}
								<Plus size={10} />
							{/if}
						</button>
					{/if}
				{/each}
			</div>
			<div
				class="mt-2 flex items-center justify-between font-mono text-[9px] tracking-wider text-lab-faint uppercase"
			>
				<span>5′</span>
				<span
					>{grouped
						? 'reading frame: AUG · GGC · UUU · UAA'
						: 'place dividers every three nucleotides'}</span
				>
				<span>3′</span>
			</div>
		</div>

		{#if grouped}
			<div class="mt-4 grid gap-2 sm:grid-cols-2" data-testid="codon-cards">
				{#each CODONS as codon}
					{@const entry = lookupCodon(codon)}
					{@const expected = entry?.isStop ? 'STOP' : (entry?.aminoAcid ?? '')}
					<div
						class={cn(
							'rounded-lg border p-3 transition',
							selectedCodon === codon
								? 'border-accent/35 bg-accent/[0.04]'
								: 'border-lab-line bg-white/[0.015]'
						)}
						role="group"
						aria-label={`Codon ${codon}`}
					>
						<button class="text-left" onclick={() => (selectedCodon = codon)}>
							<p class="font-mono text-sm text-lab-text">{codon}</p>
							<p class="mt-0.5 text-[10px] text-lab-faint">{codonMeaning(codon)}</p>
						</button>
						<label class="mt-2 block">
							<span class="sr-only">Meaning of codon {codon}</span>
							<select
								class="w-full rounded-md border border-lab-line bg-black/30 px-2.5 py-1.5 text-xs text-lab-text outline-none focus:border-accent/50"
								value={assignments[codon] ?? ''}
								onchange={(event) => assign(codon, event.currentTarget.value)}
								disabled={complete}
								data-testid={`codon-select-${codon}`}
							>
								<option value="">Select meaning…</option>
								{#each AMINO_ACIDS as amino}
									<option value={amino.code}>{amino.threeLetter} — {amino.name}</option>
								{/each}
								<option value="STOP">STOP — release signal</option>
							</select>
						</label>
						{#if assignments[codon]}
							<p
								class={cn(
									'mt-2 flex items-center gap-1 font-mono text-[10px]',
									assignments[codon] === expected ? 'text-good' : 'text-bad'
								)}
							>
								{#if assignments[codon] === expected}<Check size={10} />{/if}
								{assignments[codon] === expected ? 'decoded correctly' : 'not correct yet'}
							</p>
						{/if}
					</div>
				{/each}
			</div>
		{/if}

		{#if decodingCorrect && !complete}
			<div
				class="mt-4 rounded-lg border border-violet/25 bg-violet/[0.05] p-4"
				data-testid="synonym-step"
			>
				<div class="flex items-center gap-2">
					<Sparkles size={14} class="text-violet" />
					<p class="text-sm font-medium text-lab-text">The code is degenerate</p>
				</div>
				<p class="mt-1.5 text-[12px] leading-relaxed text-lab-muted">
					GGC specifies glycine. Choose another codon that also specifies glycine.
				</p>
				<div class="mt-3 flex flex-wrap gap-2">
					{#each ['GGU', 'UUU', 'GGA', 'GGG'] as codon}
						<button
							class={cn(
								'rounded-md border px-3 py-1.5 font-mono text-xs transition',
								synonymChoice === codon
									? 'border-violet/50 bg-violet/15 text-violet'
									: 'border-lab-line text-lab-muted hover:border-violet/30 hover:text-lab-text'
							)}
							onclick={() => chooseSynonym(codon)}
							data-testid={`synonym-${codon}`}
						>
							{codon}
						</button>
					{/each}
				</div>
			</div>
		{/if}

		{#if complete}
			<div
				class="mt-4 flex items-center gap-2 rounded-lg border border-good/30 bg-good/[0.06] px-3.5 py-3 text-[12px] text-good"
			>
				<Check size={14} /> All codons decoded and a synonymous codon identified. The instruction set
				is complete.
			</div>
		{/if}

		<details class="group mt-5 rounded-lg border border-lab-line/70 bg-white/[0.015]">
			<summary
				class="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-xs text-lab-muted"
			>
				<Table2 size={14} class="text-lab-faint" />
				Standard genetic code · 64 codons
				<span class="ml-auto font-mono text-[10px] text-lab-faint group-open:rotate-180">⌄</span>
			</summary>
			<div class="overflow-x-auto border-t border-lab-line/70 p-3">
				<table class="w-full min-w-[560px] border-collapse text-center font-mono text-[10px]">
					<thead>
						<tr>
							<th class="p-1 text-lab-faint">1st ↓ / 2nd →</th>
							{#each ['U', 'C', 'A', 'G'] as second}
								<th class="p-1 text-lab-faint">{second}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each TABLE as row}
							<tr>
								<th class="p-1 text-lab-muted">{row.firstBase}</th>
								{#each row.columns as column}
									<td class="p-1 align-top">
										{#each column.entries as entry}
											<span class="mb-0.5 block rounded border border-lab-line/60 px-1 py-0.5">
												<span class={entry.isStop ? 'text-rose' : 'text-lab-text'}
													>{entry.codon}</span
												>
												<span class="ml-1 text-lab-faint"
													>{entry.isStop
														? 'STOP'
														: entry.aminoAcid
															? getAminoAcid(entry.aminoAcid).threeLetter
															: ''}</span
												>
											</span>
										{/each}
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</details>
	</section>
</LabScaffold>
