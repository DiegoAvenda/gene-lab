<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	let {
		class: className,
		value = $bindable(''),
		type = 'text',
		...rest
	}: Omit<HTMLInputAttributes, 'value'> & {
		class?: string;
		value?: string;
	} = $props();
</script>

<input
	{type}
	bind:value
	class={cn(
		'flex h-10 w-full rounded-md border border-lab-line bg-black/25 px-3 py-2 text-sm text-lab-text shadow-inner transition outline-none placeholder:text-lab-faint/70 hover:border-white/15 focus:border-accent/60 focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-50',
		className
	)}
	{...rest}
/>
