<script lang="ts">
	import AppNav from '$lib/components/layout/AppNav.svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button, buttonVariants } from '$lib/components/ui/button';
	import ProgressRing from '$lib/components/game/ProgressRing.svelte';
	import AchievementCard from '$lib/components/game/AchievementCard.svelte';
	import { ACHIEVEMENTS } from '$lib/game-engine/progression/achievements';
	import { LESSONS } from '$lib/game-engine/missions/protein-foundry';
	import { progressStore } from '$lib/stores/progress.svelte';
	import { formatDate } from '$lib/utils';
	import { ArrowLeft, LogOut, ShieldCheck, Database, Info, Check } from '@lucide/svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { authClient } from '$lib/auth-client';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	async function signOut() {
		await authClient.signOut();
		progressStore.hydrate(null, null);
		await invalidateAll();
		await goto('/');
	}
</script>

<svelte:head><title>Account — Genome Forge</title></svelte:head>

<div class="min-h-dvh">
	<AppNav />
	<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
		<a
			href="/app"
			class="inline-flex items-center gap-1.5 text-xs text-lab-muted hover:text-lab-text"
		>
			<ArrowLeft size={13} /> Back to module
		</a>

		<div class="mt-5 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
			<div>
				<div class="flex items-center gap-2">
					<Badge variant="neutral">Lab record</Badge>
					<Badge>Authenticated</Badge>
				</div>
				<h1 class="mt-3 text-3xl font-semibold tracking-tight">{data.user.name}</h1>
				<p class="mt-1 text-sm text-lab-muted">{data.user.email}</p>
			</div>
			<Button variant="secondary" onclick={signOut}><LogOut size={14} /> Sign out</Button>
		</div>

		{#if !data.storageAvailable}
			<div
				class="mt-6 flex items-start gap-3 rounded-xl border border-amber/25 bg-amber/[0.06] p-4"
			>
				<Info size={17} class="mt-0.5 shrink-0 text-amber" />
				<p class="text-xs leading-relaxed text-lab-muted">
					The account database is temporarily unavailable. Your in-browser backup is being kept and
					will sync when storage returns.
				</p>
			</div>
		{/if}

		<div class="mt-8 grid gap-5 lg:grid-cols-[300px_1fr]">
			<div class="panel rounded-xl p-5">
				<div class="flex items-center justify-between">
					<p class="micro-label">Module progress</p>
					<Badge variant="good">{progressStore.completedCount}/{LESSONS.length}</Badge>
				</div>
				<div class="mt-5 flex justify-center">
					<ProgressRing value={progressStore.percent} size={140} label="Protein Foundry" />
				</div>
				<dl class="mt-5 space-y-3 text-xs">
					<div class="flex justify-between border-t border-lab-line pt-3">
						<dt class="text-lab-faint">Experience</dt>
						<dd class="font-mono text-lab-text">{progressStore.progress.xp} XP</dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-lab-faint">Rank</dt>
						<dd class="text-lab-text">{progressStore.rank}</dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-lab-faint">Lesson attempts</dt>
						<dd class="font-mono text-lab-text">{data.snapshot?.attempts ?? '—'}</dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-lab-faint">Last update</dt>
						<dd class="text-lab-text">{formatDate(progressStore.progress.updatedAt)}</dd>
					</div>
				</dl>
				<a href="/app" class={buttonVariants({ class: 'mt-5 w-full' })}>
					<Check size={14} /> Continue training
				</a>
			</div>

			<div class="space-y-5">
				<div class="panel rounded-xl p-5">
					<div class="flex items-center justify-between">
						<h2 class="text-sm font-medium text-lab-text">Mission record</h2>
						<Badge variant="neutral"
							><Database size={10} /> {data.storageAvailable ? 'MongoDB' : 'Local backup'}</Badge
						>
					</div>
					<div class="mt-4 space-y-2">
						{#each LESSONS as lesson}
							{@const result = progressStore.resultFor(lesson.id)}
							<div
								class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-lab-line bg-white/[0.02] px-3 py-2.5"
							>
								<div class="flex items-center gap-2">
									<span class="font-mono text-[10px] text-lab-faint">0{lesson.id}</span>
									<span class="text-xs text-lab-text">{lesson.title}</span>
								</div>
								{#if result}
									<div class="flex items-center gap-3 font-mono text-[10px] text-lab-faint">
										<span>{result.attempts} attempt{result.attempts === 1 ? '' : 's'}</span>
										<span>{result.hintsUsed} hint{result.hintsUsed === 1 ? '' : 's'}</span>
										<Badge variant="good">{result.score}%</Badge>
									</div>
								{:else}
									<span class="font-mono text-[10px] tracking-wider text-lab-faint uppercase"
										>Not completed</span
									>
								{/if}
							</div>
						{/each}
					</div>
				</div>

				<div class="panel rounded-xl p-5">
					<div class="flex items-center justify-between">
						<h2 class="text-sm font-medium text-lab-text">Achievements</h2>
						<span class="font-mono text-[10px] text-lab-faint"
							>{progressStore.progress.achievements.length}/{ACHIEVEMENTS.length}</span
						>
					</div>
					<div class="mt-4 grid gap-2 sm:grid-cols-2">
						{#each ACHIEVEMENTS as achievement}
							{#if progressStore.progress.achievements.includes(achievement.id)}
								<AchievementCard achievementId={achievement.id} compact />
							{/if}
						{/each}
					</div>
					{#if progressStore.progress.achievements.length === 0}
						<p class="mt-3 text-xs text-lab-faint">
							Complete missions to unlock your first achievement.
						</p>
					{/if}
				</div>

				<div class="flex items-start gap-3 rounded-xl border border-lab-line bg-white/[0.02] p-4">
					<ShieldCheck size={16} class="mt-0.5 shrink-0 text-good" />
					<p class="text-[11px] leading-relaxed text-lab-faint">
						Authentication and passwords are handled by Better Auth. Session cookies are HTTP-only
						and progress is validated and canonicalised on the server before it is stored in
						MongoDB. The game never receives your password.
					</p>
				</div>
			</div>
		</div>
	</main>
</div>
