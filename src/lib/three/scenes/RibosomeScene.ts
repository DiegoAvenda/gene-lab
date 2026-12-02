import * as THREE from 'three';
import { LabScene, clearGroup } from '../core/LabScene';
import { LAB } from '../core/materials';
import { getAminoAcid, type AminoAcidCode } from '$lib/game-engine/amino-acids/amino-acids';
import { splitCodons } from '$lib/game-engine/genetics/codons';
import {
	createAminoToken,
	createBaseBead,
	createOrganicBlob,
	createTextSprite,
	createTube
} from '../core/objects';
import { easeInOutCubic, easeOutCubic } from '../core/animator';
import type { RibosomeSceneState, TranslationPhase } from './types';

const CODON_STEP = 1.0;
const A_SITE = 1.0;
const P_SITE = 0;
const E_SITE = -1.0;

/**
 * Lesson 4 — a simplified but mechanically faithful ribosome view. The mRNA
 * slides through the small subunit; the A, P and E sites are labelled. The
 * selected tRNA docks in the A site, the chain grows in the P site, and a
 * release factor terminates translation at a stop codon.
 */
export class RibosomeScene extends LabScene {
	private state: RibosomeSceneState = {
		mrna: '',
		codonIndex: 0,
		phase: 'load',
		selectedTrna: null,
		chain: [],
		terminated: false,
		errorNonce: 0
	};
	private root = new THREE.Group();
	private backgroundGroup = new THREE.Group();
	private trnaGroup = new THREE.Group();
	private chainGroup = new THREE.Group();
	private markerGroup = new THREE.Group();
	private ready = false;
	private signature = '';
	private previousPhase: TranslationPhase | null = null;
	private previousError = 0;
	private aRing: THREE.Mesh | null = null;

	constructor() {
		super({ camera: [0, 0.35, 12.4], lookAt: [0, 0.5, 0], fov: 42 });
		this.scene.add(this.root);
	}

	override mount(container: HTMLElement): void {
		super.mount(container);
		this.ready = true;
		this.build();
	}

	update(state: unknown): void {
		this.state = state as RibosomeSceneState;
		if (this.ready) this.build();
	}

	private build(): void {
		const signature = [
			this.state.mrna,
			this.state.codonIndex,
			this.state.phase,
			this.state.selectedTrna?.anticodon ?? '',
			this.state.selectedTrna?.aminoAcid ?? '',
			this.state.chain.join(''),
			this.state.terminated,
			this.state.errorNonce
		].join('|');
		if (signature === this.signature) return;
		this.signature = signature;

		clearGroup(this.backgroundGroup);
		clearGroup(this.trnaGroup);
		clearGroup(this.chainGroup);
		clearGroup(this.markerGroup);
		this.root.clear();
		this.root.add(this.backgroundGroup, this.markerGroup, this.chainGroup, this.trnaGroup);
		this.aRing = null;

		this.buildRibosome();
		this.buildMrna();
		this.buildSites();
		this.buildChain();
		this.buildTrna();

		const errorChanged = this.state.errorNonce !== this.previousError;
		if (errorChanged && this.state.errorNonce > 0 && this.aRing) {
			this.flashA();
		}
		this.previousError = this.state.errorNonce;
		this.previousPhase = this.state.phase;
	}

	private buildRibosome(): void {
		const large = createOrganicBlob({
			color: LAB.violet,
			radius: 2.15,
			seed: 7,
			opacity: 0.17,
			detail: 2
		});
		large.position.set(0, 1.75, -0.2);
		large.scale.set(1.65, 0.95, 1);
		this.backgroundGroup.add(large);

		const small = createOrganicBlob({
			color: LAB.sky,
			radius: 1.75,
			seed: 12,
			opacity: 0.19,
			detail: 2
		});
		small.position.set(0, -1.15, -0.15);
		small.scale.set(1.55, 0.72, 1);
		this.backgroundGroup.add(small);

		const largeLabel = createTextSprite('large subunit', {
			color: LAB.violet,
			scale: 1.8,
			fontSize: 28,
			background: null
		});
		largeLabel.position.set(-2.9, 2.6, 0);
		this.backgroundGroup.add(largeLabel);

		const smallLabel = createTextSprite('small subunit', {
			color: LAB.sky,
			scale: 1.8,
			fontSize: 28,
			background: null
		});
		smallLabel.position.set(-2.9, -1.75, 0);
		this.backgroundGroup.add(smallLabel);
	}

	private buildMrna(): void {
		const codons = splitCodons(this.state.mrna);
		const start = Math.max(0, Math.min(this.state.codonIndex - 1, Math.max(0, codons.length - 3)));

		for (let index = start; index < Math.min(codons.length, start + 4); index += 1) {
			const codon = codons[index];
			const centre = A_SITE + (index - this.state.codonIndex) * CODON_STEP;
			const isCurrent = index === this.state.codonIndex;
			const isStop = codon === 'UAA' || codon === 'UAG' || codon === 'UGA';

			['-0.3', '0', '0.3'].forEach((offset, baseIndex) => {
				const bead = createBaseBead(codon[baseIndex] ?? '·', { radius: 0.19 });
				bead.position.set(centre + Number(offset), -0.05, 0.55);
				this.backgroundGroup.add(bead);
			});

			const label = createTextSprite(codon, {
				color: isCurrent ? (isStop ? LAB.rose : LAB.accent) : LAB.muted,
				scale: 0.85,
				fontSize: 30,
				background: isCurrent ? 'rgba(9,22,28,0.9)' : null
			});
			label.position.set(centre, -0.62, 0.55);
			this.backgroundGroup.add(label);
		}

		const mrnaLabel = createTextSprite('5′  mRNA  → 3′', {
			color: LAB.rose,
			scale: 1.7,
			fontSize: 28,
			background: null
		});
		mrnaLabel.position.set(-3.7, 0.35, 0.55);
		this.backgroundGroup.add(mrnaLabel);
	}

	private buildSites(): void {
		const sites: { id: string; x: number; label: string; color: string }[] = [
			{ id: 'E', x: E_SITE, label: 'E', color: LAB.faint },
			{ id: 'P', x: P_SITE, label: 'P', color: LAB.amber },
			{ id: 'A', x: A_SITE, label: 'A', color: LAB.accent }
		];

		for (const site of sites) {
			const ring = new THREE.Mesh(
				new THREE.TorusGeometry(0.52, 0.025, 8, 48),
				new THREE.MeshBasicMaterial({
					color: site.color,
					transparent: true,
					opacity: site.id === 'A' ? 0.75 : 0.32
				})
			);
			ring.position.set(site.x, -0.05, 0.7);
			ring.scale.set(1.45, 0.62, 1);
			this.markerGroup.add(ring);
			if (site.id === 'A') this.aRing = ring;

			const label = createTextSprite(site.label, {
				color: site.color,
				scale: 0.68,
				fontSize: 46,
				background: 'rgba(7,12,18,0.8)'
			});
			label.position.set(site.x, 0.55, 0.7);
			this.markerGroup.add(label);
		}

		const aLabel = createTextSprite('A site', {
			color: LAB.accent,
			scale: 1.1,
			fontSize: 26,
			background: null
		});
		aLabel.position.set(A_SITE, 0.95, 0.7);
		this.markerGroup.add(aLabel);
	}

	private buildChain(): void {
		const chain = this.state.chain;
		if (chain.length === 0) {
			const empty = createTextSprite('P site — growing chain', {
				color: LAB.faint,
				scale: 1.9,
				fontSize: 26,
				background: null
			});
			empty.position.set(-0.2, 0.55, 0.35);
			this.chainGroup.add(empty);
			return;
		}

		const lift = this.state.terminated ? 1.1 : 0;
		const points: THREE.Vector3[] = [];
		chain.forEach((code, index) => {
			const amino = getAminoAcid(code as AminoAcidCode);
			const y = 0.35 + lift + index * 0.46;
			const token = createAminoToken(amino.threeLetter, amino.color, 0.2);
			token.position.set(P_SITE - 0.1, y, 0.25);
			this.chainGroup.add(token);
			points.push(new THREE.Vector3(P_SITE - 0.1, y, 0.25));
		});
		if (points.length > 1) {
			this.chainGroup.add(createTube(points, 0.035, LAB.amber, 0.7));
		}

		const chainLabel = createTextSprite(
			this.state.terminated ? 'polypeptide released' : 'growing polypeptide',
			{
				color: this.state.terminated ? LAB.good : LAB.amber,
				scale: 1.85,
				fontSize: 26,
				background: null
			}
		);
		chainLabel.position.set(-1.3, 0.35 + lift + chain.length * 0.46 + 0.35, 0.2);
		this.chainGroup.add(chainLabel);
	}

	private buildTrna(): void {
		const { phase, selectedTrna } = this.state;

		if (phase === 'terminate' || phase === 'done' || this.state.terminated) {
			this.buildReleaseFactor();
			return;
		}
		if (!selectedTrna) return;

		const fromSelect = this.previousPhase === 'select';
		const startX = fromSelect ? 2.9 : A_SITE;
		const targetX = phase === 'select' ? 2.9 : phase === 'translocate' ? 0 : A_SITE;
		const startY = fromSelect ? 1.55 : 0.35;
		const targetY = phase === 'select' ? 1.55 : 0.35;

		const trna = this.createTrna(
			selectedTrna.anticodon,
			selectedTrna.aminoAcid,
			phase === 'select' ? 0.65 : 1
		);
		trna.position.set(startX, startY, 0);
		this.trnaGroup.add(trna);

		if (startX !== targetX || startY !== targetY) {
			const from = { x: startX, y: startY };
			this.animator.add({
				duration: 0.75,
				ease: easeOutCubic,
				onUpdate: (t) => {
					trna.position.x = from.x + (targetX - from.x) * t;
					trna.position.y = from.y + (targetY - from.y) * t;
				}
			});
		}

		if (phase === 'bond') {
			this.animator.add({
				duration: 0.5,
				ease: easeInOutCubic,
				onUpdate: (t) => {
					trna.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.06);
				}
			});
		}
	}

	private createTrna(anticodon: string, aminoAcid: string | null, opacity: number): THREE.Group {
		const group = new THREE.Group();
		const backbone = createTube(
			[
				new THREE.Vector3(0, 0.12, 0.15),
				new THREE.Vector3(-0.35, 0.55, 0.1),
				new THREE.Vector3(-0.55, 1.15, 0.05),
				new THREE.Vector3(-0.15, 1.7, 0),
				new THREE.Vector3(-0.55, 1.95, 0)
			],
			0.075,
			LAB.sky,
			opacity
		);
		group.add(backbone);

		anticodon.split('').forEach((base, index) => {
			const bead = createBaseBead(base, { radius: 0.15 });
			bead.position.set((index - 1) * 0.26, 0.02, 0.36);
			group.add(bead);
		});

		if (aminoAcid) {
			const amino = getAminoAcid(aminoAcid as AminoAcidCode);
			const token = createAminoToken(amino.threeLetter, amino.color, 0.24);
			token.position.set(-0.72, 2.05, 0);
			group.add(token);
		}

		const anticodonLabel = createTextSprite(`anticodon ${anticodon}`, {
			color: LAB.sky,
			scale: 1.45,
			fontSize: 26,
			background: null
		});
		anticodonLabel.position.set(-0.4, 1.32, 0.15);
		group.add(anticodonLabel);
		return group;
	}

	private buildReleaseFactor(): void {
		const factor = createOrganicBlob({
			color: LAB.amber,
			radius: 0.42,
			seed: 21,
			opacity: 0.55,
			detail: 1
		});
		factor.position.set(A_SITE, 0.62, 0.35);
		this.trnaGroup.add(factor);
		const label = createTextSprite('release factor', {
			color: LAB.amber,
			scale: 1.55,
			fontSize: 26,
			background: null
		});
		label.position.set(A_SITE + 0.25, 1.25, 0.35);
		this.trnaGroup.add(label);

		const stopLabel = createTextSprite('STOP — no tRNA', {
			color: LAB.rose,
			scale: 1.6,
			fontSize: 26,
			background: null
		});
		stopLabel.position.set(A_SITE, -0.72, 0.6);
		this.trnaGroup.add(stopLabel);
	}

	private flashA(): void {
		if (!this.aRing) return;
		const material = this.aRing.material as THREE.MeshBasicMaterial;
		const original = material.color.clone();
		material.color.set(LAB.rose);
		this.animator.add({
			duration: 0.6,
			onUpdate: (t) => {
				material.color.copy(original).lerp(new THREE.Color(LAB.rose), 1 - t);
			}
		});
		const shake = this.trnaGroup.position.clone();
		this.animator.add({
			duration: 0.45,
			onUpdate: (t) => {
				this.trnaGroup.position.x = shake.x + Math.sin(t * Math.PI * 6) * 0.1 * (1 - t);
			},
			onComplete: () => this.trnaGroup.position.copy(shake)
		});
	}

	protected override onFrame(dt: number, elapsed: number): void {
		void dt;
		if (this.aRing) {
			const material = this.aRing.material as THREE.MeshBasicMaterial;
			if (this.previousPhase !== 'terminate' && this.previousPhase !== 'done') {
				material.opacity = 0.55 + Math.sin(elapsed * 2.2) * 0.18;
			}
		}
		this.backgroundGroup.rotation.z = Math.sin(elapsed * 0.22) * 0.012;
	}
}
