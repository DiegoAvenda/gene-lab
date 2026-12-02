<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		ArrowRight,
		Atom,
		Check,
		ExternalLink,
		Flag,
		FlaskConical,
		Info,
		Microscope,
		RotateCcw,
		X
	} from '@lucide/svelte';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import {
		FLAGELLIN,
		FLAGELLIN_FACTS,
		FLAGELLUM_COMPONENTS,
		FLAGELLUM_ASSEMBLY_ORDER,
		getFlagellumComponent
	} from '$lib/game-engine/missions/flagellin';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import LabScaffold from './LabScaffold.svelte';
	import { cn } from '$lib/utils';

	let { oncomplete }: { oncomplete: (stats: { hintsUsed: number; mistakes: number }) => void } =
		$props();

	const lesson = getLesson(6);
	const CARD_ORDER = ['motor', 'filament', 'hook', 'export-apparatus'];
	const DISTINGUISH_OPTIONS = [
		{
			id: 'filament-torque',
			text: 'The filament made of flagellin generates torque and rotates the cell.'
		},
		{
			id: 'motor-torque',
			text: 'The rotary motor generates torque; flagellin forms the filament that acts as the propeller.'
		},
		{
			id: 'hook-atp',
			text: 'The hook hydrolyses ATP to power the filament.'
		},
		{
			id: 'export-propeller',
			text: 'The export apparatus is the propeller, and flagellin is the motor.'
		}
	];

	let inspected = $state(false);
	let view = $state<'structure' | 'filament'>('structure');
	let assembled = $state<string[]>([]);
	let selected = $state<string | null>(null);
	let answer = $state<string | null>(null);
	let complete = $state(false);
	let hintsUsed = $state(0);
	let mistakes = $state(0);
	let hint = $state<string | null>(null);
	let message = $state<{ tone: 'good' | 'bad' | 'info'; text: string } | null>({
		tone: 'info',
		text: 'Inspect the experimental FliC backbone first. The structure is real; the assembly schematic is a teaching model.'
	});
	let wrongPick = $state<string | null>(null);
	let notified = false;
	let timer: ReturnType<typeof setTimeout> | null = null;
	let wrongTimer: ReturnType<typeof setTimeout> | null = null;

	const assemblyComplete = $derived(assembled.length === FLAGELLUM_COMPONENTS.length);
	const stepIndex = $derived(!inspected ? 0 : !assemblyComplete ? 1 : 2);
	const sceneState = $derived({ view, assembled, selected, loaded: true });

	function inspect() {
		inspected = true;
		view = 'structure';
		message = {
			tone: 'good',
			text: 'You inspected the PDB 1UCU Cα backbone. Now switch to assembly and build the flagellum in order.'
		};
	}

	function startAssembly() {
		inspected = true;
		view = 'filament';
		message = {
			tone: 'info',
			text: 'Assembly order matters. Place the export apparatus, then the motor, hook and filament.'
		};
	}

	function place(id: string) {
		if (assemblyComplete || complete) return;
		const expected = FLAGELLUM_ASSEMBLY_ORDER[assembled.length];
		selected = id;
		view = 'filament';
		if (id !== expected) {
			mistakes += 1;
			wrongPick = id;
			const component = getFlagellumComponent(id);
			message = {
				tone: 'bad',
				text: `${component.name} cannot be placed yet. Flagellar components are assembled in a specific order — start from the export apparatus.`
			};
			if (wrongTimer) clearTimeout(wrongTimer);
			wrongTimer = setTimeout(() => (wrongPick = null), 900);
			return;
		}
		assembled = [...assembled, id];
		const component = getFlagellumComponent(id);
		message = {
			tone: 'good',
			text: `${component.name} placed — ${component.role.toLowerCase()}. ${assembled.length} of 4 components assembled.`
		};
		if (assembled.length === FLAGELLUM_COMPONENTS.length) {
			message = {
				tone: 'good',
				text: 'Assembly complete. Flagellin is the final structural subunit — the propeller, not the motor. One last distinction remains.'
			};
		}
	}

	function pickFromScene(name: string) {
		if (!FLAGELLUM_COMPONENTS.some((component) => component.id === name)) return;
		selected = name;
		view = 'filament';
		message = {
			tone: 'info',
			text: `${getFlagellumComponent(name).name}: ${getFlagellumComponent(name).role}.`
		};
	}

	function chooseAnswer(id: string) {
		if (!assemblyComplete || complete) return;
		answer = id;
		if (id === 'motor-torque') {
			complete = true;
			message = {
				tone: 'good',
				text: 'Correct. The rotary motor converts the proton motive force into torque. Flagellin polymerises into the filament, the propeller that converts rotation into thrust.'
			};
			if (!notified) {
				notified = true;
				timer = setTimeout(() => oncomplete({ hintsUsed, mistakes }), 1000);
			}
		} else {
			mistakes += 1;
			message = {
				tone: 'bad',
				text: 'That confuses the filament with the motor. FliC is a structural subunit; torque comes from the separate rotary motor.'
			};
		}
	}

	function reset() {
		if (timer) clearTimeout(timer);
		inspected = false;
		view = 'structure';
		assembled = [];
		selected = null;
		answer = null;
		complete = false;
		notified = false;
		message = {
			tone: 'info',
			text: 'Mission reset. Inspect the structure, then rebuild the flagellum.'
		};
	}

	function revealHint() {
		hintsUsed += 1;
		if (!inspected) {
			hint =
				'Rotate the backbone to inspect the experimental Cα model from PDB 1UCU, then mark the structure as inspected.';
		} else if (!assemblyComplete) {
			hint = 'Assembly order: export apparatus → rotary motor → hook → filament (FliC).';
		} else {
			hint =
				'Flagellin forms the filament. The rotary motor is a separate complex that generates torque.';
		}
	}

	onDestroy(() => {
		if (timer) clearTimeout(timer);
		if (wrongTimer) clearTimeout(wrongTimer);
	});
</script>

<LabScaffold
	{lesson}
	{stepIndex}
	sceneKind="flagellin"
	{sceneState}
	{hintsUsed}
	{mistakes}
	{hint}
	{message}
	onhint={revealHint}
	onpick={pickFromScene}
>
	<section class="panel rounded-xl p-4 sm:p-5" data-testid="lesson-flagellin-workbench">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<Flag size={15} class="text-accent" />
					<p class="micro-label">Component bench</p>
				</div>
				<p class="mt-2 text-[13px] leading-relaxed text-lab-muted">
					Meet flagellin — a real protein with a real job. Inspect the experimental structure, then
					assemble the flagellum and separate the filament from the motor.
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<Badge variant="neutral">PDB 1UCU · 4.0 Å</Badge>
				<Badge variant={assemblyComplete ? 'good' : 'neutral'}>{assembled.length}/4 assembled</Badge
				>
			</div>
		</div>

		<div class="mt-4 flex flex-wrap items-center gap-2">
			<button
				class={cn(
					'rounded-md border px-2.5 py-1.5 font-mono text-[10px] tracking-wider uppercase transition',
					view === 'structure'
						? 'border-accent/40 bg-accent/10 text-accent'
						: 'border-lab-line text-lab-muted hover:text-lab-text'
				)}
				onclick={() => (view = 'structure')}
				data-testid="view-structure"
			>
				<Microscope size={12} class="mr-1 inline" /> Structure
			</button>
			<button
				class={cn(
					'rounded-md border px-2.5 py-1.5 font-mono text-[10px] tracking-wider uppercase transition',
					view === 'filament'
						? 'border-accent/40 bg-accent/10 text-accent'
						: 'border-lab-line text-lab-muted hover:text-lab-text'
				)}
				onclick={startAssembly}
				data-testid="view-assembly"
			>
				<Atom size={12} class="mr-1 inline" /> Assembly
			</button>
			<Button variant="ghost" size="sm" class="ml-auto" onclick={reset}>
				<RotateCcw size={13} /> Reset
			</Button>
		</div>

		{#if !inspected}
			<div class="mt-4 rounded-lg border border-lab-line bg-black/20 p-4">
				<div class="flex items-center gap-2">
					<Microscope size={14} class="text-accent" />
					<p class="text-sm font-medium text-lab-text">Real sequence, real structure</p>
				</div>
				<p class="mt-2 text-[12px] leading-relaxed text-lab-muted">
					The backbone comes from RCSB PDB 1UCU, an X-ray model of a straight flagellar filament at
					4.0 Å. The sequence is UniProt P06179 (FliC, Salmonella Typhimurium), a 495-amino-acid
					precursor.
				</p>
				<div class="mt-3 grid gap-2 sm:grid-cols-2">
					<div class="rounded-md border border-lab-line/70 bg-white/[0.02] p-2.5">
						<p class="micro-label">UniProt</p>
						<p class="mt-1 font-mono text-xs text-lab-text">P06179 · 495 aa precursor</p>
					</div>
					<div class="rounded-md border border-lab-line/70 bg-white/[0.02] p-2.5">
						<p class="micro-label">PDB</p>
						<p class="mt-1 font-mono text-xs text-lab-text">1UCU · 494 modelled residues</p>
					</div>
				</div>
				<Button class="mt-3" size="sm" onclick={inspect} data-testid="inspect-structure">
					<Check size={13} /> Mark structure inspected
				</Button>
			</div>
		{:else}
			<div class="mt-4">
				<div class="flex items-center justify-between">
					<p class="micro-label">Assemble in order</p>
					<span class="font-mono text-[10px] text-lab-faint">click a component</span>
				</div>
				<div class="mt-2 grid gap-2 sm:grid-cols-2">
					{#each CARD_ORDER as id}
						{@const component = getFlagellumComponent(id)}
						{@const isPlaced = assembled.includes(id)}
						{@const isWrong = wrongPick === id}
						<button
							class={cn(
								'rounded-lg border p-3 text-left transition',
								isPlaced
									? 'border-good/30 bg-good/[0.05]'
									: isWrong
										? 'border-bad/50 bg-bad/[0.06]'
										: 'border-lab-line bg-white/[0.015] hover:border-accent/30'
							)}
							onclick={() => place(id)}
							disabled={isPlaced || complete || assemblyComplete}
							data-testid={`component-${id}`}
						>
							<div class="flex items-center justify-between gap-2">
								<span class="font-mono text-[10px] tracking-wider text-lab-faint uppercase"
									>{component.role}</span
								>
								{#if isPlaced}<Check size={14} class="text-good" />{:else if isWrong}<X
										size={14}
										class="text-bad"
									/>{:else}<span
										class="grid size-5 place-items-center rounded-full border border-lab-line font-mono text-[9px] text-lab-faint"
										>{assembled.length + 1}</span
									>{/if}
							</div>
							<p class="mt-1.5 text-sm font-medium text-lab-text">{component.name}</p>
							<p class="mt-1 text-[11px] leading-relaxed text-lab-muted">{component.detail}</p>
						</button>
					{/each}
				</div>
				{#if selected}
					<div class="mt-3 rounded-lg border border-lab-line/70 bg-white/[0.02] p-3">
						<p class="micro-label">{getFlagellumComponent(selected).name}</p>
						<p class="mt-1 text-[11px] leading-relaxed text-lab-muted">
							{getFlagellumComponent(selected).moduleNote}
						</p>
					</div>
				{/if}
			</div>
		{/if}

		{#if assemblyComplete && !complete}
			<div
				class="mt-4 rounded-lg border border-violet/25 bg-violet/[0.045] p-4"
				data-testid="distinguish-question"
			>
				<div class="flex items-center gap-2">
					<Info size={14} class="text-violet" />
					<p class="text-sm font-medium text-lab-text">Filament ≠ motor</p>
				</div>
				<p class="mt-1.5 text-[12px] leading-relaxed text-lab-muted">
					Which statement correctly distinguishes the roles of flagellin and the rotary motor?
				</p>
				<div class="mt-3 space-y-2">
					{#each DISTINGUISH_OPTIONS as option}
						<button
							class={cn(
								'flex w-full items-start gap-2 rounded-md border p-2.5 text-left text-[12px] leading-relaxed transition',
								answer === option.id
									? option.id === 'motor-torque'
										? 'border-good/40 bg-good/[0.06] text-good'
										: 'border-bad/40 bg-bad/[0.06] text-bad'
									: 'border-lab-line text-lab-muted hover:border-violet/30 hover:text-lab-text'
							)}
							onclick={() => chooseAnswer(option.id)}
							disabled={complete}
							data-testid={`distinguish-${option.id}`}
						>
							<span
								class="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-current font-mono text-[8px]"
							>
								{String.fromCharCode(65 + DISTINGUISH_OPTIONS.indexOf(option))}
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
				<Check size={14} /> Module 01 complete — you built a component, not the whole machine.
			</div>
		{/if}

		<div class="mt-4 grid gap-2 sm:grid-cols-2">
			<div class="rounded-lg border border-lab-line/70 bg-white/[0.015] p-3">
				<p class="micro-label">FliC reference</p>
				<p class="mt-1.5 font-mono text-[11px] text-lab-text">{FLAGELLIN.organism}</p>
				<p class="mt-1 font-mono text-[10px] text-lab-faint">
					{FLAGELLIN.massDa.toLocaleString()} Da · {FLAGELLIN.precursorLength} aa precursor
				</p>
			</div>
			<div class="rounded-lg border border-lab-line/70 bg-white/[0.015] p-3">
				<p class="micro-label">Not the motor</p>
				<p class="mt-1.5 text-[11px] leading-relaxed text-lab-muted">{FLAGELLIN.notTheMotor}</p>
			</div>
		</div>

		<ul class="mt-3 grid gap-1.5">
			{#each FLAGELLIN_FACTS as fact}
				<li class="flex items-start gap-2 text-[11px] leading-relaxed text-lab-faint">
					<span class="mt-1.5 size-1 shrink-0 rounded-full bg-accent/50"></span>{fact}
				</li>
			{/each}
		</ul>

		<details class="group mt-4 rounded-lg border border-lab-line/70 bg-black/20">
			<summary
				class="flex cursor-pointer list-none items-center gap-2 px-3.5 py-2.5 text-[11px] text-lab-muted"
			>
				<FlaskConical size={13} class="text-lab-faint" />
				UniProt P06179 sequence · {FLAGELLIN.precursorLength} aa
				<span class="ml-auto font-mono text-[10px] text-lab-faint group-open:rotate-180">⌄</span>
			</summary>
			<div class="border-t border-lab-line/70 p-3">
				<p
					class="max-h-40 overflow-y-auto rounded-md border border-lab-line/60 bg-black/30 p-2.5 font-mono text-[10px] leading-relaxed break-all text-lab-muted"
				>
					{FLAGELLIN.sequence}
				</p>
				<div class="mt-2 flex flex-wrap gap-3">
					{#each FLAGELLIN.sources as source}
						<a
							href={source.url}
							target="_blank"
							rel="noreferrer"
							class="inline-flex items-center gap-1 text-[10px] text-accent hover:underline"
						>
							{source.label}
							<ExternalLink size={9} />
						</a>
					{/each}
				</div>
			</div>
		</details>

		<div class="mt-4 flex items-start gap-2 rounded-lg border border-amber/15 bg-amber/[0.02] p-3">
			<ArrowRight size={13} class="mt-0.5 shrink-0 text-amber" />
			<p class="text-[11px] leading-relaxed text-lab-faint">
				1UCU is a 4.0 Å straight-filament mutant containing an A449V substitution. It is a
				representative experimental model, not a high-resolution native filament. The assembly view
				is schematic.
			</p>
		</div>
	</section>
</LabScaffold>
