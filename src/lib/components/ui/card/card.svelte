<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	let {
		class: className,
		children,
		inset = false,
		...rest
	}: HTMLAttributes<HTMLDivElement> & {
		class?: string;
		children?: Snippet;
		inset?: boolean;
	} = $props();
</script>

<div
	class={cn('rounded-[var(--radius-lab)] border p-5', inset ? 'panel-inset' : 'panel', className)}
	{...rest}
>
	{@render children?.()}
</div>
