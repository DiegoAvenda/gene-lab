<script lang="ts">
	import { page } from '$app/state';
	import {
		ArrowRight,
		Check,
		Lock,
		Play,
		Sparkles,
		Flame,
		BookOpen,
		ChevronRight,
		RotateCcw,
		Cloud,
		HardDrive,
		AlertTriangle,
		Atom
	} from '@lucide/svelte';
	import { LESSONS } from '$lib/game-engine/missions/protein-foundry';
	import { ACHIEVEMENTS } from '$lib/game-engine/progression/achievements';
	import { ENCYCLOPEDIA } from '$lib/game-engine/progression/encyclopedia';
	import { progressStore } from '$lib/stores/progress.svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button, buttonVariants } from '$lib/components/ui/button';
	import { Progress } from '$lib/components/ui';
	import ProgressRing from '$lib/components/game/ProgressRing.svelte';
	import AchievementCard from '$lib/components/game/AchievementCard.svelte';
	import { cn, formatDate } from '$lib/utils';

	const currentLesson = $derived(
		LESSONS.find((lesson) => lesson.id === progressStore.progress.currentLessonId) ?? LESSONS[0]
	);
	const unlockedAchievements = $derived(
		ACHIEVEMENTS.filter((achievement) =>
			progressStore.progress.achievements.includes(achievement.id)
		)
	);
	const nextAchievement = $derived(
		ACHIEVEMENTS.find(
			(achievement) => !progressStore.progress.achievements.includes(achievement.id)
		)
	);
	const recentEntries = $derived(
		ENCYCLOPEDIA.filter((entry) => progressStore.progress.encyclopedia.includes(entry.id)).slice(-4)
	);
	const persistence = $derived(page.data.persistence);

	let resetOpen = $state(false);
</script>

<svelte:head><title>Protein Foundry — Genome Forge</title></svelte:head>

<div class="space-y-8" data-testid="app-page">
	{#if !progressStore.user}
		<div
			class="flex flex-col items-start justify-between gap-4 rounded-xl border border-accent/20 bg-accent/[0.045] p-4 sm:flex-row sm:items-center"
		>
			<div class="flex items-start gap-3">
				<span
					class="grid size-9 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent/10 text-accent"
					><HardDrive size={17} /></span
				>
				<div>
					<p class="text-sm font-medium text-lab-text">Training as a guest</p>
					<p class="mt-0.5 text-xs text-lab-muted">
						Progress is stored on this device. Create an account to sync it across sessions.
					</p>
				</div>
			</div>
			<div class="flex items-center gap-2">
				<Button variant="ghost" size="sm" onclick={() => (resetOpen = true)}>
					<RotateCcw size={13} /> Reset device progress
				</Button>
				<a href="/auth/sign-up" class={buttonVariants({ size: 'sm' })}>
					Save my progress <ArrowRight size={14} />
				</a>
			</div>
		</div>
	{:else if persistence === 'unavailable'}
		<div class="flex items-start gap-3 rounded-xl border border-amber/25 bg-amber/[0.06] p-4">
			<AlertTriangle size={17} class="mt-0.5 shrink-0 text-amber" />
			<div>
				<p class="text-sm font-medium text-lab-text">Account storage is temporarily unavailable</p>
				<p class="mt-0.5 text-xs text-lab-muted">
					Your progress is kept in this browser and will be retried. You can continue training.
				</p>
			</div>
		</div>
	{/if}

	<!-- Header -->
	<div class="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<Badge>Module 01</Badge>
				<span class="font-mono text-[10px] tracking-[0.18em] text-lab-faint uppercase"
					>Protein Foundry</span
				>
			</div>
			<h1 class="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
				From four letters to a component.
			</h1>
			<p class="mt-2 max-w-2xl text-sm leading-relaxed text-lab-muted">
				A guided molecular laboratory. Six missions trace information from DNA to a folded protein
				and finish with flagellin, the structural subunit of a bacterial flagellar filament.
			</p>
		</div>
		<div class="flex items-center gap-5 rounded-xl border border-lab-line bg-white/[0.02] p-4">
			<ProgressRing value={progressStore.percent} label="Module" />
			<div class="space-y-2">
				<div>
					<p class="micro-label">Current rank</p>
					<p class="mt-1 text-sm text-lab-text">{progressStore.rank}</p>
				</div>
				<div>
					<p class="micro-label">Missions</p>
					<p class="mt-1 font-mono text-sm text-lab-text" data-testid="module-progress">
						{progressStore.completedCount} / {LESSONS.length}
					</p>
				</div>
			</div>
		</div>
	</div>

	<!-- Stats -->
	<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
		<div class="panel rounded-xl p-4">
			<div class="flex items-center gap-2 text-amber">
				<Flame size={15} /><span class="micro-label">Experience</span>
			</div>
			<p class="mt-3 font-mono text-2xl text-lab-text" data-testid="stat-xp">
				{progressStore.progress.xp}
			</p>
			<p class="text-[11px] text-lab-faint">Best results only</p>
		</div>
		<div class="panel rounded-xl p-4">
			<div class="flex items-center gap-2 text-accent">
				<Sparkles size={15} /><span class="micro-label">Achievements</span>
			</div>
			<p class="mt-3 font-mono text-2xl text-lab-text">
				{unlockedAchievements.length}<span class="text-sm text-lab-faint"
					>/{ACHIEVEMENTS.length}</span
				>
			</p>
			<p class="text-[11px] text-lab-faint">Understanding milestones</p>
		</div>
		<div class="panel rounded-xl p-4">
			<div class="flex items-center gap-2 text-violet">
				<BookOpen size={15} /><span class="micro-label">Encyclopedia</span>
			</div>
			<p class="mt-3 font-mono text-2xl text-lab-text">
				{progressStore.progress.encyclopedia.length}<span class="text-sm text-lab-faint"
					>/{ENCYCLOPEDIA.length}</span
				>
			</p>
			<p class="text-[11px] text-lab-faint">Entries unlocked</p>
		</div>
		<div class="panel rounded-xl p-4">
			<div class="flex items-center gap-2 text-sky">
				<Cloud size={15} /><span class="micro-label">Storage</span>
			</div>
			<p class="mt-3 text-sm text-lab-text">
				{progressStore.user ? 'Account' : 'This device'}
			</p>
			<p class="text-[11px] text-lab-faint">
				{#if progressStore.user}
					{progressStore.sync === 'saved' ? 'Synced just now' : 'Auto-sync enabled'}
				{:else}
					Guest session
				{/if}
			</p>
		</div>
	</div>

	<div class="grid gap-6 xl:grid-cols-[1fr_360px]">
		<!-- Mission list -->
		<section class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="text-sm font-medium text-lab-text">Mission sequence</h2>
				<span class="micro-label">Sequential unlock</span>
			</div>
			{#each LESSONS as lesson}
				{@const unlocked = progressStore.isUnlocked(lesson.id)}
				{@const completed = progressStore.isCompleted(lesson.id)}
				{@const result = progressStore.resultFor(lesson.id)}
				<svelte:element
					this={unlocked ? 'a' : 'div'}
					href={unlocked ? `/laboratory/${lesson.id}` : undefined}
					class={cn(
						'group panel relative flex gap-4 rounded-xl p-4 transition sm:p-5',
						unlocked ? 'hover:border-accent/35 hover:bg-white/[0.03]' : 'opacity-55'
					)}
					data-testid={`lesson-card-${lesson.id}`}
					aria-disabled={!unlocked}
				>
					<div
						class={cn(
							'relative grid size-11 shrink-0 place-items-center rounded-lg border font-mono text-sm',
							completed
								? 'border-good/30 bg-good/10 text-good'
								: unlocked
									? 'border-accent/30 bg-accent/[0.07] text-accent'
									: 'border-lab-line bg-white/[0.02] text-lab-faint'
						)}
					>
						{#if completed}
							<Check size={18} />
						{:else if unlocked}
							{String(lesson.id).padStart(2, '0')}
						{:else}
							<Lock size={15} />
						{/if}
					</div>
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2">
							<h3 class="text-[15px] font-medium text-lab-text">{lesson.title}</h3>
							{#if completed && result}
								<Badge variant="good">{result.score}%</Badge>
							{:else if unlocked}
								<Badge>Available</Badge>
							{:else}
								<Badge variant="neutral"><Lock size={10} /> Locked</Badge>
							{/if}
							{#if lesson.id === currentLesson.id && unlocked && !completed}
								<Badge variant="amber">Current</Badge>
							{/if}
						</div>
						<p class="mt-1 text-xs text-lab-faint">{lesson.subtitle}</p>
						<p class="mt-2 text-[13px] leading-relaxed text-lab-muted">{lesson.concept}</p>
						<div
							class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] tracking-wider text-lab-faint uppercase"
						>
							<span>{lesson.estimatedMinutes} min</span>
							<span>{lesson.xp} XP max</span>
							{#if result}
								<span>Best {result.score}%</span>
								<span>{formatDate(result.completedAt)}</span>
							{/if}
						</div>
					</div>
					<div class="self-center">
						{#if unlocked}
							<span
								class="grid size-8 place-items-center rounded-full border border-lab-line text-lab-faint transition group-hover:border-accent/40 group-hover:text-accent"
							>
								{#if completed}<RotateCcw size={13} />{:else}<Play size={13} />{/if}
							</span>
						{/if}
					</div>
				</svelte:element>
			{/each}
		</section>

		<!-- Sidebar -->
		<aside class="space-y-5">
			<div class="panel rounded-xl p-5">
				<div class="flex items-center justify-between">
					<p class="micro-label">Next mission</p>
					<span class="font-mono text-[10px] text-lab-faint">0{currentLesson.order}</span>
				</div>
				<h3 class="mt-3 text-lg font-medium text-lab-text">{currentLesson.title}</h3>
				<p class="mt-1 text-xs text-lab-faint">{currentLesson.subtitle}</p>
				<p class="mt-3 text-xs leading-relaxed text-lab-muted">{currentLesson.objectives[0]}</p>
				<Progress
					value={(progressStore.completedCount / LESSONS.length) * 100}
					class="mt-4"
					label="Mission sequence"
				/>
				<a
					href="/laboratory/{currentLesson.id}"
					class={cn(buttonVariants(), 'mt-4 w-full')}
					data-testid="continue-lesson"
				>
					<Play size={15} />
					{progressStore.completedCount === 0 ? 'Begin mission' : 'Continue mission'}
					<ChevronRight size={15} />
				</a>
			</div>

			<div class="panel rounded-xl p-5">
				<div class="flex items-center justify-between">
					<p class="micro-label">Achievements</p>
					<span class="font-mono text-[10px] text-lab-faint"
						>{unlockedAchievements.length}/{ACHIEVEMENTS.length}</span
					>
				</div>
				<div class="mt-3 space-y-2">
					{#each unlockedAchievements.slice(-2) as achievement}
						<AchievementCard achievementId={achievement.id} compact />
					{/each}
					{#if nextAchievement}
						<AchievementCard />
						<p class="px-1 text-[11px] leading-relaxed text-lab-faint">
							Next: <span class="text-lab-muted">{nextAchievement.title}</span> — {nextAchievement.description}
						</p>
					{/if}
				</div>
			</div>

			<div class="panel rounded-xl p-5">
				<div class="flex items-center justify-between">
					<p class="micro-label">Encyclopedia</p>
					<a href="/encyclopedia" class="text-[11px] text-accent hover:underline">View all</a>
				</div>
				{#if recentEntries.length > 0}
					<ul class="mt-3 space-y-2">
						{#each recentEntries as entry}
							<li>
								<a
									href="/encyclopedia#{entry.id}"
									class="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs text-lab-muted hover:bg-white/[0.04] hover:text-lab-text"
								>
									{entry.title}
									<ChevronRight size={12} class="text-lab-faint" />
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<div
						class="mt-3 flex items-start gap-3 rounded-lg border border-dashed border-lab-line p-3"
					>
						<BookOpen size={16} class="mt-0.5 text-lab-faint" />
						<p class="text-[11px] leading-relaxed text-lab-faint">
							Entries unlock as you complete missions. Start with nucleotides and base pairing.
						</p>
					</div>
				{/if}
			</div>

			<div
				class="relative overflow-hidden rounded-xl border border-lab-line/80 bg-white/[0.02] p-5"
			>
				<div class="flex items-center gap-2">
					<Badge variant="neutral"><Lock size={10} /> Locked</Badge>
					<span class="font-mono text-[10px] tracking-wider text-lab-faint uppercase"
						>Module 02</span
					>
				</div>
				<div class="mt-3 flex items-start gap-3">
					<Atom size={18} class="mt-0.5 text-lab-faint" />
					<div>
						<p class="text-sm font-medium text-lab-muted">Molecular Machines</p>
						<p class="mt-1 text-[11px] leading-relaxed text-lab-faint">
							“You have created one of the building blocks. Now discover how multiple proteins work
							together.”
						</p>
					</div>
				</div>
			</div>
		</aside>
	</div>
</div>

{#if resetOpen}
	<div class="fixed inset-0 z-50 grid place-items-center p-4">
		<div
			class="absolute inset-0 bg-black/75 backdrop-blur-sm"
			role="presentation"
			onclick={() => (resetOpen = false)}
		></div>
		<div
			class="panel relative z-10 w-full max-w-md rounded-xl p-6"
			role="dialog"
			aria-modal="true"
			aria-label="Reset guest progress"
		>
			<h2 class="text-lg font-semibold text-lab-text">Reset device progress?</h2>
			<p class="mt-2 text-sm leading-relaxed text-lab-muted">
				This deletes guest progress stored in this browser. Account progress is never affected.
			</p>
			<div class="mt-5 flex justify-end gap-2">
				<Button variant="ghost" onclick={() => (resetOpen = false)}>Cancel</Button>
				<Button
					variant="danger"
					onclick={() => {
						progressStore.guestReset();
						resetOpen = false;
					}}>Reset progress</Button
				>
			</div>
		</div>
	</div>
{/if}
