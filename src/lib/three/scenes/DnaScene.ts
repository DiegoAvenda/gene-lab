import * as THREE from 'three';
import { LabScene, clearGroup, disposeObject3D } from '../core/LabScene';
import { LAB, baseHex } from '../core/materials';
import { createTextSprite, createTube } from '../core/objects';
import { easeInOutCubic, easeOutBack, easeOutCubic } from '../core/animator';
import type { DnaSceneState } from './types';

const BP_STEP = 1.04;
const HELIX_RADIUS = 1.24;
const TWIST_STEP = (39 * Math.PI) / 180;
const GROOVE_OFFSET = (142 * Math.PI) / 180;
const PHASE_OFFSET = -0.58;
const TAIL_EXTENSION = 0.68;

const TEMPLATE_STRAND_COLOR = '#38d9c0';
const PARTNER_STRAND_COLOR = '#67b7ff';
const PARTNER_GHOST_COLOR = '#284558';
const PHOSPHATE_COLOR = '#d8e9f5';
const SUGAR_TEMPLATE_COLOR = '#299e8d';
const SUGAR_PARTNER_COLOR = '#4b86c4';
const H_BOND_AT_COLOR = '#7ee8c7';
const H_BOND_GC_COLOR = '#9cb8ff';

interface SlotVisual {
	index: number;
	templateBase: string;
	partnerBase: string | null;
	isError: boolean;
	posA: THREE.Vector3;
	posB: THREE.Vector3;
	chordDir: THREE.Vector3;
	perp: THREE.Vector3;
	chordLen: number;
	templateGroup: THREE.Group;
	partnerGroup: THREE.Group;
	partnerBackboneGroup: THREE.Group;
	bondGroup: THREE.Group;
	highlightRing: THREE.Mesh;
	pulseRing: THREE.Mesh;
	pairBridge: THREE.Line;
}

function isPurine(base: string): boolean {
	return base === 'A' || base === 'G';
}

function expectedComplement(base: string): string {
	switch (base) {
		case 'A':
			return 'T';
		case 'T':
			return 'A';
		case 'C':
			return 'G';
		case 'G':
			return 'C';
		default:
			return '';
	}
}

function hBondCount(baseA: string, baseB: string): number {
	if ((baseA === 'G' && baseB === 'C') || (baseA === 'C' && baseB === 'G')) return 3;
	return 2;
}

/** Create a planar pyrimidine (6-ring) or purine (fused 6+5 ring) geometry extending along +X. */
function createNucleotideGeometry(purine: boolean): THREE.ExtrudeGeometry {
	const shape = new THREE.Shape();
	if (purine) {
		shape.moveTo(0.0, -0.09);
		shape.lineTo(0.16, -0.175);
		shape.lineTo(0.36, -0.145);
		shape.lineTo(0.47, -0.185);
		shape.lineTo(0.65, -0.095);
		shape.lineTo(0.68, 0.0);
		shape.lineTo(0.65, 0.095);
		shape.lineTo(0.47, 0.185);
		shape.lineTo(0.36, 0.145);
		shape.lineTo(0.16, 0.175);
		shape.lineTo(0.0, 0.09);
		shape.closePath();
	} else {
		shape.moveTo(0.0, -0.095);
		shape.lineTo(0.14, -0.175);
		shape.lineTo(0.34, -0.175);
		shape.lineTo(0.46, -0.07);
		shape.lineTo(0.46, 0.07);
		shape.lineTo(0.34, 0.175);
		shape.lineTo(0.14, 0.175);
		shape.lineTo(0.0, 0.095);
		shape.closePath();
	}

	const geom = new THREE.ExtrudeGeometry(shape, {
		depth: 0.068,
		bevelEnabled: true,
		bevelThickness: 0.016,
		bevelSize: 0.014,
		bevelSegments: 2
	});
	geom.translate(0, 0, -0.034);
	geom.computeVertexNormals();
	return geom;
}

function createBaseBadge(base: string, bgHex: string, muted = false): THREE.Sprite {
	const size = 128;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('2D canvas unavailable');

	ctx.clearRect(0, 0, size, size);
	const cx = size / 2;
	const cy = size / 2;
	const r = 46;

	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fillStyle = muted ? 'rgba(11, 19, 27, 0.86)' : 'rgba(6, 12, 18, 0.88)';
	ctx.fill();
	ctx.lineWidth = muted ? 4 : 6;
	ctx.strokeStyle = bgHex;
	ctx.stroke();

	ctx.fillStyle = muted ? '#7b92a3' : bgHex;
	ctx.font = "700 58px 'JetBrains Mono', monospace";
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(base, cx, cy + 3);

	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 4;
	const material = new THREE.SpriteMaterial({
		map: texture,
		transparent: true,
		depthWrite: false,
		opacity: muted ? 0.82 : 0.98
	});
	const sprite = new THREE.Sprite(material);
	sprite.scale.set(0.33, 0.33, 1);
	sprite.renderOrder = 6;
	return sprite;
}

function createIndexBadge(indexLabel: string): THREE.Sprite {
	const size = 64;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('2D canvas unavailable');

	ctx.clearRect(0, 0, size, size);
	const cx = size / 2;
	const cy = size / 2;
	const r = 22;

	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(7, 12, 18, 0.78)';
	ctx.fill();
	ctx.lineWidth = 2;
	ctx.strokeStyle = 'rgba(136, 164, 181, 0.32)';
	ctx.stroke();

	ctx.fillStyle = '#8fa9ba';
	ctx.font = "600 26px 'JetBrains Mono', monospace";
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(indexLabel, cx, cy + 1);

	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	const material = new THREE.SpriteMaterial({
		map: texture,
		transparent: true,
		depthWrite: false,
		opacity: 0.9
	});
	const sprite = new THREE.Sprite(material);
	sprite.scale.set(0.25, 0.25, 1);
	sprite.renderOrder = 3;
	return sprite;
}

/**
 * Lesson 1 — Scientifically informed educational 3D DNA double-helix model.
 * Renders two antiparallel sugar-phosphate backbones with major/minor groove
 * geometry, purine vs pyrimidine base plates, 2 vs 3 hydrogen bonds,
 * interactive hover/selection, placement animations, and completion showcase.
 */
export class DnaScene extends LabScene {
	private state: DnaSceneState = {
		template: '',
		partner: [],
		target: '',
		complete: false,
		errorIndex: null,
		selectedIndex: 0,
		introMode: false,
		highlightedBase: null,
		lastPlaced: null
	};

	private root = new THREE.Group();
	private helixGroup = new THREE.Group();
	private staticGroup = new THREE.Group();
	private dynamicGroup = new THREE.Group();
	private ambientParticles: THREE.Points | null = null;
	private slots: SlotVisual[] = [];
	private indexBadges: { sprite: THREE.Sprite; basePosition: THREE.Vector3 }[] = [];

	private ready = false;
	private builtTemplate = '';
	private previousIntroMode: boolean | null = null;
	private previousComplete = false;
	private lastPlacedNonce = -1;
	private completionPulseProgress = new Map<number, number>();
	private activePlacementTween = new Map<number, () => void>();
	private cameraTweenCancel: (() => void) | null = null;

	constructor() {
		super({
			camera: [0.35, 1.35, 9.2],
			lookAt: [0, 0.05, 0],
			fov: 40,
			enablePan: true,
			minDistance: 4.2,
			maxDistance: 17,
			dampingFactor: 0.06
		});

		this.helixGroup.rotation.set(0.14, 0, 0.07);
		this.helixGroup.add(this.staticGroup, this.dynamicGroup);
		this.root.add(this.helixGroup);
		this.scene.add(this.root);
		this.createAmbientMotes();
	}

	override mount(container: HTMLElement): void {
		super.mount(container);
		this.ready = true;
		this.syncScene();
	}

	update(state: unknown): void {
		this.state = state as DnaSceneState;
		if (this.ready) this.syncScene();
	}

	protected override onHover(): void {
		this.updateVisualHighlights();
	}

	protected override hasActiveMotion(): boolean {
		if (this.motionPaused || this.prefersReducedMotion) return false;
		return true;
	}

	override resetView(): void {
		this.cameraTweenCancel?.();
		this.cameraTweenCancel = null;
		const targetPos = this.state.introMode
			? new THREE.Vector3(0.45, 1.55, 8.75)
			: new THREE.Vector3(0, 1.15, 9.45);
		const targetLook = new THREE.Vector3(0, 0.02, 0);
		if (!this.controls || this.prefersReducedMotion) {
			super.resetView();
			return;
		}
		const startPos = this.camera.position.clone();
		const startLook = this.controls.target.clone();
		this.cameraTweenCancel = this.animator.add({
			duration: 0.55,
			ease: easeInOutCubic,
			onUpdate: (t) => {
				if (!this.controls) return;
				this.camera.position.lerpVectors(startPos, targetPos, t);
				this.controls.target.lerpVectors(startLook, targetLook, t);
				this.controls.update();
			}
		});
		this.requestRender();
	}

	private createAmbientMotes(): void {
		const count = 48;
		const positions = new Float32Array(count * 3);
		for (let i = 0; i < count; i += 1) {
			const a = i * 2.3999632;
			const r = 3.2 + (i % 7) * 0.72;
			positions[i * 3] = Math.cos(a) * r * 1.45;
			positions[i * 3 + 1] = ((i * 19) % 100) / 16 - 3.1;
			positions[i * 3 + 2] = Math.sin(a) * r - 1.5;
		}
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		const material = new THREE.PointsMaterial({
			color: '#67d8eb',
			size: 0.045,
			transparent: true,
			opacity: 0.28,
			depthWrite: false
		});
		this.ambientParticles = new THREE.Points(geometry, material);
		this.scene.add(this.ambientParticles);
	}

	private helixPosition(u: number, isPartner: boolean, span: number): THREE.Vector3 {
		const x = (u - (span - 1) / 2) * BP_STEP;
		const angle = u * TWIST_STEP + PHASE_OFFSET + (isPartner ? GROOVE_OFFSET : 0);
		return new THREE.Vector3(x, Math.cos(angle) * HELIX_RADIUS, Math.sin(angle) * HELIX_RADIUS);
	}

	private syncScene(): void {
		const template = this.state.template || 'TACCCGAA';
		if (template !== this.builtTemplate) {
			this.rebuildHelixScaffold(template);
			this.builtTemplate = template;
		}

		for (let i = 0; i < this.slots.length; i += 1) {
			const slot = this.slots[i];
			const nextPartner = this.state.partner[i] ?? null;
			const nextError = this.state.errorIndex === i;
			if (slot.partnerBase !== nextPartner || slot.isError !== nextError) {
				slot.partnerBase = nextPartner;
				slot.isError = nextError;
				this.rebuildPartnerSlot(slot);
			}
		}

		const placed = this.state.lastPlaced;
		if (placed && placed.nonce !== this.lastPlacedNonce) {
			this.lastPlacedNonce = placed.nonce;
			this.animateSlotPlacement(placed.index, placed.correct);
		}

		const introNow = Boolean(this.state.introMode);
		if (this.previousIntroMode !== null && this.previousIntroMode !== introNow) {
			this.transitionCameraForMode(introNow);
		}
		this.previousIntroMode = introNow;

		if (this.state.complete && !this.previousComplete) {
			this.triggerCompletionWave();
		}
		this.previousComplete = this.state.complete;

		this.updateVisualHighlights();
		this.requestRender();
	}

	private transitionCameraForMode(introMode: boolean): void {
		if (!this.controls || this.userInteracting) return;
		this.cameraTweenCancel?.();
		const targetPos = introMode
			? new THREE.Vector3(0.45, 1.55, 8.75)
			: new THREE.Vector3(0, 1.15, 9.45);
		const targetLook = new THREE.Vector3(0, 0.02, 0);

		if (this.prefersReducedMotion) {
			this.camera.position.copy(targetPos);
			this.controls.target.copy(targetLook);
			this.controls.update();
			return;
		}

		const startPos = this.camera.position.clone();
		const startLook = this.controls.target.clone();
		this.cameraTweenCancel = this.animator.add({
			duration: 0.72,
			ease: easeInOutCubic,
			onUpdate: (t) => {
				if (!this.controls || this.userInteracting) return;
				this.camera.position.lerpVectors(startPos, targetPos, t);
				this.controls.target.lerpVectors(startLook, targetLook, t);
				this.controls.update();
			}
		});
	}

	private rebuildHelixScaffold(template: string): void {
		for (const cancel of this.activePlacementTween.values()) cancel();
		this.activePlacementTween.clear();
		this.completionPulseProgress.clear();
		this.clearPickables();
		clearGroup(this.staticGroup);
		clearGroup(this.dynamicGroup);
		this.slots = [];
		this.indexBadges = [];

		const chars = template.split('');
		const n = chars.length;
		const samples = 110;
		const uStart = -TAIL_EXTENSION;
		const uEnd = n - 1 + TAIL_EXTENSION;

		const axisStart = new THREE.Vector3((uStart - (n - 1) / 2) * BP_STEP - 0.2, 0, 0);
		const axisEnd = new THREE.Vector3((uEnd - (n - 1) / 2) * BP_STEP + 0.2, 0, 0);
		const axisGeom = new THREE.BufferGeometry().setFromPoints([axisStart, axisEnd]);
		const axisLine = new THREE.Line(
			axisGeom,
			new THREE.LineDashedMaterial({
				color: '#254354',
				dashSize: 0.16,
				gapSize: 0.14,
				transparent: true,
				opacity: 0.45
			})
		);
		axisLine.computeLineDistances();
		this.staticGroup.add(axisLine);

		const templateCurvePoints: THREE.Vector3[] = [];
		const partnerGuidePoints: THREE.Vector3[] = [];
		for (let s = 0; s <= samples; s += 1) {
			const u = uStart + (s / samples) * (uEnd - uStart);
			templateCurvePoints.push(this.helixPosition(u, false, n));
			partnerGuidePoints.push(this.helixPosition(u, true, n));
		}

		const templateTube = createTube(templateCurvePoints, 0.068, TEMPLATE_STRAND_COLOR, 0.94, 12);
		this.staticGroup.add(templateTube);

		const partnerGuideTube = createTube(partnerGuidePoints, 0.044, PARTNER_GHOST_COLOR, 0.45, 10);
		this.staticGroup.add(partnerGuideTube);

		const chevronTimes = [1.5, 3.5, 5.5].filter((u) => u < n - 0.8);
		for (const u of chevronTimes) {
			this.addBackboneChevron(u, false, -1, n, TEMPLATE_STRAND_COLOR);
			this.addBackboneChevron(u, true, 1, n, PARTNER_STRAND_COLOR);
		}

		this.addEndCap(uStart, false, '3′ (OH)', TEMPLATE_STRAND_COLOR, n);
		this.addEndCap(uEnd, false, '5′ (P)', TEMPLATE_STRAND_COLOR, n);
		this.addEndCap(uStart, true, '5′ (P)', PARTNER_STRAND_COLOR, n);
		this.addEndCap(uEnd, true, '3′ (OH)', PARTNER_STRAND_COLOR, n);

		for (let i = 0; i < n; i += 1) {
			const base = chars[i];
			const posA = this.helixPosition(i, false, n);
			const posB = this.helixPosition(i, true, n);
			const chord = posB.clone().sub(posA);
			const chordLen = chord.length();
			const chordDir = chord.clone().normalize();
			const perp = new THREE.Vector3(1, 0, 0).cross(chordDir).normalize();

			this.addBackboneNucleotideNode(posA, chordDir, perp, true, this.staticGroup, true);

			const templateGroup = this.buildBasePlateGroup(base, posA, chordDir, perp, i, true);
			this.staticGroup.add(templateGroup);

			const idxSprite = createIndexBadge(String(i + 1));
			const radialOutA = new THREE.Vector3(0, posA.y, posA.z).normalize();
			idxSprite.position.copy(posA).addScaledVector(radialOutA, 0.48);
			// Nudge equatorial front/back badges vertically so they never project across the base ring
			if (Math.abs(posA.y) < 0.55) {
				idxSprite.position.y += posA.y >= 0 ? 0.25 : -0.25;
			}
			this.staticGroup.add(idxSprite);
			this.indexBadges.push({
				sprite: idxSprite,
				basePosition: idxSprite.position.clone()
			});

			const pairBridgeGeom = new THREE.BufferGeometry().setFromPoints([posA, posB]);
			const pairBridge = new THREE.Line(
				pairBridgeGeom,
				new THREE.LineBasicMaterial({
					color: LAB.accent,
					transparent: true,
					opacity: 0,
					depthWrite: false
				})
			);
			this.staticGroup.add(pairBridge);

			const partnerBackboneGroup = new THREE.Group();
			const partnerGroup = new THREE.Group();
			const bondGroup = new THREE.Group();
			const mid = posA.clone().lerp(posB, 0.5);
			bondGroup.position.copy(mid);
			this.dynamicGroup.add(partnerBackboneGroup, partnerGroup, bondGroup);

			const highlightRing = new THREE.Mesh(
				new THREE.TorusGeometry(0.21, 0.018, 10, 32),
				new THREE.MeshBasicMaterial({
					color: LAB.accent,
					transparent: true,
					opacity: 0,
					depthWrite: false
				})
			);
			highlightRing.position.copy(posB).addScaledVector(chordDir, -0.39);
			this.alignMeshToFrame(highlightRing, chordDir, perp);
			highlightRing.rotateY(Math.PI / 2);
			this.dynamicGroup.add(highlightRing);

			const pulseRing = new THREE.Mesh(
				new THREE.TorusGeometry(0.32, 0.026, 10, 36),
				new THREE.MeshBasicMaterial({
					color: LAB.good,
					transparent: true,
					opacity: 0,
					depthWrite: false
				})
			);
			pulseRing.position.copy(mid);
			this.alignMeshToFrame(pulseRing, chordDir, perp);
			pulseRing.rotateY(Math.PI / 2);
			this.dynamicGroup.add(pulseRing);

			const slot: SlotVisual = {
				index: i,
				templateBase: base,
				partnerBase: null,
				isError: false,
				posA,
				posB,
				chordDir,
				perp,
				chordLen,
				templateGroup,
				partnerGroup,
				partnerBackboneGroup,
				bondGroup,
				highlightRing,
				pulseRing,
				pairBridge
			};
			this.slots.push(slot);
			this.rebuildPartnerSlot(slot);
		}
	}

	private alignMeshToFrame(obj: THREE.Object3D, xAxis: THREE.Vector3, yAxis: THREE.Vector3): void {
		const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
		const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
		obj.quaternion.setFromRotationMatrix(basis);
	}

	private addBackboneChevron(
		u: number,
		isPartner: boolean,
		dirSign: 1 | -1,
		span: number,
		color: string
	): void {
		const p0 = this.helixPosition(u, isPartner, span);
		const p1 = this.helixPosition(u + 0.08 * dirSign, isPartner, span);
		const tangent = p1.sub(p0).normalize();
		const cone = new THREE.Mesh(
			new THREE.ConeGeometry(0.115, 0.24, 12),
			new THREE.MeshStandardMaterial({
				color,
				emissive: new THREE.Color(color).multiplyScalar(0.45),
				roughness: 0.3,
				metalness: 0.25
			})
		);
		cone.position.copy(p0);
		cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
		this.staticGroup.add(cone);
	}

	private addEndCap(
		u: number,
		isPartner: boolean,
		label: string,
		color: string,
		span: number
	): void {
		const pos = this.helixPosition(u, isPartner, span);
		const cap = new THREE.Mesh(
			new THREE.SphereGeometry(0.125, 16, 12),
			new THREE.MeshStandardMaterial({
				color,
				emissive: new THREE.Color(color).multiplyScalar(0.55),
				roughness: 0.25,
				metalness: 0.2
			})
		);
		cap.position.copy(pos);
		this.staticGroup.add(cap);

		const radial = new THREE.Vector3(0, pos.y, pos.z).normalize();
		const badge = createTextSprite(label, {
			color,
			background: 'rgba(7, 12, 18, 0.88)',
			scale: 1.05,
			fontSize: 38,
			width: 192,
			height: 96
		});
		badge.position.copy(pos).addScaledVector(radial, 0.36);
		badge.position.x += u < 0 ? -0.32 : 0.32;
		this.staticGroup.add(badge);
	}

	private addBackboneNucleotideNode(
		backbonePos: THREE.Vector3,
		inwardDir: THREE.Vector3,
		perp: THREE.Vector3,
		solid: boolean,
		targetGroup: THREE.Group,
		isTemplate: boolean
	): void {
		const phosphate = new THREE.Mesh(
			new THREE.SphereGeometry(0.112, 16, 12),
			new THREE.MeshStandardMaterial({
				color: solid ? PHOSPHATE_COLOR : '#476275',
				emissive: new THREE.Color(
					solid ? (isTemplate ? TEMPLATE_STRAND_COLOR : PARTNER_STRAND_COLOR) : '#182834'
				).multiplyScalar(solid ? 0.22 : 0.1),
				roughness: 0.25,
				metalness: 0.35,
				transparent: !solid,
				opacity: solid ? 0.98 : 0.42
			})
		);
		phosphate.position.copy(backbonePos);
		targetGroup.add(phosphate);

		const sugarColor = isTemplate ? SUGAR_TEMPLATE_COLOR : SUGAR_PARTNER_COLOR;
		const sugar = new THREE.Mesh(
			new THREE.CylinderGeometry(0.102, 0.102, 0.056, 5),
			new THREE.MeshStandardMaterial({
				color: solid ? sugarColor : '#2c4454',
				emissive: new THREE.Color(solid ? sugarColor : '#162430').multiplyScalar(
					solid ? 0.28 : 0.1
				),
				roughness: 0.36,
				metalness: 0.2,
				transparent: !solid,
				opacity: solid ? 0.96 : 0.38
			})
		);
		sugar.position.copy(backbonePos).addScaledVector(inwardDir, 0.19);
		const xAxis = new THREE.Vector3(1, 0, 0);
		this.alignMeshToFrame(sugar, inwardDir, xAxis);
		targetGroup.add(sugar);

		const link = new THREE.Mesh(
			new THREE.CylinderGeometry(0.028, 0.028, 0.18, 8),
			new THREE.MeshStandardMaterial({
				color: solid ? '#94b8cb' : '#2a4252',
				roughness: 0.4,
				transparent: !solid,
				opacity: solid ? 0.85 : 0.35
			})
		);
		link.position.copy(backbonePos).addScaledVector(inwardDir, 0.1);
		link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), inwardDir);
		targetGroup.add(link);
		void perp;
	}

	private buildBasePlateGroup(
		base: string,
		backbonePos: THREE.Vector3,
		inwardDir: THREE.Vector3,
		perp: THREE.Vector3,
		index: number,
		isTemplate: boolean,
		isError = false
	): THREE.Group {
		const group = new THREE.Group();
		const purine = isPurine(base);
		const hex = baseHex(base);
		const color = new THREE.Color(hex);

		const stem = new THREE.Mesh(
			new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8),
			new THREE.MeshStandardMaterial({
				color: isError ? LAB.rose : '#9cb8c9',
				emissive: new THREE.Color(isError ? LAB.rose : hex).multiplyScalar(0.18),
				roughness: 0.35
			})
		);
		stem.position.copy(backbonePos).addScaledVector(inwardDir, 0.27);
		stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), inwardDir);
		group.add(stem);

		const ringGeom = createNucleotideGeometry(purine);
		const ringMat = new THREE.MeshStandardMaterial({
			color: isError ? new THREE.Color(LAB.rose) : color,
			emissive: (isError ? new THREE.Color(LAB.rose) : color)
				.clone()
				.multiplyScalar(isError ? 0.85 : 0.34),
			roughness: 0.28,
			metalness: 0.22
		});
		const ringMesh = new THREE.Mesh(ringGeom, ringMat);
		ringMesh.position.copy(backbonePos).addScaledVector(inwardDir, 0.32);
		this.alignMeshToFrame(ringMesh, inwardDir, perp);
		ringMesh.userData.basePlate = true;
		ringMesh.userData.baseColor = hex;
		ringMesh.userData.base = base;
		ringMesh.userData.isError = isError;
		group.add(ringMesh);

		const badge = createBaseBadge(base, isError ? LAB.rose : hex, false);
		const ringCenterOffset = purine ? 0.64 : 0.54;
		badge.position.copy(backbonePos).addScaledVector(inwardDir, ringCenterOffset);
		group.add(badge);

		const hitSphere = new THREE.Mesh(
			new THREE.SphereGeometry(0.38, 10, 8),
			new THREE.MeshBasicMaterial({ visible: false })
		);
		hitSphere.position.copy(backbonePos).addScaledVector(inwardDir, ringCenterOffset);
		group.add(hitSphere);

		this.addPickable(group, `${isTemplate ? 'template' : 'partner'}:${index}`);
		return group;
	}

	private rebuildPartnerSlot(slot: SlotVisual): void {
		this.activePlacementTween.get(slot.index)?.();
		this.activePlacementTween.delete(slot.index);

		clearGroup(slot.partnerGroup);
		clearGroup(slot.partnerBackboneGroup);
		clearGroup(slot.bondGroup);

		const { posA, posB, chordDir, chordLen, perp, index, templateBase, partnerBase, isError } =
			slot;
		const partnerInward = chordDir.clone().negate();
		const bondOrigin = slot.bondGroup.position;
		const n = this.slots.length;

		if (partnerBase) {
			const segPoints: THREE.Vector3[] = [];
			const uMin = Math.max(-TAIL_EXTENSION, index - 0.5);
			const uMax = Math.min(n - 1 + TAIL_EXTENSION, index + 0.5);
			for (let s = 0; s <= 14; s += 1) {
				const u = uMin + (s / 14) * (uMax - uMin);
				segPoints.push(this.helixPosition(u, true, n));
			}
			const segColor = isError ? LAB.rose : PARTNER_STRAND_COLOR;
			slot.partnerBackboneGroup.add(createTube(segPoints, 0.068, segColor, 0.94, 12));

			this.addBackboneNucleotideNode(
				posB,
				partnerInward,
				perp,
				true,
				slot.partnerBackboneGroup,
				false
			);

			const baseGroup = this.buildBasePlateGroup(
				partnerBase,
				posB,
				partnerInward,
				perp,
				index,
				false,
				isError
			);

			if (isError) {
				baseGroup.position.addScaledVector(perp, 0.06);
			}
			slot.partnerGroup.add(baseGroup);

			const tipA = 0.32 + (isPurine(templateBase) ? 0.68 : 0.46);
			const tipB = chordLen - (0.32 + (isPurine(partnerBase) ? 0.68 : 0.46));

			if (expectedComplement(templateBase) === partnerBase && !isError) {
				const count = hBondCount(templateBase, partnerBase);
				const bondColor = count === 3 ? H_BOND_GC_COLOR : H_BOND_AT_COLOR;
				const offsets = count === 3 ? [-0.125, 0, 0.125] : [-0.085, 0.085];
				const pStart = posA
					.clone()
					.addScaledVector(chordDir, tipA + 0.02)
					.sub(bondOrigin);
				const pEnd = posA
					.clone()
					.addScaledVector(chordDir, tipB - 0.02)
					.sub(bondOrigin);
				const gap = pStart.distanceTo(pEnd);
				const dashes = 3;

				for (const lateral of offsets) {
					for (let d = 0; d < dashes; d += 1) {
						const t0 = (d + 0.1) / dashes;
						const t1 = (d + 0.8) / dashes;
						const segLen = Math.max(0.045, gap * (t1 - t0));
						const dashMesh = new THREE.Mesh(
							new THREE.CapsuleGeometry(0.025, segLen, 4, 8),
							new THREE.MeshStandardMaterial({
								color: bondColor,
								emissive: new THREE.Color(bondColor).multiplyScalar(0.85),
								roughness: 0.2,
								transparent: true,
								opacity: 0.95
							})
						);
						const midT = (t0 + t1) / 2;
						dashMesh.position.lerpVectors(pStart, pEnd, midT).addScaledVector(perp, lateral);
						dashMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), chordDir);
						dashMesh.userData.isHBond = true;
						dashMesh.userData.baseBondColor = bondColor;
						slot.bondGroup.add(dashMesh);
					}
				}
			} else {
				const pStart = posA
					.clone()
					.addScaledVector(chordDir, tipA + 0.02)
					.sub(bondOrigin);
				const pEnd = posA
					.clone()
					.addScaledVector(chordDir, tipB - 0.02)
					.sub(bondOrigin);
				const clashGeom = new THREE.BufferGeometry().setFromPoints([pStart, pEnd]);
				const clashLine = new THREE.Line(
					clashGeom,
					new THREE.LineDashedMaterial({
						color: LAB.rose,
						dashSize: 0.08,
						gapSize: 0.08,
						transparent: true,
						opacity: 0.95
					})
				);
				clashLine.computeLineDistances();
				slot.bondGroup.add(clashLine);
			}
		} else {
			this.addBackboneNucleotideNode(
				posB,
				partnerInward,
				perp,
				false,
				slot.partnerBackboneGroup,
				false
			);

			const socketGroup = new THREE.Group();
			const pegCenter = posB.clone().addScaledVector(partnerInward, 0.29);
			const socketCenter = posB.clone().addScaledVector(partnerInward, 0.39);

			// Minimalist glycosidic connector peg from deoxyribose to docking socket
			const peg = new THREE.Mesh(
				new THREE.CylinderGeometry(0.026, 0.026, 0.18, 10),
				new THREE.MeshStandardMaterial({
					color: '#466a80',
					emissive: new THREE.Color('#224154').multiplyScalar(0.35),
					roughness: 0.4,
					transparent: true,
					opacity: 0.72
				})
			);
			peg.position.copy(pegCenter);
			peg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), partnerInward);
			socketGroup.add(peg);

			// Neutral macromolecular docking collar (scale-consistent, no purine/pyrimidine spoiler)
			const socketCollar = new THREE.Mesh(
				new THREE.TorusGeometry(0.115, 0.02, 8, 24),
				new THREE.MeshStandardMaterial({
					color: '#4c748c',
					emissive: new THREE.Color('#2d5a73').multiplyScalar(0.45),
					roughness: 0.35,
					transparent: true,
					opacity: 0.78
				})
			);
			socketCollar.position.copy(socketCenter);
			this.alignMeshToFrame(socketCollar, partnerInward, perp);
			socketCollar.rotateY(Math.PI / 2);
			socketCollar.userData.isSocket = true;
			socketGroup.add(socketCollar);

			const socketCap = new THREE.Mesh(
				new THREE.CylinderGeometry(0.092, 0.092, 0.022, 16),
				new THREE.MeshStandardMaterial({
					color: '#1b3140',
					emissive: new THREE.Color('#2d5a73').multiplyScalar(0.28),
					roughness: 0.45,
					transparent: true,
					opacity: 0.55
				})
			);
			socketCap.position.copy(socketCenter);
			socketCap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), partnerInward);
			socketCap.userData.isSocket = true;
			socketGroup.add(socketCap);

			const hitSphere = new THREE.Mesh(
				new THREE.SphereGeometry(0.38, 10, 8),
				new THREE.MeshBasicMaterial({ visible: false })
			);
			hitSphere.position.copy(socketCenter);
			socketGroup.add(hitSphere);

			this.addPickable(socketGroup, `partner:${index}`);
			slot.partnerGroup.add(socketGroup);

			const tipA = 0.32 + (isPurine(templateBase) ? 0.68 : 0.46);
			const guideStart = posA
				.clone()
				.addScaledVector(chordDir, tipA + 0.05)
				.sub(bondOrigin);
			const guideEnd = posB.clone().addScaledVector(partnerInward, 0.46).sub(bondOrigin);
			const guideGeom = new THREE.BufferGeometry().setFromPoints([guideStart, guideEnd]);
			const guideLine = new THREE.Line(
				guideGeom,
				new THREE.LineDashedMaterial({
					color: '#2c4c5e',
					dashSize: 0.08,
					gapSize: 0.1,
					transparent: true,
					opacity: 0.38
				})
			);
			guideLine.computeLineDistances();
			slot.bondGroup.add(guideLine);
		}
	}

	private animateSlotPlacement(index: number, correct: boolean): void {
		const slot = this.slots[index];
		if (!slot) return;
		this.activePlacementTween.get(index)?.();

		if (this.prefersReducedMotion) {
			slot.partnerGroup.position.set(0, 0, 0);
			slot.partnerGroup.scale.setScalar(1);
			slot.bondGroup.scale.setScalar(1);
			return;
		}

		const outwardDir = slot.chordDir.clone();
		const startOffset = outwardDir.multiplyScalar(0.95);
		slot.partnerGroup.position.copy(startOffset);
		slot.partnerGroup.scale.setScalar(0.55);
		slot.bondGroup.scale.setScalar(0.01);

		const pulseMat = slot.pulseRing.material as THREE.MeshBasicMaterial;
		pulseMat.color.set(correct ? LAB.good : LAB.rose);
		pulseMat.opacity = 0;

		const cancelFly = this.animator.add({
			duration: 0.46,
			ease: easeOutBack,
			onUpdate: (t) => {
				slot.partnerGroup.position.copy(startOffset).multiplyScalar(1 - t);
				slot.partnerGroup.scale.setScalar(0.55 + t * 0.45);
			},
			onComplete: () => {
				slot.partnerGroup.position.set(0, 0, 0);
				slot.partnerGroup.scale.setScalar(1);
			}
		});

		const setBondOpacity = (alpha: number) => {
			slot.bondGroup.traverse((child) => {
				if (child instanceof THREE.Mesh && child.userData.isHBond) {
					(child.material as THREE.MeshStandardMaterial).opacity = 0.95 * alpha;
				}
			});
		};
		setBondOpacity(0);

		const cancelBond = this.animator.add({
			duration: 0.34,
			delay: 0.18,
			ease: easeOutCubic,
			onUpdate: (t) => {
				slot.bondGroup.scale.setScalar(0.15 + t * 0.85);
				setBondOpacity(t);
				slot.pulseRing.scale.setScalar(0.75 + t * 1.15);
				pulseMat.opacity = Math.sin(t * Math.PI) * (correct ? 0.78 : 0.55);
			},
			onComplete: () => {
				slot.bondGroup.scale.setScalar(1);
				setBondOpacity(1);
				pulseMat.opacity = 0;
			}
		});

		this.activePlacementTween.set(index, () => {
			cancelFly();
			cancelBond();
			slot.partnerGroup.position.set(0, 0, 0);
			slot.partnerGroup.scale.setScalar(1);
			slot.bondGroup.scale.setScalar(1);
			setBondOpacity(1);
			pulseMat.opacity = 0;
		});
	}

	private triggerCompletionWave(): void {
		if (this.prefersReducedMotion) return;
		for (let i = 0; i < this.slots.length; i += 1) {
			const slot = this.slots[i];
			const pulseMat = slot.pulseRing.material as THREE.MeshBasicMaterial;
			pulseMat.color.set(LAB.accent);
			this.animator.add({
				duration: 0.65,
				delay: i * 0.075,
				ease: easeOutCubic,
				onUpdate: (t) => {
					this.completionPulseProgress.set(i, Math.sin(t * Math.PI));
					slot.pulseRing.scale.setScalar(0.85 + t * 1.45);
					pulseMat.opacity = Math.sin(t * Math.PI) * 0.7;
					this.updateVisualHighlights();
				},
				onComplete: () => {
					this.completionPulseProgress.delete(i);
					pulseMat.opacity = 0;
					this.updateVisualHighlights();
				}
			});
		}
	}

	private parsePickIndex(name: string | null): number | null {
		if (!name) return null;
		const parts = name.split(':');
		const idx = Number(parts[1]);
		return Number.isInteger(idx) && idx >= 0 && idx < this.slots.length ? idx : null;
	}

	private updateVisualHighlights(): void {
		const hoveredIdx = this.parsePickIndex(this.hoveredName);
		const selectedIdx = this.state.selectedIndex ?? null;
		const highlightedBase = this.state.highlightedBase ?? null;

		for (const slot of this.slots) {
			const isHovered = hoveredIdx === slot.index;
			const isSelected = !this.state.complete && selectedIdx === slot.index;
			const wave = this.completionPulseProgress.get(slot.index) ?? 0;

			const ringMat = slot.highlightRing.material as THREE.MeshBasicMaterial;
			if (isHovered) {
				ringMat.color.set(LAB.sky);
				ringMat.opacity = 0.85;
			} else if (isSelected) {
				ringMat.color.set(LAB.accent);
				ringMat.opacity = 0.72;
			} else {
				ringMat.opacity = 0;
			}

			const bridgeMat = slot.pairBridge.material as THREE.LineBasicMaterial;
			bridgeMat.opacity = isHovered ? 0.5 : isSelected ? 0.24 : 0;

			const applyBaseGlow = (group: THREE.Group) => {
				group.traverse((child) => {
					if (!(child instanceof THREE.Mesh)) return;
					if (child.userData.basePlate) {
						const mat = child.material as THREE.MeshStandardMaterial;
						const base = child.userData.base as string;
						const isErr = Boolean(child.userData.isError);
						const hex = isErr ? LAB.rose : (child.userData.baseColor as string);
						const matchesLegend = Boolean(highlightedBase && base === highlightedBase);
						const boost =
							(isErr ? 0.85 : 0.34) +
							(isHovered ? 0.42 : 0) +
							(isSelected ? 0.18 : 0) +
							(matchesLegend ? 0.58 : 0) +
							wave * 0.65;
						mat.emissive.set(hex).multiplyScalar(boost);
						const scale = matchesLegend ? 1.12 : isHovered ? 1.07 : 1;
						child.scale.setScalar(scale);
					} else if (child.userData.isSocket) {
						const mat = child.material as THREE.MeshStandardMaterial;
						mat.emissive
							.set(isSelected || isHovered ? LAB.accent : '#2d5a73')
							.multiplyScalar(isHovered ? 0.95 : isSelected ? 0.65 : 0.45);
						mat.opacity = isHovered || isSelected ? 0.95 : 0.72;
					}
				});
			};

			applyBaseGlow(slot.templateGroup);
			applyBaseGlow(slot.partnerGroup);

			slot.bondGroup.traverse((child) => {
				if (child instanceof THREE.Mesh && child.userData.isHBond) {
					const mat = child.material as THREE.MeshStandardMaterial;
					const hex = child.userData.baseBondColor as string;
					mat.emissive.set(hex).multiplyScalar(0.6 + (isHovered ? 0.55 : 0) + wave * 0.75);
				}
			});
		}
	}

	private readonly badgeWorld = new THREE.Vector3();
	private readonly badgeProjected = new THREE.Vector3();
	private readonly badgeScreenUp = new THREE.Vector3();
	private readonly badgeParentQuat = new THREE.Quaternion();
	private readonly badgeLocalUp = new THREE.Vector3();

	/** Keep the floating 1–8 badges clear of the bottom HUD row and canvas edge. */
	private clampIndexBadgesAboveHud(): void {
		const renderer = this.renderer;
		if (!renderer || this.indexBadges.length === 0) return;
		const height = renderer.domElement.clientHeight;
		if (height <= 0) return;

		const safeTop = (() => {
			const stage = renderer.domElement.closest('[data-molecular-stage]');
			const hud = stage?.querySelector<HTMLElement>('[data-molecular-hud]');
			const clearance = hud ? hud.offsetHeight + 28 : Math.max(96, height * 0.28);
			return height - clearance;
		})();
		for (const badge of this.indexBadges) {
			const sprite = badge.sprite;
			sprite.position.copy(badge.basePosition);
			sprite.getWorldPosition(this.badgeWorld);
			this.badgeProjected.copy(this.badgeWorld).project(this.camera);
			let screenY = ((1 - this.badgeProjected.y) / 2) * height;
			if (screenY <= safeTop) continue;

			// Convert screen-up into the badge's local space so the sprite rises
			// with the viewport rather than drifting sideways.
			this.badgeScreenUp
				.set(this.badgeProjected.x, this.badgeProjected.y + 0.1, this.badgeProjected.z)
				.unproject(this.camera)
				.sub(this.badgeWorld)
				.normalize();
			const parent = sprite.parent;
			if (parent) {
				parent.getWorldQuaternion(this.badgeParentQuat);
				this.badgeLocalUp
					.copy(this.badgeScreenUp)
					.applyQuaternion(this.badgeParentQuat.invert())
					.normalize();
			} else {
				this.badgeLocalUp.copy(this.badgeScreenUp);
			}

			const distance = this.camera.position.distanceTo(this.badgeWorld);
			const worldPerPixel = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * distance) / height;

			for (let pass = 0; pass < 2 && screenY > safeTop; pass += 1) {
				sprite.position.addScaledVector(
					this.badgeLocalUp,
					(screenY - safeTop + 10) * worldPerPixel
				);
				sprite.getWorldPosition(this.badgeWorld);
				this.badgeProjected.copy(this.badgeWorld).project(this.camera);
				screenY = ((1 - this.badgeProjected.y) / 2) * height;
			}
		}
	}

	protected override onFrame(dt: number, elapsed: number): void {
		if (this.motionPaused || this.prefersReducedMotion) {
			this.clampIndexBadgesAboveHud();
			return;
		}

		if (this.ambientParticles) {
			this.ambientParticles.rotation.y = elapsed * 0.025;
		}

		if (this.userInteracting) {
			this.clampIndexBadgesAboveHud();
			return;
		}

		if (this.state.introMode) {
			this.helixGroup.rotation.x += dt * 0.28;
			this.helixGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.16;
		} else if (this.state.complete) {
			this.helixGroup.rotation.x += dt * 0.36;
			this.helixGroup.rotation.y = Math.sin(elapsed * 0.4) * 0.12;
		} else {
			const targetX = 0.14 + Math.sin(elapsed * 0.38) * 0.14;
			const targetY = Math.sin(elapsed * 0.22) * 0.055;
			this.helixGroup.rotation.x += (targetX - this.helixGroup.rotation.x) * Math.min(1, dt * 4);
			this.helixGroup.rotation.y += (targetY - this.helixGroup.rotation.y) * Math.min(1, dt * 4);
		}

		const selectedIdx = this.state.selectedIndex;
		if (
			!this.state.complete &&
			selectedIdx !== null &&
			selectedIdx !== undefined &&
			this.slots[selectedIdx]
		) {
			const halo = this.slots[selectedIdx].highlightRing;
			const pulse = 1 + Math.sin(elapsed * 3.6) * 0.08;
			halo.scale.setScalar(pulse);
		}

		this.clampIndexBadgesAboveHud();
	}

	override dispose(): void {
		for (const cancel of this.activePlacementTween.values()) cancel();
		this.activePlacementTween.clear();
		this.cameraTweenCancel?.();
		this.cameraTweenCancel = null;
		if (this.ambientParticles) {
			disposeObject3D(this.ambientParticles);
			this.ambientParticles = null;
		}
		super.dispose();
	}
}

export function baseColour(base: string): string {
	return baseHex(base);
}
