import * as THREE from 'three';
import { LabScene, clearGroup } from '../core/LabScene';
import { LAB, baseHex } from '../core/materials';
import { createBaseBead, createBondLine, createTextSprite, createTube } from '../core/objects';
import { easeOutBack } from '../core/animator';
import type { DnaSceneState } from './types';

const SPACING = 1.05;

/**
 * Lesson 1 — a flat representation of the template/partner ladder that folds
 * into a schematic double helix once every base is paired correctly.
 */
export class DnaScene extends LabScene {
	private state: DnaSceneState = {
		template: '',
		partner: [],
		target: '',
		complete: false,
		errorIndex: null
	};
	private root = new THREE.Group();
	private ladder = new THREE.Group();
	private helix = new THREE.Group();
	private ready = false;
	private signature = '';
	private previousComplete = false;

	constructor() {
		super({ camera: [0, 1.4, 10.5], lookAt: [0, 0.1, 0], fov: 42 });
		this.scene.add(this.root);
	}

	override mount(container: HTMLElement): void {
		super.mount(container);
		this.ready = true;
		this.build();
	}

	update(state: unknown): void {
		this.state = state as DnaSceneState;
		if (this.ready) this.build();
	}

	private build(): void {
		const signature = [
			this.state.template,
			this.state.partner.join(','),
			this.state.errorIndex,
			this.state.complete
		].join('|');
		if (signature === this.signature) return;
		this.signature = signature;

		clearGroup(this.ladder);
		clearGroup(this.helix);
		this.root.clear();
		this.root.add(this.ladder, this.helix);

		const template = this.state.template.split('');
		const width = (template.length - 1) * SPACING;
		const left = -width / 2;

		const templateGroup = new THREE.Group();
		const partnerGroup = new THREE.Group();
		const templatePoints: THREE.Vector3[] = [];
		const partnerPoints: THREE.Vector3[] = [];

		template.forEach((base, index) => {
			const x = left + index * SPACING;

			const templateBead = createBaseBead(base, { radius: 0.34 });
			templateBead.position.set(x, 0.85, 0);
			templateGroup.add(templateBead);
			templatePoints.push(new THREE.Vector3(x, 0.85, 0));

			const partner = this.state.partner[index];
			if (partner) {
				const isError = this.state.errorIndex === index;
				const partnerBead = createBaseBead(partner, { radius: 0.34 });
				partnerBead.position.set(x, -0.55, 0);
				if (isError) {
					partnerBead.traverse((child) => {
						if (child instanceof THREE.Mesh) {
							const material = child.material as THREE.MeshStandardMaterial;
							material.emissive = new THREE.Color(LAB.rose);
							material.emissiveIntensity = 1.2;
						}
					});
				}
				partnerGroup.add(partnerBead);
				partnerPoints.push(new THREE.Vector3(x, -0.55, 0));

				const bond = createBondLine(
					new THREE.Vector3(x, 0.85, 0),
					new THREE.Vector3(x, -0.55, 0),
					isError ? LAB.rose : '#2d4a58',
					isError ? 0.9 : 0.5
				);
				partnerGroup.add(bond);
			} else {
				const ghost = createBaseBead('·', { radius: 0.34, muted: true });
				ghost.position.set(x, -0.55, 0);
				partnerGroup.add(ghost);
				const dashed = createBondLine(
					new THREE.Vector3(x, 0.85, 0),
					new THREE.Vector3(x, -0.55, 0),
					'#20323d',
					0.28
				);
				partnerGroup.add(dashed);
			}
		});

		if (templatePoints.length > 1) {
			templateGroup.add(createTube(templatePoints, 0.055, LAB.accent, 0.55));
		}
		if (partnerPoints.length > 1) {
			partnerGroup.add(createTube(partnerPoints, 0.055, LAB.sky, 0.55));
		}

		const templateLabel = createTextSprite("3'  template", {
			color: LAB.accent,
			scale: 1.85,
			fontSize: 40
		});
		templateLabel.position.set(left - 1.35, 0.85, 0);
		templateGroup.add(templateLabel);

		const partnerLabel = createTextSprite("5'  partner", {
			color: LAB.sky,
			scale: 1.85,
			fontSize: 40
		});
		partnerLabel.position.set(left - 1.35, -0.55, 0);
		partnerGroup.add(partnerLabel);

		this.ladder.add(templateGroup, partnerGroup);

		// A second, smaller direction marker clarifies the antiparallel layout.
		const direction = createTextSprite('5′ → 3′ below  ·  3′ → 5′ above', {
			color: LAB.muted,
			scale: 3.2,
			fontSize: 30,
			background: null
		});
		direction.position.set(0, 1.95, 0);
		this.ladder.add(direction);

		this.buildHelix(width);
		this.helix.visible = this.state.complete;
		if (this.state.complete && !this.previousComplete) {
			this.helix.scale.setScalar(0.001);
			this.animator.add({
				duration: 0.9,
				ease: easeOutBack,
				onUpdate: (t) => this.helix.scale.setScalar(0.001 + t * 0.999)
			});
			this.animator.add({
				duration: 0.6,
				delay: 0.15,
				onUpdate: (t) => {
					this.ladder.position.y = t * 2.6;
					this.ladder.position.z = -t * 1.8;
					(this.ladder as THREE.Group).traverse((child) => {
						if (child instanceof THREE.Mesh) {
							const material = child.material as THREE.Material & { opacity?: number };
							if (material.transparent) material.opacity = 0.9 * (1 - t * 0.55);
						}
					});
				}
			});
		} else if (!this.state.complete) {
			this.ladder.position.set(0, 0, 0);
		}
		this.previousComplete = this.state.complete;
	}

	private buildHelix(width: number): void {
		const turns = 2.4;
		const points = 140;
		const radius = 0.92;
		const left = -Math.max(3.4, width / 2);
		const span = Math.max(6.8, width);
		const strandA: THREE.Vector3[] = [];
		const strandB: THREE.Vector3[] = [];
		for (let i = 0; i <= points; i += 1) {
			const t = i / points;
			const angle = t * Math.PI * 2 * turns;
			const x = left + t * span;
			strandA.push(new THREE.Vector3(x, Math.cos(angle) * radius, Math.sin(angle) * radius));
			strandB.push(
				new THREE.Vector3(x, Math.cos(angle + Math.PI) * radius, Math.sin(angle + Math.PI) * radius)
			);
			if (i % 8 === 0) {
				this.helix.add(
					createBondLine(strandA[strandA.length - 1], strandB[strandB.length - 1], '#2b5666', 0.45)
				);
			}
		}
		this.helix.add(createTube(strandA, 0.075, LAB.accent, 0.9));
		this.helix.add(createTube(strandB, 0.075, LAB.violet, 0.9));
		const caption = createTextSprite('double helix · antiparallel', {
			color: LAB.accent,
			scale: 3,
			fontSize: 34
		});
		caption.position.set(0, 1.85, 0);
		this.helix.add(caption);
	}

	protected override onFrame(dt: number, elapsed: number): void {
		if (this.state.complete) {
			this.helix.rotation.x = Math.sin(elapsed * 0.35) * 0.08;
		} else {
			this.root.rotation.y = Math.sin(elapsed * 0.18) * 0.05;
		}
		void dt;
	}
}

export function baseColour(base: string): string {
	return baseHex(base);
}
