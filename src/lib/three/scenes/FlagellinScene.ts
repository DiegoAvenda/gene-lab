import * as THREE from 'three';
import { LabScene, clearGroup } from '../core/LabScene';
import { LAB } from '../core/materials';
import { FLAGELLUM_COMPONENTS } from '$lib/game-engine/missions/flagellin';
import { createTextSprite, createTube } from '../core/objects';
import type { FlagellinSceneState } from './types';

interface CaResidue {
	i: number;
	aa: string;
	x: number;
	y: number;
	z: number;
}

interface CaAsset {
	pdbId: string;
	title: string;
	residues: CaResidue[];
	sequence: string;
}

const ASSEMBLY_COLORS: Record<string, string> = {
	'export-apparatus': LAB.sky,
	motor: LAB.violet,
	hook: LAB.amber,
	filament: LAB.accent
};

/**
 * Lesson 6 — the real PDB 1UCU Cα backbone (fetched from a static asset) and a
 * clearly schematic assembly view of the flagellum. The assembly view is not an
 * experimentally determined structure; it exists to separate the filament from
 * the motor and to show the order in which components are built.
 */
export class FlagellinScene extends LabScene {
	private state: FlagellinSceneState = {
		view: 'structure',
		assembled: [],
		selected: null,
		loaded: false
	};
	private root = new THREE.Group();
	private structureGroup = new THREE.Group();
	private assemblyGroup = new THREE.Group();
	private overlayGroup = new THREE.Group();
	private ready = false;
	private loading = false;
	private loaded = false;
	private asset: CaAsset | null = null;
	private signature = '';
	private selectedPulse: THREE.Object3D | null = null;
	private filamentSpin: THREE.Object3D | null = null;

	constructor() {
		super({ camera: [0, 0.6, 12.5], lookAt: [0, 0, 0], fov: 42 });
		this.root.add(this.structureGroup, this.assemblyGroup, this.overlayGroup);
		this.scene.add(this.root);
	}

	override mount(container: HTMLElement): void {
		super.mount(container);
		this.ready = true;
		this.build();
		void this.loadStructure();
	}

	update(state: unknown): void {
		this.state = state as FlagellinSceneState;
		if (this.ready) this.build();
	}

	private async loadStructure(): Promise<void> {
		if (this.loading || this.loaded) return;
		this.loading = true;
		try {
			const response = await fetch('/assets/flagellin-1ucu-ca.json');
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const asset = (await response.json()) as CaAsset;
			if (!asset.residues?.length) throw new Error('Flagellin asset has no residues');
			this.asset = asset;
			this.loaded = true;
			if (this.ready) this.build();
		} catch (error) {
			console.error('[genome-forge] flagellin structure could not be loaded', error);
			this.loaded = false;
			if (this.ready) this.build();
		} finally {
			this.loading = false;
		}
	}

	private build(): void {
		if (!this.ready) return;
		const signature = [
			this.loaded,
			this.state.view,
			this.state.assembled.join(','),
			this.state.selected ?? ''
		].join('|');
		if (signature === this.signature) return;
		this.signature = signature;

		clearGroup(this.structureGroup);
		clearGroup(this.assemblyGroup);
		clearGroup(this.overlayGroup);
		this.selectedPulse = null;
		this.filamentSpin = null;

		if (!this.loaded) {
			const waiting = createTextSprite('PDB 1UCU · loading Cα backbone', {
				color: LAB.muted,
				scale: 4,
				fontSize: 30
			});
			waiting.position.set(0, 0, 0);
			this.overlayGroup.add(waiting);
			this.structureGroup.visible = false;
			this.assemblyGroup.visible = false;
			return;
		}

		this.structureGroup.visible = this.state.view === 'structure';
		this.assemblyGroup.visible = this.state.view === 'filament';

		if (this.state.view === 'structure') {
			this.buildStructure();
		} else {
			this.buildAssembly();
		}
	}

	private buildStructure(): void {
		if (!this.asset) return;
		const residues = this.asset.residues;
		const raw = residues.map((residue) => new THREE.Vector3(residue.x, residue.y, residue.z));
		const box = new THREE.Box3().setFromPoints(raw);
		const centre = box.getCenter(new THREE.Vector3());
		const size = box.getSize(new THREE.Vector3());
		const scale = 7.4 / Math.max(size.x, size.y, size.z, 0.001);

		const points = raw.map((point) => point.clone().sub(centre).multiplyScalar(scale));
		const palette = [LAB.accent, LAB.sky, LAB.violet, LAB.amber, LAB.rose];
		const chunk = 12;
		for (let start = 0; start < points.length - 1; start += chunk) {
			const end = Math.min(points.length, start + chunk + 1);
			const slice = points.slice(start, end);
			if (slice.length < 2) continue;
			const colour = palette[Math.floor(start / chunk) % palette.length];
			this.structureGroup.add(createTube(slice, 0.085, colour, 0.92, 6));
		}

		for (let i = 0; i < points.length; i += 18) {
			const sphere = new THREE.Mesh(
				new THREE.SphereGeometry(0.055, 10, 8),
				new THREE.MeshBasicMaterial({ color: '#e7f1f7', transparent: true, opacity: 0.7 })
			);
			sphere.position.copy(points[i]);
			this.structureGroup.add(sphere);
		}

		const first = points[0];
		const last = points[points.length - 1];
		const nLabel = createTextSprite('N-terminus', {
			color: LAB.accent,
			scale: 1.35,
			fontSize: 26
		});
		nLabel.position.copy(first).add(new THREE.Vector3(0, 0.5, 0));
		this.structureGroup.add(nLabel);
		const cLabel = createTextSprite('C-terminus', {
			color: LAB.sky,
			scale: 1.35,
			fontSize: 26
		});
		cLabel.position.copy(last).add(new THREE.Vector3(0, 0.5, 0));
		this.structureGroup.add(cLabel);

		const title = createTextSprite('FliC · PDB 1UCU · Cα backbone · 494 residues', {
			color: LAB.muted,
			scale: 4.2,
			fontSize: 28
		});
		title.position.set(0, -3.05, 0);
		this.overlayGroup.add(title);

		const note = createTextSprite('4.0 Å straight-filament mutant · A449V', {
			color: LAB.faint,
			scale: 3.6,
			fontSize: 24,
			background: null
		});
		note.position.set(0, -3.5, 0);
		this.overlayGroup.add(note);
	}

	private buildAssembly(): void {
		const assembled = new Set(this.state.assembled);

		// Cell envelope / membrane.
		const membrane = new THREE.Mesh(
			new THREE.BoxGeometry(11.5, 0.5, 2.2),
			new THREE.MeshStandardMaterial({
				color: '#1d4f5c',
				transparent: true,
				opacity: 0.22,
				roughness: 0.6,
				metalness: 0.1
			})
		);
		membrane.position.set(-1.5, -1.85, 0);
		this.assemblyGroup.add(membrane);
		const membraneLabel = createTextSprite('cell envelope', {
			color: LAB.muted,
			scale: 1.8,
			fontSize: 24,
			background: null
		});
		membraneLabel.position.set(-4.8, -1.35, 0);
		this.assemblyGroup.add(membraneLabel);

		const componentPositions: Record<string, THREE.Vector3> = {
			'export-apparatus': new THREE.Vector3(-3.6, -1.75, 0),
			motor: new THREE.Vector3(-2.7, -1.75, 0),
			hook: new THREE.Vector3(-1.3, -1.1, 0),
			filament: new THREE.Vector3(-0.2, 0.55, 0)
		};

		FLAGELLUM_COMPONENTS.forEach((component) => {
			const position = componentPositions[component.id];
			const built = assembled.has(component.id);
			const colour = ASSEMBLY_COLORS[component.id] ?? LAB.muted;
			const group = new THREE.Group();
			group.position.copy(position);
			group.userData.pickName = component.id;

			if (component.id === 'export-apparatus') {
				for (let index = 0; index < 3; index += 1) {
					const ring = new THREE.Mesh(
						new THREE.TorusGeometry(0.36 + index * 0.12, 0.035, 8, 40),
						new THREE.MeshStandardMaterial({
							color: colour,
							emissive: new THREE.Color(colour).multiplyScalar(built ? 0.5 : 0.1),
							transparent: true,
							opacity: built ? 0.9 : 0.25
						})
					);
					ring.rotation.x = Math.PI / 2;
					ring.position.y = index * 0.16 - 0.16;
					group.add(ring);
				}
			} else if (component.id === 'motor') {
				for (let index = 0; index < 4; index += 1) {
					const ring = new THREE.Mesh(
						new THREE.TorusGeometry(0.52, 0.07, 10, 48),
						new THREE.MeshStandardMaterial({
							color: colour,
							emissive: new THREE.Color(colour).multiplyScalar(built ? 0.55 : 0.1),
							transparent: true,
							opacity: built ? 0.95 : 0.22
						})
					);
					ring.rotation.x = Math.PI / 2;
					ring.position.y = index * 0.22 - 0.3;
					group.add(ring);
				}
			} else if (component.id === 'hook') {
				const hookPoints = [
					new THREE.Vector3(-0.3, -0.55, 0),
					new THREE.Vector3(0.25, -0.15, 0),
					new THREE.Vector3(0.62, 0.25, 0),
					new THREE.Vector3(0.55, 0.55, 0)
				];
				const hook = createTube(hookPoints, 0.18, colour, built ? 0.95 : 0.2);
				group.add(hook);
			} else {
				// Filament: a helical polymer of simplified subunits.
				const filament = new THREE.Group();
				const turns = 3.2;
				const steps = 110;
				const points: THREE.Vector3[] = [];
				for (let index = 0; index <= steps; index += 1) {
					const t = index / steps;
					const angle = t * Math.PI * 2 * turns;
					const x = t * 4.2;
					const radius = 0.58 - t * 0.18;
					points.push(new THREE.Vector3(x, Math.cos(angle) * radius, Math.sin(angle) * radius));
				}
				filament.add(createTube(points, 0.12, colour, built ? 0.95 : 0.2));
				for (let index = 0; index <= steps; index += 8) {
					const point = points[index];
					const bead = new THREE.Mesh(
						new THREE.SphereGeometry(0.14, 12, 10),
						new THREE.MeshStandardMaterial({
							color: colour,
							emissive: new THREE.Color(colour).multiplyScalar(built ? 0.6 : 0.1),
							transparent: true,
							opacity: built ? 0.95 : 0.22
						})
					);
					bead.position.copy(point);
					filament.add(bead);
				}
				group.add(filament);
				if (built) this.filamentSpin = filament;
			}

			if (!built) {
				group.traverse((child) => {
					if (child instanceof THREE.Mesh) {
						(child.material as THREE.Material).transparent = true;
						(child.material as THREE.Material).opacity = 0.22;
					}
				});
			}

			if (this.state.selected === component.id) {
				group.scale.setScalar(1.08);
				this.selectedPulse = group;
				const halo = new THREE.Mesh(
					new THREE.TorusGeometry(0.95, 0.02, 8, 64),
					new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.6 })
				);
				halo.rotation.x = Math.PI / 2;
				group.add(halo);
			}

			const label = createTextSprite(built ? component.name : `${component.name} · not built`, {
				color: built ? colour : LAB.faint,
				scale: component.id === 'filament' ? 1.55 : 1.35,
				fontSize: 24
			});
			label.position
				.copy(position)
				.add(
					component.id === 'filament'
						? new THREE.Vector3(1.2, 1.25, 0)
						: new THREE.Vector3(0, 0.95 + (component.id === 'motor' ? 0.35 : 0), 0)
				);
			this.assemblyGroup.add(label);
			this.assemblyGroup.add(group);
		});

		// Direction of thrust.
		const arrow = new THREE.Mesh(
			new THREE.ConeGeometry(0.16, 0.5, 16),
			new THREE.MeshBasicMaterial({ color: LAB.accent, transparent: true, opacity: 0.55 })
		);
		arrow.position.set(5.4, 0.6, 0);
		arrow.rotation.z = -Math.PI / 2;
		this.assemblyGroup.add(arrow);
		const thrust = createTextSprite('thrust', {
			color: LAB.accent,
			scale: 1.3,
			fontSize: 26,
			background: null
		});
		thrust.position.set(5.55, 1.1, 0);
		this.assemblyGroup.add(thrust);

		const order =
			this.state.assembled.length === FLAGELLUM_COMPONENTS.length
				? 'assembly complete — flagellin forms the propeller'
				: `${this.state.assembled.length} of ${FLAGELLUM_COMPONENTS.length} components placed`;
		const caption = createTextSprite(order, {
			color: this.state.assembled.length === FLAGELLUM_COMPONENTS.length ? LAB.good : LAB.muted,
			scale: 4,
			fontSize: 28
		});
		caption.position.set(0, -3.15, 0);
		this.overlayGroup.add(caption);
	}

	protected override onFrame(dt: number, elapsed: number): void {
		void dt;
		if (this.state.view === 'structure') {
			this.structureGroup.rotation.y = Math.sin(elapsed * 0.24) * 0.22;
			this.structureGroup.rotation.x = Math.sin(elapsed * 0.17) * 0.05;
		} else {
			if (this.selectedPulse) {
				const scale = 1.08 + Math.sin(elapsed * 3) * 0.03;
				this.selectedPulse.scale.setScalar(scale);
			}
			if (this.filamentSpin) {
				this.filamentSpin.rotation.x = Math.sin(elapsed * 1.4) * 0.08;
			}
		}
	}
}

export type { CaAsset };
