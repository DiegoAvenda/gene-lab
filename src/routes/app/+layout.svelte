<script lang="ts">
	import type { Snippet } from 'svelte';
	import AppNav from '$lib/components/layout/AppNav.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="min-h-dvh">
	<AppNav />
	<main class="mx-auto max-w-[1500px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
		{@render children()}
	</main>
</div>
