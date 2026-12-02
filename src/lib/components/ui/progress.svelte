<script lang="ts">
	import { cn, clamp } from '$lib/utils';

	let {
		value = 0,
		label = 'Progress',
		class: className,
		tone = 'accent'
	}: {
		value?: number;
		label?: string;
		class?: string;
		tone?: 'accent' | 'good' | 'violet' | 'amber';
	} = $props();

	const safeValue = $derived(clamp(value, 0, 100));
	const toneClass = $derived(
		tone === 'good'
			? 'bg-good'
			: tone === 'violet'
				? 'bg-violet'
				: tone === 'amber'
					? 'bg-amber'
					: 'bg-accent'
	);
</script>

<div
	class={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]', className)}
	role="progressbar"
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(safeValue)}
	aria-label={label}
>
	<div
		class={cn('h-full rounded-full transition-[width] duration-700 ease-out', toneClass)}
		style={`width: ${safeValue}%`}
	></div>
</div>
