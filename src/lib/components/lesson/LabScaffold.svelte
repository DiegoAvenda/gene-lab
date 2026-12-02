<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		ArrowLeft,
		Check,
		Circle,
		Clock,
		Flame,
		Lightbulb,
		BookOpen,
		ExternalLink,
		Target,
		AlertTriangle
	} from '@lucide/svelte';
	import type { LessonDefinition } from '$lib/game-engine/missions/types';
	import type { SceneKind } from '$lib/three/scenes/types';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Progress } from '$lib/components/ui';
	import MolecularStage from '$lib/components/molecular-scene/MolecularStage.svelte';
	import SceneFallback from '$lib/components/molecular-scene/SceneFallback.svelte';
	import { cn } from '$lib/utils';

	let {
		lesson,
		stepIndex,
		sceneKind,
		sceneState,
		hintsUsed,
		mistakes,
		hint,
		onhint,
		onpick,
		onhover,
		sceneOverlay,
		message,
		children
	}: {
		lesson: LessonDefinition;
		stepIndex: number;
		sceneKind: SceneKind;
		sceneState: unknown;
		hintsUsed: number;
		mistakes: number;
		hint: string | null;
		onhint: () => void;
		onpick?: (name: string) => void;
		onhover?: (name: string | null) => void;
		sceneOverlay?: Snippet;
		message?: { tone: 'good' | 'bad' | 'info'; text: string } | null;
		children: Snippet;
	} = $props();

	const stepPercent = $derived(
		Math.min(
			100,
			Math.round((Math.min(stepIndex, lesson.steps.length) / lesson.steps.length) * 100)
		)
	);
</script>

<div class="mx-auto w-full max-w-[1500px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
	<!-- Header -->
	<div
		class="flex flex-col gap-5 border-b border-lab-line/70 pb-5 lg:flex-row lg:items-end lg:justify-between"
	>
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<a
					href="/app"
					class="inline-flex items-center gap-1.5 text-xs text-lab-muted transition hover:text-lab-text"
				>
					<ArrowLeft size={13} /> Module overview
				</a>
				<span class="text-lab-faint">/</span>
				<Badge>Module 01 · Lesson 0{lesson.id}</Badge>
			</div>
			<div class="mt-3 flex flex-wrap items-end gap-x-4 gap-y-1">
				<h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{lesson.title}</h1>
				<p class="pb-0.5 text-sm text-lab-muted">{lesson.subtitle}</p>
			</div>
			<p class="mt-2 max-w-2xl text-[13px] leading-relaxed text-lab-muted">{lesson.concept}</p>
		</div>
		<div class="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
			<div
				class="flex items-center gap-4 rounded-lg border border-lab-line bg-white/[0.02] px-4 py-2.5"
			>
				<span class="flex items-center gap-1.5 text-[11px] text-lab-muted"
					><Clock size={12} />{lesson.estimatedMinutes} min</span
				>
				<span class="flex items-center gap-1.5 text-[11px] text-amber"
					><Flame size={12} />{lesson.xp} XP</span
				>
				<span class="flex items-center gap-1.5 text-[11px] text-lab-muted"
					><Lightbulb size={12} />{hintsUsed}</span
				>
				<span class="flex items-center gap-1.5 text-[11px] text-lab-muted"
					><AlertTriangle size={12} />{mistakes}</span
				>
			</div>
			<div class="min-w-44">
				<div class="flex items-center justify-between">
					<span class="micro-label">Mission progress</span>
					<span class="font-mono text-[10px] text-lab-faint">{stepPercent}%</span>
				</div>
				<Progress value={stepPercent} class="mt-2" label="Mission progress" />
			</div>
		</div>
	</div>

	<div
		class="mt-6 grid gap-5 lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)_312px]"
	>
		<!-- Mission brief -->
		<aside class="order-2 space-y-4 lg:order-1">
			<section class="panel rounded-xl p-4">
				<div class="flex items-center gap-2">
					<Target size={14} class="text-accent" />
					<p class="micro-label">Objectives</p>
				</div>
				<ul class="mt-3 space-y-2">
					{#each lesson.objectives as objective}
						<li class="flex gap-2 text-[12px] leading-relaxed text-lab-muted">
							<span class="mt-1.5 size-1 shrink-0 rounded-full bg-accent/60"></span>
							{objective}
						</li>
					{/each}
				</ul>
			</section>

			<section class="panel rounded-xl p-4">
				<p class="micro-label">Procedure</p>
				<ol class="mt-3 space-y-3">
					{#each lesson.steps as step, index}
						{@const done = index < stepIndex}
						{@const active = index === stepIndex}
						<li class="flex gap-2.5">
							<span
								class={cn(
									'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[9px]',
									done
										? 'border-good/40 bg-good/10 text-good'
										: active
											? 'border-accent/50 bg-accent/10 text-accent'
											: 'border-lab-line text-lab-faint'
								)}
							>
								{#if done}<Check size={10} />{:else}{index + 1}{/if}
							</span>
							<div>
								<p
									class={cn(
										'text-[12px] leading-snug',
										active ? 'text-lab-text' : done ? 'text-lab-muted' : 'text-lab-faint'
									)}
								>
									{step.label}
								</p>
								{#if active}<p
										class="mt-0.5 font-mono text-[9px] tracking-wider text-accent uppercase"
									>
										In progress
									</p>{/if}
							</div>
						</li>
					{/each}
				</ol>
			</section>

			<section class="panel rounded-xl p-4">
				<div class="flex items-center justify-between gap-2">
					<p class="micro-label">Need a nudge?</p>
					<Lightbulb size={13} class="text-amber" />
				</div>
				<p class="mt-2 text-[11px] leading-relaxed text-lab-faint">
					Hints lower your mission score slightly but never block progress.
				</p>
				<Button variant="secondary" size="sm" class="mt-3 w-full" onclick={onhint}>
					<Lightbulb size={13} /> Reveal a hint
				</Button>
			</section>
		</aside>

		<!-- Workbench -->
		<main class="order-1 min-w-0 space-y-4 lg:order-2">
			<div class="overflow-hidden rounded-xl border border-lab-line bg-lab-panel/40 p-2">
				{#snippet fallback()}
					<SceneFallback kind={sceneKind} state={sceneState} />
				{/snippet}
				<MolecularStage
					kind={sceneKind}
					state={sceneState}
					onPick={onpick}
					onHover={onhover}
					overlay={sceneOverlay}
					{fallback}
					class={sceneKind === 'dna'
						? 'h-[360px] sm:h-[430px] lg:h-[480px]'
						: 'h-[330px] sm:h-[390px] lg:h-[430px]'}
					label={`${lesson.title} molecular visualization`}
				/>
			</div>

			{#if hint}
				<div
					class="flex items-start gap-3 rounded-lg border border-amber/25 bg-amber/[0.06] px-3.5 py-3"
					role="status"
				>
					<Lightbulb size={15} class="mt-0.5 shrink-0 text-amber" />
					<p class="text-[12px] leading-relaxed text-lab-muted">
						<span class="text-amber">Hint.</span>
						{hint}
					</p>
				</div>
			{/if}

			{@render children()}

			{#if message}
				<div
					class={cn(
						'flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-[12px] leading-relaxed',
						message.tone === 'good'
							? 'border-good/30 bg-good/[0.06] text-good'
							: message.tone === 'bad'
								? 'border-bad/30 bg-bad/[0.06] text-bad'
								: 'border-lab-line bg-white/[0.02] text-lab-muted'
					)}
					role="status"
				>
					{#if message.tone === 'good'}<Check
							size={14}
							class="mt-0.5 shrink-0"
						/>{:else if message.tone === 'bad'}<AlertTriangle
							size={14}
							class="mt-0.5 shrink-0"
						/>{:else}<Circle size={14} class="mt-0.5 shrink-0" />{/if}
					{message.text}
				</div>
			{/if}
		</main>

		<!-- Science -->
		<aside class="order-3 space-y-4">
			<section class="panel rounded-xl p-4">
				<div class="flex items-center gap-2">
					<BookOpen size={14} class="text-sky" />
					<p class="micro-label">The science</p>
				</div>
				<div class="mt-3 space-y-3">
					{#each lesson.science as paragraph}
						<p class="text-[12px] leading-relaxed text-lab-muted">{paragraph}</p>
					{/each}
				</div>
			</section>

			{#each lesson.notes as note}
				<section class="rounded-xl border border-amber/15 bg-amber/[0.025] p-4">
					<p class="font-mono text-[10px] tracking-[0.16em] text-amber uppercase">{note.title}</p>
					<p class="mt-2 text-[12px] leading-relaxed text-lab-muted">{note.body}</p>
					{#if note.sources?.length}
						<ul class="mt-3 space-y-1 border-t border-lab-line/60 pt-3">
							{#each note.sources as source}
								<li>
									<a
										href={source.url}
										target="_blank"
										rel="noreferrer"
										class="inline-flex items-start gap-1 text-[11px] leading-snug text-accent hover:underline"
									>
										{source.label}
										<ExternalLink size={9} class="mt-0.5 shrink-0" />
									</a>
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			{/each}

			<div class="rounded-xl border border-lab-line/70 bg-white/[0.015] p-4">
				<p class="micro-label">Model honesty</p>
				<p class="mt-2 text-[11px] leading-relaxed text-lab-faint">
					Molecular views are teaching models built from the game engine, not experimental data,
					except the FliC backbone in Lesson 06 (PDB 1UCU). Educational simplifications are labelled
					where they appear.
				</p>
			</div>
		</aside>
	</div>
</div>
