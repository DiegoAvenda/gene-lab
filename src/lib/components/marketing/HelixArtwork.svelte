<script lang="ts">
	const rungs = [
		{ y: 96, left: 92, right: 190, color: '#34d399', label: 'A', label2: 'T' },
		{ y: 130, left: 118, right: 216, color: '#f2b84b', label: 'T', label2: 'A' },
		{ y: 164, left: 152, right: 240, color: '#56b8f5', label: 'C', label2: 'G' },
		{ y: 198, left: 188, right: 254, color: '#9b8cff', label: 'G', label2: 'C' },
		{ y: 232, left: 216, right: 260, color: '#34d399', label: 'A', label2: 'T' },
		{ y: 266, left: 232, right: 256, color: '#f2b84b', label: 'T', label2: 'A' },
		{ y: 300, left: 228, right: 240, color: '#56b8f5', label: 'C', label2: 'G' },
		{ y: 334, left: 208, right: 252, color: '#9b8cff', label: 'G', label2: 'C' },
		{ y: 368, left: 176, right: 262, color: '#34d399', label: 'A', label2: 'T' },
		{ y: 402, left: 138, right: 244, color: '#f2b84b', label: 'T', label2: 'A' }
	];
</script>

<div class="relative mx-auto w-full max-w-[540px]">
	<div class="absolute inset-8 rounded-full bg-accent/[0.07] blur-3xl"></div>
	<svg
		viewBox="0 0 380 500"
		class="relative w-full drop-shadow-[0_0_40px_rgba(69,224,200,0.12)]"
		role="img"
		aria-label="Stylised DNA double helix with labelled base pairs"
	>
		<defs>
			<linearGradient id="strand-a" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#45e0c8" />
				<stop offset="0.55" stop-color="#56b8f5" />
				<stop offset="1" stop-color="#9b8cff" />
			</linearGradient>
			<linearGradient id="strand-b" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#9b8cff" />
				<stop offset="0.5" stop-color="#45e0c8" />
				<stop offset="1" stop-color="#56b8f5" />
			</linearGradient>
			<radialGradient id="node-glow">
				<stop offset="0" stop-color="#ffffff" stop-opacity="0.9" />
				<stop offset="0.55" stop-color="#45e0c8" stop-opacity="0.5" />
				<stop offset="1" stop-color="#45e0c8" stop-opacity="0" />
			</radialGradient>
			<filter id="soft">
				<feGaussianBlur stdDeviation="4" />
			</filter>
		</defs>

		<g opacity="0.28" stroke="#2a4a52" fill="none">
			<ellipse cx="190" cy="250" rx="168" ry="200" stroke-dasharray="2 7" />
			<ellipse cx="190" cy="250" rx="140" ry="170" stroke-dasharray="2 9" />
			<ellipse cx="190" cy="250" rx="112" ry="140" stroke-dasharray="2 11" />
		</g>

		<g stroke="url(#strand-a)" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.95">
			<path d="M108 44 C 250 110, 250 170, 108 250 C 250 330, 250 390, 108 456" />
		</g>
		<g stroke="url(#strand-b)" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.95">
			<path d="M272 44 C 130 110, 130 170, 272 250 C 130 330, 130 390, 272 456" />
		</g>

		{#each rungs as rung, i}
			<g class="helix-rung" style={`--i:${i}`}>
				<line
					x1={rung.left}
					y1={rung.y}
					x2={rung.right}
					y2={rung.y}
					stroke={rung.color}
					stroke-opacity="0.34"
					stroke-width="2"
				/>
				<circle cx={rung.left} cy={rung.y} r="8" fill={rung.color} opacity="0.9" />
				<circle cx={rung.right} cy={rung.y} r="8" fill={rung.color} opacity="0.55" />
				<text
					x={rung.left}
					y={rung.y + 3}
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="8"
					fill="#04100e"
					font-weight="700">{rung.label}</text
				>
				<text
					x={rung.right}
					y={rung.y + 3}
					text-anchor="middle"
					font-family="JetBrains Mono, monospace"
					font-size="8"
					fill="#04100e"
					font-weight="700">{rung.label2}</text
				>
			</g>
		{/each}

		<circle cx="272" cy="44" r="26" fill="url(#node-glow)" filter="url(#soft)" />
		<circle cx="108" cy="456" r="26" fill="url(#node-glow)" filter="url(#soft)" />
	</svg>

	<div
		class="panel absolute top-10 left-0 rounded-xl px-3.5 py-2.5 backdrop-blur sm:-left-6"
		style="animation: float 7s ease-in-out infinite"
	>
		<p class="micro-label">Codon 02</p>
		<p class="mt-1 font-mono text-sm text-accent">GGC</p>
		<p class="text-[10px] text-lab-faint">Glycine</p>
	</div>

	<div
		class="panel absolute right-0 bottom-16 rounded-xl px-3.5 py-2.5 backdrop-blur sm:-right-4"
		style="animation: float 9s ease-in-out infinite 1s"
	>
		<p class="micro-label">Ribosome</p>
		<p class="mt-1 font-mono text-sm text-lab-text">70S</p>
		<p class="text-[10px] text-lab-faint">30S + 50S</p>
	</div>

	<div
		class="panel absolute -bottom-2 left-4 rounded-xl px-3.5 py-2.5 backdrop-blur sm:left-10"
		style="animation: float 8s ease-in-out infinite 0.5s"
	>
		<p class="micro-label">Peptide</p>
		<p class="mt-1 font-mono text-sm tracking-[0.2em] text-lab-text">M–G–F</p>
		<p class="text-[10px] text-lab-faint">3 amino acids</p>
	</div>
</div>

<style>
	@keyframes float {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-9px);
		}
	}

	.helix-rung {
		animation: rung-pulse 4s ease-in-out infinite;
		animation-delay: calc(var(--i) * 0.18s);
		transform-origin: center;
	}

	@keyframes rung-pulse {
		0%,
		100% {
			opacity: 0.55;
		}
		50% {
			opacity: 1;
		}
	}
</style>
