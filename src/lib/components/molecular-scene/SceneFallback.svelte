<script lang="ts">
	import type { SceneKind } from '$lib/three/scenes/types';

	let { kind, state }: { kind: SceneKind; state: unknown } = $props();

	const BASE_COLORS: Record<string, string> = {
		A: '#34d399',
		T: '#f2b84b',
		C: '#56b8f5',
		G: '#9b8cff',
		U: '#fb7185'
	};

	function colour(base: string): string {
		return BASE_COLORS[base] ?? '#5a7080';
	}

	const s = $derived(state as Record<string, unknown>);
</script>

<div class="lab-grid absolute inset-0 grid place-items-center p-6">
	<svg viewBox="0 0 360 230" class="h-full w-full" role="presentation">
		<defs>
			<radialGradient id="fallback-glow" cx="50%" cy="40%" r="60%">
				<stop offset="0%" stop-color="#45e0c8" stop-opacity="0.16" />
				<stop offset="100%" stop-color="#070c12" stop-opacity="0" />
			</radialGradient>
		</defs>
		<rect width="360" height="230" fill="url(#fallback-glow)" />

		{#if kind === 'dna'}
			{@const template = String(s.template ?? 'TACCCGAA')}
			{@const partner = (s.partner as (string | null)[]) ?? []}
			{@const selectedIndex = typeof s.selectedIndex === 'number' ? s.selectedIndex : -1}
			{@const errorIndex = typeof s.errorIndex === 'number' ? s.errorIndex : -1}
			{@const strandA = template
				.split('')
				.map((_, i) => {
					const x = 48 + i * 38;
					const y = 112 + Math.sin(i * 0.72 - 0.5) * 40;
					return `${i === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`;
				})
				.join(' ')}
			{@const strandB = template
				.split('')
				.map((_, i) => {
					const x = 48 + i * 38;
					const y = 112 + Math.sin(i * 0.72 - 0.5 + 2.48) * 40;
					return `${i === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`;
				})
				.join(' ')}

			<path d={strandA} fill="none" stroke="#38d9c0" stroke-width="3" opacity="0.85" />
			<path
				d={strandB}
				fill="none"
				stroke={s.complete ? '#67b7ff' : '#2c4c5e'}
				stroke-width="3"
				stroke-dasharray={s.complete ? undefined : '5 4'}
				opacity="0.85"
			/>

			<text x="16" y="78" font-size="8" font-family="monospace" fill="#38d9c0">3′</text>
			<text x="334" y="138" font-size="8" font-family="monospace" fill="#38d9c0">5′</text>
			<text x="16" y="148" font-size="8" font-family="monospace" fill="#67b7ff">5′</text>
			<text x="334" y="88" font-size="8" font-family="monospace" fill="#67b7ff">3′</text>

			{#each template.split('') as base, index}
				{@const x = 48 + index * 38}
				{@const yA = 112 + Math.sin(index * 0.72 - 0.5) * 40}
				{@const yB = 112 + Math.sin(index * 0.72 - 0.5 + 2.48) * 40}
				{@const p = partner[index]}
				{@const isError = errorIndex === index}
				{@const isSelected = selectedIndex === index}
				{@const isGC = base === 'C' || base === 'G'}
				{@const isValidPair =
					p !== null &&
					((base === 'A' && p === 'T') ||
						(base === 'T' && p === 'A') ||
						(base === 'C' && p === 'G') ||
						(base === 'G' && p === 'C'))}
				{@const bondOffsets = isGC ? [-4.2, 0, 4.2] : [-2.6, 2.6]}
				{@const socketSign = yB >= yA ? -1 : 1}

				{#if p && isValidPair && !isError}
					{#each bondOffsets as dx}
						<line
							x1={x + dx}
							y1={yA}
							x2={x + dx}
							y2={yB}
							stroke={isGC ? '#9cb8ff' : '#7ee8c7'}
							stroke-width="1.5"
							stroke-dasharray="3.5 2.5"
							opacity="0.9"
						/>
					{/each}
				{:else if p}
					<line
						x1={x}
						y1={yA}
						x2={x}
						y2={yB}
						stroke="#fb7185"
						stroke-width="1.8"
						stroke-dasharray="2 3"
						opacity="0.95"
					/>
				{:else}
					<line
						x1={x}
						y1={yA}
						x2={x}
						y2={yB}
						stroke="#20323d"
						stroke-dasharray="2 4"
						opacity="0.6"
					/>
				{/if}

				<circle cx={x} cy={yA} r="10.5" fill={colour(base)} opacity="0.95" />
				<text
					{x}
					y={yA + 3.5}
					text-anchor="middle"
					font-size="9"
					font-family="monospace"
					font-weight="700"
					fill="#04100e">{base}</text
				>

				{#if isSelected && !s.complete}
					<circle
						cx={x}
						cy={yB}
						r="13.5"
						fill="none"
						stroke="#45e0c8"
						stroke-width="1.5"
						opacity="0.85"
					/>
				{/if}

				{#if p}
					<circle cx={x} cy={yB} r="10.5" fill={isError ? '#fb7185' : colour(p)} opacity="0.95" />
					<text
						{x}
						y={yB + 3.5}
						text-anchor="middle"
						font-size="9"
						font-family="monospace"
						font-weight="700"
						fill="#04100e">{p}</text
					>
				{:else}
					<line
						x1={x}
						y1={yB}
						x2={x}
						y2={yB + socketSign * 6}
						stroke={isSelected ? '#45e0c8' : '#3d6378'}
						stroke-width="2"
						opacity="0.8"
					/>
					<circle
						cx={x}
						cy={yB + socketSign * 8}
						r="5.5"
						fill="#0b151e"
						stroke={isSelected ? '#45e0c8' : '#4c748c'}
						stroke-width="1.6"
					/>
				{/if}
			{/each}

			<text
				x="180"
				y="196"
				text-anchor="middle"
				font-size="8"
				font-family="monospace"
				fill="#5a7080"
				letter-spacing="1.6">3′→5′ TEMPLATE · 5′→3′ PARTNER · 2D DOUBLE-HELIX PROJECTION</text
			>
			<text
				x="180"
				y="211"
				text-anchor="middle"
				font-size="7"
				font-family="monospace"
				fill="#475c6b"
				letter-spacing="1.2">EDUCATIONAL MOLECULAR MODEL</text
			>
		{:else if kind === 'transcription'}
			{@const template = String(s.template ?? 'TACCCGAAAATT')}
			{@const built = (s.built as (string | null)[]) ?? []}
			{#each template.split('') as base, index}
				{@const x = 28 + index * 25.5}
				<circle cx={x} cy="78" r="9" fill={colour(base)} opacity="0.9" />
				<text {x} y="81" text-anchor="middle" font-size="8" font-family="monospace" fill="#04100e"
					>{base}</text
				>
				{#if built[index]}
					<line x1={x} y1="87" x2={x} y2="117" stroke="#2b5666" />
					<circle cx={x} cy="126" r="9" fill={colour(built[index] as string)} opacity="0.9" />
					<text
						{x}
						y="129"
						text-anchor="middle"
						font-size="8"
						font-family="monospace"
						fill="#04100e">{built[index]}</text
					>
				{:else}
					<circle cx={x} cy="126" r="9" fill="none" stroke="#20323d" stroke-dasharray="2 3" />
				{/if}
			{/each}
			<ellipse
				cx={28 + Math.min(built.filter(Boolean).length, 12) * 25.5}
				cy="102"
				rx="20"
				ry="30"
				fill="#9b8cff"
				opacity="0.18"
				stroke="#9b8cff"
				stroke-opacity="0.4"
			/>
			<text
				x="180"
				y="196"
				text-anchor="middle"
				font-size="9"
				font-family="monospace"
				fill="#5a7080"
				letter-spacing="1.5">DNA TEMPLATE → mRNA</text
			>
		{:else if kind === 'codons'}
			{@const mrna = String(s.mrna ?? 'AUGGGCUUUUAA')}
			{@const grouped = Boolean(s.grouped)}
			{#each mrna.split('') as base, index}
				{@const x = 42 + index * 22 + (grouped ? Math.floor(index / 3) * 8 : 0)}
				<circle cx={x} cy="82" r="8" fill={colour(base)} opacity="0.9" />
				<text {x} y="85" text-anchor="middle" font-size="7" font-family="monospace" fill="#04100e"
					>{base}</text
				>
			{/each}
			{#if grouped}
				{#each ['AUG', 'GGC', 'UUU', 'UAA'] as codon, index}
					<g>
						<rect
							x={31 + index * 74}
							y="105"
							width="56"
							height="22"
							rx="5"
							fill="#0e1922"
							stroke="#1b2a36"
						/>
						<text
							x={59 + index * 74}
							y="120"
							text-anchor="middle"
							font-size="9"
							font-family="monospace"
							fill="#8399a8">{codon}</text
						>
						<text
							x={59 + index * 74}
							y="146"
							text-anchor="middle"
							font-size="9"
							font-family="monospace"
							fill={codon === 'UAA' ? '#fb7185' : '#45e0c8'}
							>{codon === 'UAA'
								? 'STOP'
								: ((s.assignments as Record<string, string>)?.[codon] ?? '?')}</text
						>
					</g>
				{/each}
			{/if}
			<text
				x="180"
				y="196"
				text-anchor="middle"
				font-size="9"
				font-family="monospace"
				fill="#5a7080"
				letter-spacing="1.5">CODON = 3 NUCLEOTIDES</text
			>
		{:else if kind === 'ribosome'}
			<ellipse
				cx="180"
				cy="78"
				rx="108"
				ry="34"
				fill="#9b8cff"
				opacity="0.16"
				stroke="#9b8cff"
				stroke-opacity="0.28"
			/>
			<ellipse
				cx="180"
				cy="164"
				rx="96"
				ry="27"
				fill="#56b8f5"
				opacity="0.14"
				stroke="#56b8f5"
				stroke-opacity="0.26"
			/>
			<line x1="62" y1="124" x2="298" y2="124" stroke="#fb7185" stroke-width="2" opacity="0.45" />
			{#each ['AUG', 'GGC', 'UUU', 'UAA'] as codon, index}
				{@const x = 92 + index * 50}
				<rect
					x={x - 17}
					y="116"
					width="34"
					height="15"
					rx="3"
					fill="#fb7185"
					opacity={index === Number(s.codonIndex ?? 0) ? 0.7 : 0.28}
				/>
				<text {x} y="127" text-anchor="middle" font-size="7" font-family="monospace" fill="#fff"
					>{codon}</text
				>
			{/each}
			<circle cx="142" cy="124" r="6" fill="#f2b84b" opacity="0.6" />
			<circle cx="192" cy="124" r="6" fill="#45e0c8" opacity="0.75" />
			<path d="M192 118 L192 96 L176 82" fill="none" stroke="#56b8f5" stroke-width="2" />
			<circle cx="192" cy="118" r="4" fill="#34d399" />
			<text
				x="180"
				y="196"
				text-anchor="middle"
				font-size="9"
				font-family="monospace"
				fill="#5a7080"
				letter-spacing="1.5">A · P · E SITES</text
			>
		{:else if kind === 'protein'}
			{@const level = String(s.level ?? 'primary')}
			{#if level === 'primary'}
				{#each Array.from({ length: 12 }, (_, i) => i) as i}
					<circle
						cx={42 + i * 25}
						cy={112 + Math.sin(i * 0.9) * 14}
						r="8"
						fill={['#f2b84b', '#45e0c8', '#56b8f5', '#9b8cff'][i % 4]}
						opacity="0.85"
					/>
				{/each}
			{:else if level === 'secondary'}
				<path
					d="M60 120 C 90 60, 120 180, 150 120 C 180 60, 210 180, 240 120 C 270 60, 295 150, 310 120"
					fill="none"
					stroke="#45e0c8"
					stroke-width="5"
					opacity="0.8"
				/>
				<rect x="90" y="160" width="180" height="10" rx="5" fill="#56b8f5" opacity="0.45" />
			{:else if level === 'tertiary'}
				<path
					d="M180 50 C 260 70, 250 150, 190 165 C 130 180, 100 120, 140 80 C 170 52, 220 60, 210 100"
					fill="none"
					stroke="#f2b84b"
					stroke-width="5"
					opacity="0.8"
				/>
				<ellipse
					cx="180"
					cy="110"
					rx="68"
					ry="58"
					fill="#9b8cff"
					opacity="0.12"
					stroke="#9b8cff"
					stroke-opacity="0.3"
				/>
			{:else}
				{#each [[135, 85], [225, 85], [135, 150], [225, 150]] as [x, y], index}
					<circle
						cx={x}
						cy={y}
						r="26"
						fill={['#45e0c8', '#56b8f5', '#9b8cff', '#f2b84b'][index]}
						opacity="0.32"
						stroke={['#45e0c8', '#56b8f5', '#9b8cff', '#f2b84b'][index]}
						stroke-opacity="0.5"
					/>
				{/each}
				<line x1="135" y1="85" x2="225" y2="85" stroke="#8399a8" opacity="0.4" />
				<line x1="135" y1="150" x2="225" y2="150" stroke="#8399a8" opacity="0.4" />
			{/if}
			<text
				x="180"
				y="205"
				text-anchor="middle"
				font-size="9"
				font-family="monospace"
				fill="#5a7080"
				letter-spacing="1.5">{level.toUpperCase()} STRUCTURE</text
			>
		{:else}
			{@const view = String(s.view ?? 'structure')}
			{#if view === 'structure'}
				<path
					d="M70 160 C 95 90, 120 65, 155 95 C 190 125, 205 60, 240 80 C 270 98, 280 148, 305 120"
					fill="none"
					stroke="#45e0c8"
					stroke-width="4"
					opacity="0.85"
				/>
				{#each [70, 109, 148, 187, 226, 265, 305] as x, index}
					<circle cx={x} cy={index % 2 === 0 ? 145 : 90} r="4" fill="#9b8cff" opacity="0.65" />
				{/each}
				<text
					x="180"
					y="200"
					text-anchor="middle"
					font-size="9"
					font-family="monospace"
					fill="#5a7080"
					letter-spacing="1.5">PDB 1UCU · Cα BACKBONE</text
				>
			{:else}
				<rect x="20" y="150" width="320" height="14" rx="7" fill="#1d4f5c" opacity="0.3" />
				<circle cx="82" cy="142" r="12" fill="#9b8cff" opacity="0.5" />
				<path
					d="M96 142 C 118 110, 128 142, 148 128"
					fill="none"
					stroke="#f2b84b"
					stroke-width="5"
					opacity="0.7"
				/>
				<path
					d="M150 128 Q 190 92 230 110 T 310 100"
					fill="none"
					stroke="#45e0c8"
					stroke-width="5"
					opacity="0.75"
				/>
				{#each [168, 190, 212, 234, 256, 278] as x, index}
					<circle cx={x} cy={112 + (index % 2) * 10} r="4" fill="#45e0c8" opacity="0.8" />
				{/each}
				<text
					x="180"
					y="200"
					text-anchor="middle"
					font-size="9"
					font-family="monospace"
					fill="#5a7080"
					letter-spacing="1.5">SCHEMATIC FLAGELLUM ASSEMBLY</text
				>
			{/if}
		{/if}
	</svg>
</div>
