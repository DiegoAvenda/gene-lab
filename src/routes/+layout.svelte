<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import './layout.css';
	import { progressStore } from '$lib/stores/progress.svelte';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	// Hydrate the client store once per identity. Server-rendered markup uses the
	// default/empty state, then this effect applies account or local progress.
	let syncedIdentity = $state<string | null | undefined>(undefined);
	$effect(() => {
		const identity = data.user?.id ?? 'guest';
		if (syncedIdentity === identity) return;
		syncedIdentity = identity;
		progressStore.hydrate(data.progress ?? null, data.user ?? null);
	});
</script>

<svelte:head>
	<link rel="icon" href="/favicon.svg" />
	<meta property="og:title" content="Genome Forge — Protein Foundry" />
	<meta
		property="og:description"
		content="An interactive molecular laboratory. Transcribe DNA, operate a ribosome and build a protein."
	/>
</svelte:head>

{@render children()}
