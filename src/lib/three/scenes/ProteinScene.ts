import * as THREE from 'three';
import { LabScene, clearGroup } from '../core/LabScene';
import { LAB } from '../core/materials';
import { getAminoAcid, type AminoAcidCode } from '$lib/game-engine/amino-acids/amino-acids';
import {
	createAminoToken,
	createBondLine,
	createOrganicBlob,
	createTextSprite,
	createTube
} from '../core/objects';
import { easeOutCubic } from '../core/animator';
import type { ProteinSceneState } from './types';

const DEMO_SEQUENCE: AminoAcidCode[] = ['M', 'G', 'F', 'L', 'K', 'A', 'V', 'T', 'E', 'G', 'S', 'R'];

/**
 * Lesson 5 — four conceptual representations of protein structure. These are
 * deliberately stylised teaching animations, not molecular dynamics.
 */
export class ProteinScene extends LabScene {
	private state: ProteinSceneState = { level: 'primary', placed: [] };
	private root = new THREE.Group();
	private model = new THREE.Group();
	private ready = false;
	private signature = '';

	constructor() {
		super({ camera: [0, 0.4, 11], lookAt: [0, 0, 0], fov: 42 });
		this.scene.add(this.root);
	}

	override mount(container: HTMLElement): void {
		super.mount(container);
		this.ready = true;
		this.build();
	}

	update(state: unknown): void {
		this.state = state as ProteinSceneState;
		if (this.ready) this.build();
	}

	private build(): void {
		const signature = [this.state.level, this.state.placed.join(',')].join('|');
		if (signature === this.signature) return;
		this.signature = signature;

		clearGroup(this.model);
		this.root.clear();
		this.root.add(this.model);

		switch (this.state.level) {
			case 'primary':
				this.buildPrimary();
				break;
			case 'secondary':
				this.buildSecondary();
				break;
			case 'tertiary':
				this.buildTertiary();
				break;
			case 'quaternary':
				this.buildQuaternary();
				break;
		}

		const captions: Record<ProteinSceneState['level'], string> = {
			primary: 'primary structure · amino acid sequence',
			secondary: 'secondary structure · local folding',
			tertiary: 'tertiary structure · one folded chain',
			quaternary: 'quaternary structure · multiple chains'
		};
		const caption = createTextSprite(captions[this.state.level], {
			color: LAB.accent,
			scale: 3.6,
			fontSize: 30
		});
		caption.position.set(0, -2.55, 0);
		this.root.add(caption);

		this.model.scale.setScalar(0.001);
		this.animator.add({
			duration: 0.7,
			ease: easeOutCubic,
			onUpdate: (t) => this.model.scale.setScalar(0.001 + t * 0.999)
		});
		this.root.rotation.y = -0.35;
	}

	private buildPrimary(): void {
		const points: THREE.Vector3[] = [];
		DEMO_SEQUENCE.forEach((code, index) => {
			const amino = getAminoAcid(code);
			const x = -3.55 + index * 0.64;
			const y = Math.sin(index * 0.9) * 0.38;
			const token = createAminoToken(amino.threeLetter, amino.color, 0.24);
			token.position.set(x, y, 0);
			this.model.add(token);
			points.push(new THREE.Vector3(x, y, 0));
		});
		this.model.add(createTube(points, 0.035, LAB.muted, 0.6));

		const nTerm = createTextSprite('N-terminus', {
			color: LAB.accent,
			scale: 1.5,
			fontSize: 28
		});
		nTerm.position.set(-3.6, 0.85, 0);
		this.model.add(nTerm);
		const cTerm = createTextSprite('C-terminus', {
			color: LAB.sky,
			scale: 1.5,
			fontSize: 28
		});
		cTerm.position.set(3.6, -0.85, 0);
		this.model.add(cTerm);
	}

	private buildSecondary(): void {
		const helixPoints: THREE.Vector3[] = [];
		for (let i = 0; i <= 90; i += 1) {
			const t = i / 90;
			const angle = t * Math.PI * 2 * 3;
			helixPoints.push(
				new THREE.Vector3(-1.7 + t * 3.4, Math.cos(angle) * 0.55, Math.sin(angle) * 0.55)
			);
		}
		this.model.add(createTube(helixPoints, 0.09, LAB.accent, 0.95));

		const sheet = new THREE.Mesh(
			new THREE.BoxGeometry(2.9, 0.12, 1.1),
			new THREE.MeshStandardMaterial({
				color: LAB.sky,
				emissive: new THREE.Color(LAB.sky).multiplyScalar(0.18),
				roughness: 0.35,
				metalness: 0.2
			})
		);
		sheet.position.set(0, -0.9, 0.2);
		sheet.rotation.z = -0.22;
		this.model.add(sheet);

		for (let i = -4; i <= 4; i += 1) {
			this.model.add(
				createBondLine(
					new THREE.Vector3(i * 0.32, 0.35, 0.1),
					new THREE.Vector3(i * 0.32, -0.7, 0.25),
					'#2b5666',
					0.35
				)
			);
		}

		const helixLabel = createTextSprite('α-helix', {
			color: LAB.accent,
			scale: 1.3,
			fontSize: 28
		});
		helixLabel.position.set(0, 1.15, 0);
		this.model.add(helixLabel);
		const sheetLabel = createTextSprite('β-sheet', {
			color: LAB.sky,
			scale: 1.3,
			fontSize: 28
		});
		sheetLabel.position.set(0, -1.35, 0);
		this.model.add(sheetLabel);
	}

	private buildTertiary(): void {
		const points: THREE.Vector3[] = [];
		for (let i = 0; i < 28; i += 1) {
			const t = i / 27;
			const angle = t * Math.PI * 5.2;
			const radius = 1.5 - t * 0.7;
			points.push(
				new THREE.Vector3(
					Math.cos(angle) * radius + Math.sin(t * 9) * 0.3,
					Math.sin(angle * 0.8) * 1.4 + Math.cos(t * 7) * 0.2,
					Math.sin(angle) * radius
				)
			);
		}
		this.model.add(createTube(points, 0.075, LAB.amber, 0.9));
		const envelope = createOrganicBlob({
			color: LAB.violet,
			radius: 1.85,
			seed: 3,
			opacity: 0.11,
			detail: 2
		});
		this.model.add(envelope);

		['hydrophobic core', 'hydrogen bonds', 'side-chain interactions'].forEach((label, index) => {
			const sprite = createTextSprite(label, {
				color: index === 0 ? LAB.amber : index === 1 ? LAB.accent : LAB.sky,
				scale: 1.5,
				fontSize: 24,
				background: null
			});
			sprite.position.set(0, 1.9 + index * 0.32, 0);
			this.model.add(sprite);
		});
	}

	private buildQuaternary(): void {
		const centres: THREE.Vector3[] = [
			new THREE.Vector3(-0.85, 0.65, 0),
			new THREE.Vector3(0.85, 0.65, 0),
			new THREE.Vector3(-0.85, -0.75, 0),
			new THREE.Vector3(0.85, -0.75, 0)
		];
		const colors = [LAB.accent, LAB.sky, LAB.violet, LAB.amber];
		centres.forEach((centre, index) => {
			const blob = createOrganicBlob({
				color: colors[index],
				radius: 0.82,
				seed: index + 5,
				opacity: 0.42,
				detail: 2
			});
			blob.position.copy(centre);
			this.model.add(blob);
		});
		this.model.add(createBondLine(centres[0], centres[1], LAB.muted, 0.4));
		this.model.add(createBondLine(centres[0], centres[2], LAB.muted, 0.4));
		this.model.add(createBondLine(centres[1], centres[3], LAB.muted, 0.4));
		this.model.add(createBondLine(centres[2], centres[3], LAB.muted, 0.4));
		this.model.add(createBondLine(centres[0], centres[3], LAB.muted, 0.18));

		const label = createTextSprite('4 folded chains · one assembly', {
			color: LAB.violet,
			scale: 2.6,
			fontSize: 26,
			background: null
		});
		label.position.set(0, 2.15, 0);
		this.model.add(label);
	}

	protected override onFrame(dt: number, elapsed: number): void {
		void dt;
		this.model.rotation.y = Math.sin(elapsed * 0.32) * 0.24;
		if (this.state.level === 'quaternary') {
			this.model.rotation.x = Math.sin(elapsed * 0.2) * 0.06;
		}
	}
}
