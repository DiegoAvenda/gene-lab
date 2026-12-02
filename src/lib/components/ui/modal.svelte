<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { X } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { cn } from '$lib/utils';

	let {
		open = false,
		title,
		description,
		onClose,
		children,
		footer,
		size = 'md',
		dismissible = true,
		class: className
	}: {
		open?: boolean;
		title: string;
		description?: string;
		onClose: () => void;
		children?: Snippet;
		footer?: Snippet;
		size?: 'sm' | 'md' | 'lg' | 'xl';
		dismissible?: boolean;
		class?: string;
	} = $props();

	let panel: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!open) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		tick().then(() => panel?.focus());
		return () => {
			document.body.style.overflow = previous;
		};
	});

	function close() {
		if (dismissible) onClose();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}

	const sizes = {
		sm: 'max-w-md',
		md: 'max-w-xl',
		lg: 'max-w-3xl',
		xl: 'max-w-5xl'
	};
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
	<div class="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
		<div
			class="absolute inset-0 bg-black/75 backdrop-blur-sm"
			role="presentation"
			onclick={close}
		></div>
		<div
			bind:this={panel}
			tabindex="-1"
			role="dialog"
			aria-modal="true"
			aria-label={title}
			class={cn(
				'panel relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl p-5 shadow-2xl outline-none sm:rounded-2xl sm:p-7',
				sizes[size],
				className
			)}
		>
			<div class="flex items-start justify-between gap-4">
				<div>
					<h2 class="text-xl font-semibold tracking-tight text-lab-text">{title}</h2>
					{#if description}
						<p class="mt-1 text-sm leading-relaxed text-lab-muted">{description}</p>
					{/if}
				</div>
				{#if dismissible}
					<Button variant="ghost" size="icon" onclick={close} aria-label="Close dialog">
						<X size={18} />
					</Button>
				{/if}
			</div>
			<div class="mt-5">
				{@render children?.()}
			</div>
			{#if footer}
				<div
					class="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-lab-line pt-4"
				>
					{@render footer()}
				</div>
			{/if}
		</div>
	</div>
{/if}
