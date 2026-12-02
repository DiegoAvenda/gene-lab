<script lang="ts">
	import AppNav from '$lib/components/layout/AppNav.svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Input } from '$lib/components/ui/input';
	import { Progress } from '$lib/components/ui';
	import { ENCYCLOPEDIA } from '$lib/game-engine/progression/encyclopedia';
	import { getLesson } from '$lib/game-engine/missions/protein-foundry';
	import { progressStore } from '$lib/stores/progress.svelte';
	import { BookOpen, Lock, Search, ExternalLink, ArrowLeft, Sparkles } from '@lucide/svelte';
	import { cn } from '$lib/utils';

	const categories = [
		'All',
		'Foundations',
		'Information flow',
		'The code',
		'Translation',
		'Protein',
		'Component'
	] as const;

	let query = $state('');
	let category = $state<(typeof categories)[number]>('All');

	const unlocked = $derived(new Set(progressStore.progress.encyclopedia));
	const filtered = $derived(
		ENCYCLOPEDIA.filter((entry) => {
			if (category !== 'All' && entry.category !== category) return false;
			if (!query.trim()) return true;
			if (!unlocked.has(entry.id)) return false;
			const haystack = `${entry.title} ${entry.summary} ${entry.body.join(' ')}`.toLowerCase();
			return haystack.includes(query.trim().toLowerCase());
		})
	);
	const unlockedCount = $derived(ENCYCLOPEDIA.filter((entry) => unlocked.has(entry.id)).length);
</script>

<svelte:head><title>Molecular Encyclopedia — Genome Forge</title></svelte:head>

<div class="min-h-dvh">
	<AppNav />
	<main class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
		<a
			href="/app"
			class="inline-flex items-center gap-1.5 text-xs text-lab-muted hover:text-lab-text"
		>
			<ArrowLeft size={13} /> Back to module
		</a>

		<div class="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end">
			<div class="max-w-2xl">
				<div class="flex items-center gap-2">
					<Badge variant="violet"><BookOpen size={10} /> Reference</Badge>
					<Badge variant="neutral">{unlockedCount} / {ENCYCLOPEDIA.length} unlocked</Badge>
				</div>
				<h1 class="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
					Molecular Encyclopedia
				</h1>
				<p class="mt-2 text-sm leading-relaxed text-lab-muted">
					Short, scientifically checked entries for every concept in Protein Foundry. Entries unlock
					as you complete missions.
				</p>
			</div>
			<div class="w-full max-w-xs">
				<Progress
					value={(unlockedCount / ENCYCLOPEDIA.length) * 100}
					label="Encyclopedia completion"
					tone="violet"
				/>
				<p class="mt-2 text-right font-mono text-[10px] tracking-wider text-lab-faint uppercase">
					{Math.round((unlockedCount / ENCYCLOPEDIA.length) * 100)}% discovered
				</p>
			</div>
		</div>

		<div class="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div class="relative w-full sm:max-w-xs">
				<Search
					size={14}
					class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lab-faint"
				/>
				<Input
					bind:value={query}
					class="pl-9"
					placeholder="Search unlocked entries…"
					aria-label="Search encyclopedia"
				/>
			</div>
			<div class="flex flex-wrap gap-1.5">
				{#each categories as item}
					<button
						class={cn(
							'rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-wider uppercase transition',
							category === item
								? 'border-accent/40 bg-accent/10 text-accent'
								: 'border-lab-line text-lab-faint hover:text-lab-text'
						)}
						onclick={() => (category = item)}
					>
						{item}
					</button>
				{/each}
			</div>
		</div>

		<div class="mt-6 grid gap-3 md:grid-cols-2">
			{#if filtered.length === 0}
				<p
					class="col-span-full rounded-xl border border-dashed border-lab-line p-8 text-center text-sm text-lab-faint"
				>
					No entries match this filter. Complete more missions to unlock the archive.
				</p>
			{/if}
			{#each filtered as entry (entry.id)}
				{@const isUnlocked = unlocked.has(entry.id)}
				{#if isUnlocked}
					<details
						class="panel group rounded-xl p-5 open:border-accent/25"
						id={entry.id}
						data-testid={`encyclopedia-entry-${entry.id}`}
					>
						<summary class="cursor-pointer list-none">
							<div class="flex items-start justify-between gap-3">
								<div>
									<Badge variant="neutral">{entry.category}</Badge>
									<h2 class="mt-2 text-base font-medium text-lab-text group-open:text-accent">
										{entry.title}
									</h2>
									<p class="mt-1 text-xs leading-relaxed text-lab-muted">{entry.summary}</p>
								</div>
								<span
									class="mt-1 grid size-6 shrink-0 place-items-center rounded-full border border-lab-line text-[10px] text-lab-faint group-open:rotate-45"
									>+</span
								>
							</div>
						</summary>
						<div class="mt-4 space-y-3 border-t border-lab-line pt-4">
							{#each entry.body as paragraph}
								<p class="text-[13px] leading-relaxed text-lab-muted">{paragraph}</p>
							{/each}
							{#if entry.sources.length > 0}
								<div class="pt-1">
									<p class="micro-label">Sources</p>
									<ul class="mt-2 space-y-1">
										{#each entry.sources as source}
											<li>
												<a
													href={source.url}
													target="_blank"
													rel="noreferrer"
													class="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
												>
													{source.label}
													<ExternalLink size={10} />
												</a>
											</li>
										{/each}
									</ul>
								</div>
							{/if}
						</div>
					</details>
				{:else}
					<div
						class="flex min-h-[132px] flex-col justify-between rounded-xl border border-dashed border-lab-line bg-white/[0.015] p-5"
						data-testid={`encyclopedia-entry-${entry.id}`}
					>
						<div>
							<div class="flex items-center justify-between">
								<Badge variant="neutral">{entry.category}</Badge>
								<Lock size={13} class="text-lab-faint" />
							</div>
							<p class="mt-3 text-sm font-medium text-lab-muted">Locked entry</p>
							<p class="mt-1 text-[11px] text-lab-faint italic">
								“{entry.summary.split(' ').slice(0, 3).join(' ')}…”
							</p>
						</div>
						<p class="mt-3 font-mono text-[10px] tracking-wider text-lab-faint uppercase">
							Unlock in Lesson 0{getLesson(entry.lessonId).id}
						</p>
					</div>
				{/if}
			{/each}
		</div>

		<div
			class="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-lab-line bg-white/[0.02] p-5 sm:flex-row sm:items-center"
		>
			<div class="flex items-start gap-3">
				<Sparkles size={17} class="mt-0.5 text-accent" />
				<p class="text-xs leading-relaxed text-lab-muted">
					Encyclopedia entries are educational summaries. The module cites UniProt, RCSB PDB,
					OpenStax and NCBI. Structural simplifications are labelled in the relevant mission.
				</p>
			</div>
			<a href="/app" class="shrink-0 text-xs text-accent hover:underline">Return to module →</a>
		</div>
	</main>
</div>
