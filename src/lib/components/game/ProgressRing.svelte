<script lang="ts">
	import { clamp } from '$lib/utils';

	let {
		value = 0,
		size = 112,
		stroke = 5,
		label = 'Module'
	}: {
		value?: number;
		size?: number;
		stroke?: number;
		label?: string;
	} = $props();

	const radius = $derived((size - stroke) / 2);
	const circumference = $derived(2 * Math.PI * radius);
	const safe = $derived(clamp(value, 0, 100));
	const offset = $derived(circumference - (safe / 100) * circumference);
</script>

<div class="relative inline-grid place-items-center" style={`width:${size}px;height:${size}px`}>
	<svg width={size} height={size} class="-rotate-90" aria-hidden="true">
		<circle
			cx={size / 2}
			cy={size / 2}
			r={radius}
			fill="none"
			stroke="rgba(255,255,255,0.06)"
			stroke-width={stroke}
		/>
		<circle
			cx={size / 2}
			cy={size / 2}
			r={radius}
			fill="none"
			stroke="#45e0c8"
			stroke-width={stroke}
			stroke-linecap="round"
			stroke-dasharray={circumference}
			stroke-dashoffset={offset}
			style="transition: stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1); filter: drop-shadow(0 0 6px rgba(69,224,200,0.45))"
		/>
	</svg>
	<div class="absolute inset-0 grid place-content-center text-center">
		<span class="font-mono text-2xl font-semibold tracking-tight text-lab-text"
			>{Math.round(safe)}%</span
		>
		<span class="micro-label mt-0.5">{label}</span>
	</div>
	<span
		class="sr-only"
		role="progressbar"
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={Math.round(safe)}>{label}</span
	>
</div>
