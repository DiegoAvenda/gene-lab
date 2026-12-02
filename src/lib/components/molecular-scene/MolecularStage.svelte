<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import {
		Boxes,
		MonitorSmartphone,
		AlertTriangle,
		Pause,
		Play,
		RotateCcw,
		Info
	} from '@lucide/svelte';
	import { detectWebGL, type MountedScene, type SceneKind } from '$lib/three/scenes/types';
	import { cn } from '$lib/utils';

	let {
		kind,
		state: sceneState,
		onPick,
		onHover,
		fallback,
		overlay,
		class: className,
		label = 'Interactive molecular view'
	}: {
		kind: SceneKind;
		state: unknown;
		onPick?: (name: string) => void;
		onHover?: (name: string | null) => void;
		fallback?: Snippet;
		overlay?: Snippet;
		class?: string;
		label?: string;
	} = $props();

	let host: HTMLDivElement | undefined = $state();
	let scene: MountedScene | null = null;
	let fallbackReason = $state<'none' | 'unavailable' | 'error'>('none');
	let loading = $state(true);
	let show2d = $state(false);
	let visible = $state(true);
	let motionPaused = $state(false);
	let modelInfoOpen = $state(false);

	$effect(() => {
		const current = sceneState;
		if (scene) scene.update(current);
	});

	$effect(() => {
		if (!scene) return;
		if (show2d || !visible) scene.pause?.();
		else scene.resume?.();
	});

	$effect(() => {
		const paused = motionPaused;
		if (scene) scene.setMotionPaused?.(paused);
	});

	function toggleMotion() {
		motionPaused = !motionPaused;
	}

	function resetCamera() {
		scene?.resetView?.();
	}

	onMount(() => {
		if (!detectWebGL()) {
			fallbackReason = 'unavailable';
			loading = false;
			return;
		}

		let cancelled = false;
		let observer: IntersectionObserver | null = null;

		(async () => {
			try {
				const { createLabScene } = await import('$lib/three/scenes/registry');
				const instance = await createLabScene(kind);
				if (cancelled || !host) {
					instance.dispose();
					return;
				}
				scene = instance;
				scene.mount(host);
				scene.setPickHandler((name) => onPick?.(name));
				scene.setHoverHandler?.((name) => onHover?.(name));
				scene.update(sceneState);
				scene.setMotionPaused?.(motionPaused);
				if (show2d || !visible) scene.pause?.();

				observer = new IntersectionObserver(
					(entries) => {
						visible = entries[0]?.isIntersecting ?? true;
					},
					{ threshold: 0.02 }
				);
				observer.observe(host);
			} catch (error) {
				console.error('[genome-forge] Could not initialise molecular scene', error);
				fallbackReason = 'error';
				loading = false;
			} finally {
				if (!cancelled) loading = false;
			}
		})();

		return () => {
			cancelled = true;
			observer?.disconnect();
			scene?.dispose();
			scene = null;
		};
	});
</script>

<div
	class={cn('relative overflow-hidden rounded-xl border border-lab-line bg-[#050a0e]', className)}
	aria-label={label}
	role="img"
>
	<div
		bind:this={host}
		class={cn('absolute inset-0', (show2d || fallbackReason !== 'none') && 'hidden')}
	></div>

	{#if show2d || fallbackReason !== 'none'}
		<div class="absolute inset-0">
			{@render fallback?.()}
		</div>
	{/if}

	{#if loading}
		<div class="absolute inset-0 grid place-items-center bg-[#050a0e]">
			<div class="flex flex-col items-center gap-3">
				<div class="relative size-10">
					<div
						class="absolute inset-0 animate-spin rounded-full border border-lab-line border-t-accent"
					></div>
					<div class="absolute inset-2 rounded-full border border-accent/20"></div>
				</div>
				<p class="font-mono text-[10px] tracking-[0.2em] text-lab-faint uppercase">
					Assembling molecular view
				</p>
			</div>
		</div>
	{/if}

	{#if fallbackReason !== 'none' && !loading}
		<div
			class="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-md border border-amber/25 bg-lab-panel/90 px-2.5 py-1.5 text-[10px] text-amber backdrop-blur"
		>
			<AlertTriangle size={12} />
			{#if fallbackReason === 'unavailable'}
				WebGL unavailable — showing 2D schematic
			{:else}
				Simulation unavailable — showing 2D schematic
			{/if}
		</div>
	{/if}

	{#if fallbackReason === 'none' && !loading}
		<div
			class="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2"
		>
			<div class="flex flex-wrap items-center gap-1.5">
				<div
					class="flex items-center gap-2 rounded-md border border-lab-line bg-lab-panel/80 px-2.5 py-1.5 backdrop-blur"
				>
					<span class="pulse-soft size-1.5 rounded-full bg-accent"></span>
					<span class="font-mono text-[9px] tracking-[0.16em] text-lab-muted uppercase"
						>Live molecular view</span
					>
				</div>
				{#if kind === 'dna' && !show2d}
					<div class="pointer-events-auto relative">
						<button
							type="button"
							class="inline-flex items-center gap-1.5 rounded-md border border-lab-line bg-lab-panel/80 px-2 py-1.5 font-mono text-[9px] tracking-[0.12em] text-lab-faint uppercase backdrop-blur transition hover:text-lab-text"
							onclick={() => (modelInfoOpen = true)}
							onmouseenter={() => (modelInfoOpen = true)}
							onmouseleave={() => (modelInfoOpen = false)}
							onfocus={() => (modelInfoOpen = true)}
							onblur={() => (modelInfoOpen = false)}
							aria-expanded={modelInfoOpen}
							aria-label="Educational molecular model notice"
							data-testid="model-disclaimer-trigger"
						>
							<Info size={11} class="text-accent/80" />
							<span class="hidden sm:inline">Educational molecular model</span>
						</button>
						{#if modelInfoOpen}
							<div
								role="tooltip"
								class="absolute top-full left-0 z-20 mt-1.5 w-64 rounded-lg border border-lab-line bg-lab-panel/95 p-2.5 text-[11px] leading-relaxed text-lab-muted shadow-xl backdrop-blur"
							>
								Educational molecular model — not an experimentally determined atomic structure.
							</div>
						{/if}
					</div>
				{/if}
			</div>

			<div class="pointer-events-auto flex items-center gap-1.5">
				{#if kind === 'dna' && !show2d}
					<button
						type="button"
						class="rounded-md border border-lab-line bg-lab-panel/80 px-2 py-1.5 font-mono text-[9px] tracking-[0.12em] text-lab-muted uppercase backdrop-blur transition hover:text-lab-text"
						onclick={toggleMotion}
						aria-label={motionPaused ? 'Resume helix motion' : 'Pause helix motion'}
						data-testid="toggle-motion"
					>
						{#if motionPaused}
							<Play size={11} class="mr-1 inline" />Play
						{:else}
							<Pause size={11} class="mr-1 inline" />Pause
						{/if}
					</button>
					<button
						type="button"
						class="rounded-md border border-lab-line bg-lab-panel/80 px-2 py-1.5 font-mono text-[9px] tracking-[0.12em] text-lab-muted uppercase backdrop-blur transition hover:text-lab-text"
						onclick={resetCamera}
						aria-label="Reset camera view"
						data-testid="reset-camera"
					>
						<RotateCcw size={11} class="mr-1 inline" />Reset
					</button>
				{/if}
				<button
					type="button"
					class="rounded-md border border-lab-line bg-lab-panel/80 px-2.5 py-1.5 font-mono text-[9px] tracking-[0.12em] text-lab-muted uppercase backdrop-blur transition hover:text-lab-text"
					onclick={() => (show2d = !show2d)}
					aria-pressed={show2d}
				>
					{#if show2d}<Boxes size={11} class="mr-1 inline" />3D{:else}<MonitorSmartphone
							size={11}
							class="mr-1 inline"
						/>2D{/if}
				</button>
			</div>
		</div>

		<div
			class="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-end justify-between gap-2"
		>
			<div class="min-w-0">
				{#if !show2d && overlay}
					{@render overlay()}
				{/if}
			</div>
			<div
				class="ml-auto rounded border border-lab-line/70 bg-lab-panel/60 px-2 py-1 font-mono text-[8px] tracking-[0.14em] text-lab-faint uppercase"
			>
				{kind === 'dna'
					? 'Drag to orbit · right-drag to pan · scroll to zoom'
					: 'Drag to orbit · scroll to zoom'}
			</div>
		</div>
	{/if}
</div>
