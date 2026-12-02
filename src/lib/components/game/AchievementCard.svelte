<script lang="ts">
	import { Dna, Mail, Binary, Atom, Layers, Flag, Sparkles, BookOpen, Lock } from '@lucide/svelte';
	import { ACHIEVEMENTS } from '$lib/game-engine/progression/achievements';
	import { cn } from '$lib/utils';

	let { achievementId, compact = false }: { achievementId?: string; compact?: boolean } = $props();

	const definition = $derived(ACHIEVEMENTS.find((entry) => entry.id === achievementId));

	const icons = {
		helix: Dna,
		mail: Mail,
		binary: Binary,
		ribosome: Atom,
		fold: Layers,
		flagellum: Flag,
		spark: Sparkles,
		book: BookOpen
	};
</script>

{#if definition}
	{@const Icon = icons[definition.icon]}
	<div
		class={cn(
			'flex items-center gap-3 rounded-lg border border-lab-line bg-white/[0.02] p-3',
			compact && 'p-2.5'
		)}
		title={definition.description}
	>
		<span
			class="grid size-9 shrink-0 place-items-center rounded-md border border-accent/25 bg-accent/[0.07] text-accent"
		>
			<Icon size={17} />
		</span>
		<div class="min-w-0">
			<p class={cn('truncate text-xs font-medium text-lab-text', compact && 'text-[11px]')}>
				{definition.title}
			</p>
			{#if !compact}
				<p class="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-lab-faint">
					{definition.description}
				</p>
			{/if}
		</div>
	</div>
{:else}
	<div
		class="flex items-center gap-3 rounded-lg border border-dashed border-lab-line/80 p-3 opacity-50"
	>
		<span
			class="grid size-9 shrink-0 place-items-center rounded-md border border-lab-line bg-white/[0.02] text-lab-faint"
		>
			<Lock size={15} />
		</span>
		<div>
			<p class="text-xs font-medium text-lab-muted">Undiscovered</p>
			<p class="text-[11px] text-lab-faint">Keep training to reveal this achievement.</p>
		</div>
	</div>
{/if}
