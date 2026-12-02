import * as THREE from 'three';
import { LabScene, clearGroup } from '../core/LabScene';
import { LAB } from '../core/materials';
import { getAminoAcid, type AminoAcidCode } from '$lib/game-engine/amino-acids/amino-acids';
import {
	createAminoToken,
	createBaseBead,
	createBondLine,
	createTextSprite,
	createTube
} from '../core/objects';
import type { CodonSceneState } from './types';

const BASE_SPACING = 0.6;
const CODON_GAP = 0.45;

function isAminoCode(value: string): boolean {
	return value.length === 1 && value !== 'STOP';
}

/**
 * Lesson 3 — the mRNA is shown as a continuous strand until the learner
 * groups it into codons. Every decoded codon receives its amino-acid token.
 */
export class CodonScene extends LabScene {
	private state: CodonSceneState = {
		mrna: '',
		boundaries: [],
		assignments: {},
		selectedCodon: null,
		grouped: false
	};
	private root = new THREE.Group();
	private strandGroup = new THREE.Group();
	private decodeGroup = new THREE.Group();
	private ready = false;
	private signature = '';
	private selectedPulse: THREE.Object3D | null = null;

	constructor() {
		super({ camera: [0, 0.4, 10.6], lookAt: [0, -0.15, 0], fov: 42 });
		this.scene.add(this.root);
	}

	override mount(container: HTMLElement): void {
		super.mount(container);
		this.ready = true;
		this.build();
	}

	update(state: unknown): void {
		this.state = state as CodonSceneState;
		if (this.ready) this.build();
	}

	private build(): void {
		const signature = [
			this.state.mrna,
			this.state.grouped,
			this.state.boundaries.join(','),
			JSON.stringify(this.state.assignments),
			this.state.selectedCodon
		].join('|');
		if (signature === this.signature) return;
		this.signature = signature;

		clearGroup(this.strandGroup);
		clearGroup(this.decodeGroup);
		this.root.clear();
		this.root.add(this.strandGroup, this.decodeGroup);
		this.selectedPulse = null;

		const bases = this.state.mrna.split('');
		const positions = this.codonAwarePositions(bases.length);
		const width = positions.length ? positions[positions.length - 1] - positions[0] : 0;
		const basis = positions.length ? positions[0] : 0;

		const strandPoints: THREE.Vector3[] = [];
		bases.forEach((base, index) => {
			const x = positions[index];
			const bead = createBaseBead(base, { radius: 0.24 });
			bead.position.set(x, 0.55, 0);
			this.strandGroup.add(bead);
			strandPoints.push(new THREE.Vector3(x, 0.55, 0));
		});
		if (strandPoints.length > 1) {
			this.strandGroup.add(createTube(strandPoints, 0.04, LAB.rose, 0.5));
		}

		const endLabelLeft = createTextSprite("5'", {
			color: LAB.rose,
			scale: 0.9,
			fontSize: 38,
			background: null
		});
		endLabelLeft.position.set(basis - 0.65, 0.55, 0);
		this.strandGroup.add(endLabelLeft);
		const endLabelRight = createTextSprite("3'", {
			color: LAB.rose,
			scale: 0.9,
			fontSize: 38,
			background: null
		});
		endLabelRight.position.set(basis + width + 0.65, 0.55, 0);
		this.strandGroup.add(endLabelRight);

		if (this.state.grouped) {
			for (let offset = 0; offset < bases.length; offset += 3) {
				const codon = this.state.mrna.slice(offset, offset + 3);
				if (codon.length < 3) break;
				const startX = positions[offset];
				const endX = positions[Math.min(offset + 2, positions.length - 1)];
				const centreX = (startX + endX) / 2;
				const isSelected = this.state.selectedCodon === codon;

				if (isSelected) {
					const ring = new THREE.Mesh(
						new THREE.TorusGeometry(0.82, 0.03, 8, 64),
						new THREE.MeshBasicMaterial({ color: LAB.accent, transparent: true, opacity: 0.8 })
					);
					ring.position.set(centreX, 0.55, -0.12);
					ring.scale.set(1.2, 0.85, 1);
					this.strandGroup.add(ring);
					this.selectedPulse = ring;
				}

				const assignment = this.state.assignments[codon];
				const tokenY = -0.85;
				if (assignment) {
					if (assignment === 'STOP') {
						const stop = createTextSprite('STOP', {
							color: LAB.rose,
							scale: 1.15,
							fontSize: 48
						});
						stop.position.set(centreX, tokenY, 0);
						this.decodeGroup.add(stop);
					} else if (isAminoCode(assignment)) {
						const amino = getAminoAcid(assignment as AminoAcidCode);
						const token = createAminoToken(amino.threeLetter, amino.color, 0.3);
						token.position.set(centreX, tokenY, 0);
						this.decodeGroup.add(token);
						const name = createTextSprite(amino.name, {
							color: LAB.muted,
							scale: 0.95,
							fontSize: 30,
							background: null
						});
						name.position.set(centreX, tokenY - 0.5, 0);
						this.decodeGroup.add(name);
					}
				} else {
					const placeholder = createTextSprite('?', {
						color: LAB.faint,
						scale: 0.8,
						fontSize: 44,
						background: 'rgba(11,19,27,0.6)'
					});
					placeholder.position.set(centreX, tokenY, 0);
					this.decodeGroup.add(placeholder);
				}

				const codonLabel = createTextSprite(codon, {
					color: isSelected ? LAB.accent : LAB.muted,
					scale: 0.95,
					fontSize: 30,
					background: null
				});
				codonLabel.position.set(centreX, -0.2, 0);
				this.decodeGroup.add(codonLabel);

				if (offset + 3 < bases.length) {
					const dividerX = (positions[offset + 2] + positions[offset + 3]) / 2;
					this.strandGroup.add(
						createBondLine(
							new THREE.Vector3(dividerX, -0.35, 0),
							new THREE.Vector3(dividerX, 1.35, 0),
							'#2b5666',
							0.5
						)
					);
				}
			}
		} else {
			const hint = createTextSprite('continuous mRNA — find the reading frame', {
				color: LAB.muted,
				scale: 3.2,
				fontSize: 30,
				background: null
			});
			hint.position.set(0, -0.6, 0);
			this.decodeGroup.add(hint);
		}

		const caption = createTextSprite('codon = 3 nucleotides = one instruction', {
			color: LAB.faint,
			scale: 3.4,
			fontSize: 28,
			background: null
		});
		caption.position.set(0, -1.9, 0);
		this.decodeGroup.add(caption);
	}

	/** Gives each codon a little breathing room once the strand is grouped. */
	private codonAwarePositions(length: number): number[] {
		const positions: number[] = [];
		let x = 0;
		for (let index = 0; index < length; index += 1) {
			if (index > 0) {
				x += BASE_SPACING;
				if (this.state.grouped && index % 3 === 0) x += CODON_GAP;
			}
			positions.push(x);
		}
		const width = positions.length ? positions[positions.length - 1] : 0;
		const shift = width / 2;
		return positions.map((position) => position - shift);
	}

	protected override onFrame(dt: number, elapsed: number): void {
		void dt;
		if (this.selectedPulse) {
			const scale = 1 + Math.sin(elapsed * 3) * 0.06;
			this.selectedPulse.scale.x = 1.2 * scale;
			this.selectedPulse.scale.y = 0.85 * scale;
		}
	}
}
