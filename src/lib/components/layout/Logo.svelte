<script lang="ts">
	import { Dna } from '@lucide/svelte';

	let {
		href = '/',
		compact = false
	}: {
		href?: string;
		compact?: boolean;
	} = $props();
</script>

<a {href} class="group inline-flex items-center gap-2.5" aria-label="Genome Forge home">
	<span
		class="relative grid size-8 place-items-center rounded-lg border border-accent/40 bg-accent/10 text-accent shadow-[0_0_24px_-8px_rgba(69,224,200,0.7)]"
	>
		<Dna size={18} strokeWidth={1.8} />
	</span>
	{#if !compact}
		<span class="flex flex-col leading-none">
			<span class="font-mono text-[10px] tracking-[0.26em] text-lab-faint uppercase">Genome</span>
			<span class="text-[15px] font-semibold tracking-[0.14em] text-lab-text">FORGE</span>
		</span>
	{/if}
</a>
