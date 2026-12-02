import * as THREE from 'three';
import { LabScene, clearGroup } from '../core/LabScene';
import { LAB } from '../core/materials';
import {
	createBaseBead,
	createBondLine,
	createOrganicBlob,
	createTextSprite,
	createTube
} from '../core/objects';
import { easeOutCubic } from '../core/animator';
import type { TranscriptionSceneState } from './types';

const SPACING = 0.92;

/**
 * Lesson 2 — RNA polymerase reads the template and an mRNA strand grows
 * beneath it. On completion the mRNA lifts away from the DNA.
 */
export class TranscriptionScene extends LabScene {
	private state: TranscriptionSceneState = {
		template: '',
		coding: '',
		built: [],
		target: '',
		complete: false,
		errorIndex: null
	};
	private root = new THREE.Group();
	private dnaGroup = new THREE.Group();
	private rnaGroup = new THREE.Group();
	private polymeraseGroup = new THREE.Group();
	private ready = false;
	private signature = '';
	private previousComplete = false;

	constructor() {
		super({ camera: [0, 0.6, 10.2], lookAt: [0, 0.2, 0], fov: 42 });
		this.scene.add(this.root);
	}

	override mount(container: HTMLElement): void {
		super.mount(container);
		this.ready = true;
		this.build();
	}

	update(state: unknown): void {
		this.state = state as TranscriptionSceneState;
		if (this.ready) this.build();
	}

	private build(): void {
		const signature = [
			this.state.template,
			this.state.built.join(','),
			this.state.errorIndex,
			this.state.complete
		].join('|');
		if (signature === this.signature) return;
		this.signature = signature;

		clearGroup(this.dnaGroup);
		clearGroup(this.rnaGroup);
		clearGroup(this.polymeraseGroup);
		this.root.clear();
		this.root.add(this.dnaGroup, this.rnaGroup, this.polymeraseGroup);

		const template = this.state.template.split('');
		const built = this.state.built;
		const width = (template.length - 1) * SPACING;
		const left = -width / 2;
		const dnaPoints: THREE.Vector3[] = [];
		const rnaPoints: THREE.Vector3[] = [];

		template.forEach((base, index) => {
			const x = left + index * SPACING;

			const dnaBead = createBaseBead(base, { radius: 0.3 });
			dnaBead.position.set(x, 0.95, 0);
			this.dnaGroup.add(dnaBead);
			dnaPoints.push(new THREE.Vector3(x, 0.95, 0));

			const rna = built[index];
			if (rna) {
				const rnaBead = createBaseBead(rna, { radius: 0.3 });
				const isError = this.state.errorIndex === index;
				rnaBead.position.set(x, -0.15, 0);
				if (isError) {
					rnaBead.traverse((child) => {
						if (child instanceof THREE.Mesh) {
							const material = child.material as THREE.MeshStandardMaterial;
							material.emissive = new THREE.Color(LAB.rose);
							material.emissiveIntensity = 1.2;
						}
					});
				}
				this.rnaGroup.add(rnaBead);
				rnaPoints.push(new THREE.Vector3(x, -0.15, 0));
				this.rnaGroup.add(
					createBondLine(
						new THREE.Vector3(x, 0.95, 0),
						new THREE.Vector3(x, -0.15, 0),
						isError ? LAB.rose : '#2b5666',
						isError ? 0.85 : 0.42
					)
				);
			} else {
				const ghost = createBaseBead('·', { radius: 0.3, muted: true });
				ghost.position.set(x, -0.15, 0);
				this.rnaGroup.add(ghost);
			}
		});

		if (dnaPoints.length > 1) {
			this.dnaGroup.add(createTube(dnaPoints, 0.05, LAB.amber, 0.45));
		}
		if (rnaPoints.length > 1) {
			this.rnaGroup.add(createTube(rnaPoints, 0.05, LAB.rose, 0.5));
		}

		const templateLabel = createTextSprite("3'  DNA template", {
			color: LAB.amber,
			scale: 2.1,
			fontSize: 36
		});
		templateLabel.position.set(left - 1.5, 0.95, 0);
		this.dnaGroup.add(templateLabel);

		const rnaLabel = createTextSprite("5'  mRNA", {
			color: LAB.rose,
			scale: 1.7,
			fontSize: 34
		});
		rnaLabel.position.set(left - 1.5, -0.15, 0);
		this.rnaGroup.add(rnaLabel);

		const filled = built.filter(Boolean).length;
		const cursorIndex = Math.min(filled, Math.max(0, template.length - 1));
		const cursorX = left + cursorIndex * SPACING;

		const polymerase = createOrganicBlob({
			color: LAB.violet,
			radius: 0.95,
			seed: 4,
			opacity: 0.28,
			detail: 2
		});
		polymerase.position.set(cursorX, 0.4, 0);
		polymerase.scale.set(1.05, 1.45, 0.8);
		this.polymeraseGroup.add(polymerase);

		const polymeraseLabel = createTextSprite('RNA polymerase', {
			color: LAB.violet,
			scale: 1.8,
			fontSize: 30,
			background: null
		});
		polymeraseLabel.position.set(cursorX, 1.85, 0);
		this.polymeraseGroup.add(polymeraseLabel);

		const progress = template.length ? Math.round((filled / template.length) * 100) : 0;
		const progressLabel = createTextSprite(
			`${filled}/${template.length} nucleotides · ${progress}%`,
			{
				color: LAB.muted,
				scale: 3,
				fontSize: 30,
				background: null
			}
		);
		progressLabel.position.set(0, -1.55, 0);
		this.root.add(progressLabel);

		if (this.state.complete) {
			this.polymeraseGroup.visible = false;
			const released = createTextSprite('mRNA released', {
				color: LAB.rose,
				scale: 2.2,
				fontSize: 34
			});
			released.position.set(0, 2.55, 0);
			this.root.add(released);
			if (!this.previousComplete) {
				this.rnaGroup.position.set(0, -0.15, 0);
				this.rnaGroup.rotation.z = 0;
				this.animator.add({
					duration: 1.1,
					ease: easeOutCubic,
					onUpdate: (t) => {
						this.rnaGroup.position.y = -0.15 + t * 2.1;
						this.rnaGroup.rotation.z = -t * 0.05;
					}
				});
			} else {
				this.rnaGroup.position.y = 1.95;
				this.rnaGroup.rotation.z = -0.05;
			}
		} else {
			this.rnaGroup.position.set(0, 0, 0);
			this.rnaGroup.rotation.z = 0;
			this.polymeraseGroup.visible = true;
		}
		this.previousComplete = this.state.complete;
	}

	protected override onFrame(dt: number, elapsed: number): void {
		void dt;
		if (!this.state.complete) {
			this.polymeraseGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.18;
			this.root.rotation.y = Math.sin(elapsed * 0.2) * 0.035;
		} else {
			this.rnaGroup.position.y += Math.sin(elapsed * 0.7) * 0.0015;
		}
	}
}

export function transcriptionProgress(state: TranscriptionSceneState): number {
	if (!state.template.length) return 0;
	return state.built.filter(Boolean).length / state.template.length;
}
