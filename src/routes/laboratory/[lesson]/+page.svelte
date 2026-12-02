<script lang="ts">
	import type { PageData } from './$types';
	import { onMount } from 'svelte';
	import {
		Lock,
		ArrowLeft,
		Check,
		Sparkles,
		Flame,
		BookOpen,
		ArrowRight,
		Atom
	} from '@lucide/svelte';
	import AppNav from '$lib/components/layout/AppNav.svelte';
	import { buttonVariants } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { progressStore } from '$lib/stores/progress.svelte';
	import { ACHIEVEMENTS_BY_ID } from '$lib/game-engine/progression/achievements';
	import { ENCYCLOPEDIA_BY_ID } from '$lib/game-engine/progression/encyclopedia';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import { completionSummary, type CompletionUpdate } from '$lib/game-engine/progression/progress';
	import LessonOne from '$lib/components/lesson/LessonOne.svelte';
	import LessonTwo from '$lib/components/lesson/LessonTwo.svelte';
	import LessonThree from '$lib/components/lesson/LessonThree.svelte';
	import LessonFour from '$lib/components/lesson/LessonFour.svelte';
	import LessonFive from '$lib/components/lesson/LessonFive.svelte';
	import LessonSix from '$lib/components/lesson/LessonSix.svelte';

	let { data }: { data: PageData } = $props();

	const lesson = $derived(data.lesson);
	const lessonId = $derived(data.lessonId);
	const unlocked = $derived(progressStore.ready && progressStore.isUnlocked(lessonId));
	let startedAt = Date.now();
	let completion = $state<CompletionUpdate | null>(null);
	let finishing = $state(false);
	let completionError = $state<string | null>(null);
	let activeLessonId = $state<number | null>(null);

	onMount(() => {
		startedAt = Date.now();
	});

	// SvelteKit reuses this page component when moving between /laboratory/N
	// routes. Clear the previous mission's completion state so its dialog cannot
	// cover the next lesson.
	$effect(() => {
		if (activeLessonId === lessonId) return;
		activeLessonId = lessonId;
		completion = null;
		finishing = false;
		completionError = null;
		startedAt = Date.now();
	});

	async function oncomplete(stats: { hintsUsed: number; mistakes: number }) {
		if (finishing || completion) return;
		finishing = true;
		completionError = null;
		try {
			const update = await progressStore.completeLesson(lessonId, {
				hintsUsed: stats.hintsUsed,
				mistakes: stats.mistakes,
				durationMs: Date.now() - startedAt
			});
			completion = update;
		} catch (error) {
			console.error('[genome-forge] could not record completion', error);
			completionError =
				'The mission was completed, but progress could not be saved. Your earlier progress is untouched.';
		} finally {
			finishing = false;
		}
	}

	const nextLesson = $derived(completion ? getLesson(completion.progress.currentLessonId) : null);
	const summary = $derived(completion ? completionSummary(completion.progress) : null);
	const newAchievements = $derived(
		completion ? completion.newAchievements.map((id) => ACHIEVEMENTS_BY_ID[id]).filter(Boolean) : []
	);
	const newEntries = $derived(
		completion
			? completion.newEncyclopediaEntries.map((id) => ENCYCLOPEDIA_BY_ID[id]).filter(Boolean)
			: []
	);
</script>

<svelte:head><title>{lesson.title} — Genome Forge</title></svelte:head>

<div class="min-h-dvh">
	<AppNav />

	{#if !progressStore.ready}
		<div class="mx-auto max-w-4xl px-4 py-20" data-testid="lesson-loading">
			<div class="animate-pulse space-y-4">
				<div class="h-4 w-40 rounded bg-white/[0.05]"></div>
				<div class="h-9 w-2/3 rounded bg-white/[0.05]"></div>
				<div class="h-4 w-1/2 rounded bg-white/[0.04]"></div>
				<div class="h-80 rounded-xl border border-lab-line bg-white/[0.02]"></div>
			</div>
		</div>
	{:else if !unlocked}
		<main
			class="mx-auto flex min-h-[70dvh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center"
		>
			<span
				class="grid size-14 place-items-center rounded-full border border-lab-line bg-white/[0.03] text-lab-faint"
			>
				<Lock size={24} />
			</span>
			<Badge variant="neutral" class="mt-5">Sequential unlock</Badge>
			<h1 class="mt-3 text-2xl font-semibold">Mission 0{lesson.id} is locked</h1>
			<p class="mt-2 max-w-md text-sm leading-relaxed text-lab-muted">
				Complete Lesson 0{lesson.id - 1} first. Missions unlock in sequence so that each concept builds
				on the previous one.
			</p>
			<div class="mt-6 flex flex-wrap justify-center gap-2">
				<a href="/laboratory/{lesson.id - 1}" class={buttonVariants()}>
					<ArrowLeft size={14} /> Go to Lesson 0{lesson.id - 1}
				</a>
				<a href="/app" class={buttonVariants({ variant: 'secondary' })}>Module overview</a>
			</div>
		</main>
	{:else}
		{#if lessonId === 1}
			<LessonOne {oncomplete} />
		{:else if lessonId === 2}
			<LessonTwo {oncomplete} />
		{:else if lessonId === 3}
			<LessonThree {oncomplete} />
		{:else if lessonId === 4}
			<LessonFour {oncomplete} />
		{:else if lessonId === 5}
			<LessonFive {oncomplete} />
		{:else}
			<LessonSix {oncomplete} />
		{/if}

		{#if finishing}
			<div
				class="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full border border-accent/25 bg-lab-panel/95 px-4 py-2 font-mono text-[10px] tracking-wider text-accent uppercase shadow-2xl backdrop-blur"
			>
				Recording mission…
			</div>
		{/if}

		{#if completionError}
			<div
				class="fixed bottom-5 left-1/2 z-40 max-w-md -translate-x-1/2 rounded-lg border border-amber/30 bg-lab-panel/95 px-4 py-3 text-xs text-amber shadow-2xl backdrop-blur"
				role="alert"
			>
				{completionError}
			</div>
		{/if}
	{/if}
</div>

{#if completion}
	<div class="fixed inset-0 z-50 grid place-items-center p-4" data-testid="completion-dialog">
		<div class="absolute inset-0 bg-black/80 backdrop-blur-sm" role="presentation"></div>
		<div
			class="panel relative z-10 max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-xl p-5 sm:p-7"
			role="dialog"
			aria-modal="true"
			aria-label="Mission complete"
		>
			<div class="flex items-start justify-between gap-3">
				<div>
					<div class="flex items-center gap-2">
						<Badge variant="good"><Check size={10} /> Mission complete</Badge>
						<span class="font-mono text-[10px] tracking-wider text-lab-faint uppercase"
							>Lesson 0{lesson.id}</span
						>
					</div>
					<h2 class="mt-3 text-2xl font-semibold">{lesson.title}</h2>
					<p class="mt-1 text-xs text-lab-muted">{lesson.subtitle}</p>
				</div>
				<span
					class="grid size-11 place-items-center rounded-full border border-good/30 bg-good/10 text-good"
				>
					<Check size={22} />
				</span>
			</div>

			<div class="mt-5 grid grid-cols-3 gap-2">
				<div class="rounded-lg border border-lab-line bg-white/[0.02] p-3 text-center">
					<p class="micro-label">Score</p>
					<p class="mt-1 font-mono text-xl text-lab-text" data-testid="completion-score">
						{completion.outcome.score}%
					</p>
				</div>
				<div class="rounded-lg border border-lab-line bg-white/[0.02] p-3 text-center">
					<p class="micro-label">XP earned</p>
					<p class="mt-1 font-mono text-xl text-amber">+{completion.outcome.xpEarned}</p>
				</div>
				<div class="rounded-lg border border-lab-line bg-white/[0.02] p-3 text-center">
					<p class="micro-label">Module</p>
					<p class="mt-1 font-mono text-xl text-accent">{summary?.percent}%</p>
				</div>
			</div>

			<div
				class="mt-3 flex items-start gap-2 rounded-lg border border-lab-line/70 bg-white/[0.015] p-3"
			>
				<Flame size={14} class="mt-0.5 shrink-0 text-amber" />
				<p class="text-[11px] leading-relaxed text-lab-muted">
					{completion.isFirstCompletion
						? 'First completion recorded. Replays can improve your best score, but XP is not farmed.'
						: completion.scoreImproved
							? 'New personal best recorded for this mission.'
							: 'Replay recorded. Your best score is preserved.'}
					{#if progressStore.user}
						Progress is synced to your account.
					{:else}
						Progress is saved on this device. Sign in to keep it across sessions.
					{/if}
				</p>
			</div>

			{#if newAchievements.length > 0}
				<div class="mt-4">
					<p class="micro-label">Achievements unlocked</p>
					<div class="mt-2 space-y-2">
						{#each newAchievements as achievement}
							<div
								class="flex items-center gap-3 rounded-lg border border-accent/20 bg-accent/[0.04] p-3"
							>
								<span
									class="grid size-8 shrink-0 place-items-center rounded-md border border-accent/25 bg-accent/10 text-accent"
									><Sparkles size={15} /></span
								>
								<div>
									<p class="text-xs font-medium text-lab-text">{achievement.title}</p>
									<p class="text-[11px] text-lab-muted">{achievement.description}</p>
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			{#if newEntries.length > 0}
				<div class="mt-4">
					<p class="micro-label">Encyclopedia entries</p>
					<div class="mt-2 flex flex-wrap gap-2">
						{#each newEntries as entry}
							<a
								href="/encyclopedia#{entry.id}"
								class="inline-flex items-center gap-1 rounded-md border border-violet/25 bg-violet/[0.06] px-2.5 py-1.5 text-[11px] text-violet hover:bg-violet/10"
							>
								<BookOpen size={11} />
								{entry.title}
							</a>
						{/each}
					</div>
				</div>
			{/if}

			<div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<a href="/app" class={buttonVariants({ variant: 'ghost' })}>Return to module</a>
				<a href="/encyclopedia" class={buttonVariants({ variant: 'secondary' })}>
					<BookOpen size={14} /> Encyclopedia
				</a>
				{#if completion.progress.completedLessons.length >= 6}
					<a href="/app" class={buttonVariants()} data-testid="completion-next">
						<Check size={14} /> Module complete
					</a>
				{:else if nextLesson}
					<a
						href="/laboratory/{nextLesson.id}"
						class={buttonVariants()}
						data-testid="completion-next"
					>
						Next: {nextLesson.title}
						<ArrowRight size={14} />
					</a>
				{/if}
			</div>

			{#if completion.progress.completedLessons.length >= 6}
				<div
					class="mt-4 flex items-start gap-3 rounded-lg border border-lab-line bg-white/[0.02] p-3.5"
				>
					<Atom size={17} class="mt-0.5 shrink-0 text-lab-faint" />
					<div>
						<p class="text-xs font-medium text-lab-muted">Module 02 — Molecular Machines</p>
						<p class="mt-0.5 text-[11px] leading-relaxed text-lab-faint">
							“You have created one of the building blocks. Now discover how multiple proteins work
							together.” This next module is a locked preview; it is not part of this build.
						</p>
					</div>
				</div>
			{/if}
		</div>
	</div>
{/if}
