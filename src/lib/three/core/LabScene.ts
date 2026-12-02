import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Animator } from './animator';

export interface LabSceneOptions {
	camera?: [number, number, number];
	lookAt?: [number, number, number];
	fov?: number;
	autoRotate?: boolean;
	fog?: boolean;
}

/** Shared Three.js lifecycle: renderer, camera, controls, resize, picking, disposal. */
export class LabScene {
	readonly scene = new THREE.Scene();
	readonly camera: THREE.PerspectiveCamera;
	readonly animator = new Animator();
	renderer: THREE.WebGLRenderer | null = null;
	controls: OrbitControls | null = null;
	protected elapsed = 0;
	protected readonly clock = new THREE.Clock();
	protected disposed = false;

	private container: HTMLElement | null = null;
	private resizeObserver: ResizeObserver | null = null;
	private pickables: THREE.Object3D[] = [];
	private pickHandler: ((name: string) => void) | null = null;
	private pointerStart: { x: number; y: number } | null = null;
	private readonly raycaster = new THREE.Raycaster();
	private readonly pointer = new THREE.Vector2();
	private readonly onPointerDown = (event: PointerEvent) => {
		this.pointerStart = { x: event.clientX, y: event.clientY };
	};
	private readonly onPointerUp = (event: PointerEvent) => {
		if (!this.pointerStart || !this.renderer || !this.pickHandler) return;
		const distance = Math.hypot(
			event.clientX - this.pointerStart.x,
			event.clientY - this.pointerStart.y
		);
		this.pointerStart = null;
		if (distance > 7) return;
		const rect = this.renderer.domElement.getBoundingClientRect();
		this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
		this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
		this.raycaster.setFromCamera(this.pointer, this.camera);
		const hits = this.raycaster.intersectObjects(this.pickables, true);
		for (const hit of hits) {
			let node: THREE.Object3D | null = hit.object;
			while (node) {
				const name = node.userData?.pickName as string | undefined;
				if (name) {
					this.pickHandler(name);
					return;
				}
				node = node.parent;
			}
		}
	};

	constructor(options: LabSceneOptions = {}) {
		this.camera = new THREE.PerspectiveCamera(options.fov ?? 42, 1, 0.1, 200);
		this.camera.position.set(...(options.camera ?? [0, 1, 9]));
		const target = new THREE.Vector3(...(options.lookAt ?? [0, 0, 0]));
		this.camera.lookAt(target);

		this.scene.background = new THREE.Color('#070c12');
		if (options.fog !== false) this.scene.fog = new THREE.FogExp2('#070c12', 0.03);

		const hemisphere = new THREE.HemisphereLight('#bdf6ff', '#081018', 1.1);
		this.scene.add(hemisphere);
		const key = new THREE.DirectionalLight('#ffffff', 2.2);
		key.position.set(4, 7, 6);
		this.scene.add(key);
		const rim = new THREE.DirectionalLight('#45e0c8', 1.4);
		rim.position.set(-6, 2, -3);
		this.scene.add(rim);
		const violetRim = new THREE.DirectionalLight('#9b8cff', 0.9);
		violetRim.position.set(6, -4, 3);
		this.scene.add(violetRim);
		const glow = new THREE.PointLight('#45e0c8', 24, 30, 1.8);
		glow.position.set(-4, 3, 4);
		this.scene.add(glow);
		this.scene.add(new THREE.AmbientLight('#8fb7c9', 0.22));
	}

	mount(container: HTMLElement): void {
		if (this.disposed) return;
		this.container = container;
		const renderer = new THREE.WebGLRenderer({
			antialias: true,
			alpha: false,
			powerPreference: 'high-performance'
		});
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		renderer.setSize(container.clientWidth || 600, container.clientHeight || 400, false);
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.toneMappingExposure = 1.05;
		renderer.domElement.style.display = 'block';
		renderer.domElement.style.width = '100%';
		renderer.domElement.style.height = '100%';
		renderer.domElement.style.touchAction = 'none';
		container.appendChild(renderer.domElement);
		this.renderer = renderer;

		const controls = new OrbitControls(this.camera, renderer.domElement);
		controls.enableDamping = true;
		controls.dampingFactor = 0.06;
		controls.enablePan = false;
		controls.minDistance = 4.5;
		controls.maxDistance = 24;
		controls.autoRotate = false;
		controls.autoRotateSpeed = 0.5;
		controls.target.set(0, 0.3, 0);
		controls.update();
		this.controls = controls;

		this.resizeObserver = new ResizeObserver(() => this.resize());
		this.resizeObserver.observe(container);
		this.resize();

		renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
		renderer.domElement.addEventListener('pointerup', this.onPointerUp);
		renderer.setAnimationLoop(this.tick);
	}

	resize(): void {
		if (!this.renderer || !this.container) return;
		const width = this.container.clientWidth;
		const height = this.container.clientHeight;
		if (width === 0 || height === 0) return;
		this.camera.aspect = width / height;
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(width, height, false);
	}

	protected onFrame(_dt: number, _elapsed: number): void {
		/* subclass hook */
	}

	pause(): void {
		this.renderer?.setAnimationLoop(null);
	}

	resume(): void {
		if (this.disposed || !this.renderer) return;
		this.clock.getDelta();
		this.renderer.setAnimationLoop(this.tick);
	}

	/** Called by the component after construction. Implementations may be async internally. */
	update(_state: unknown): void {
		/* subclass hook */
	}

	setPickHandler(handler: ((name: string) => void) | null): void {
		this.pickHandler = handler;
	}

	addPickable(object: THREE.Object3D, name: string): void {
		object.userData.pickName = name;
		this.pickables.push(object);
	}

	clearPickables(): void {
		this.pickables = [];
	}

	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.animator.clear();
		this.resizeObserver?.disconnect();
		this.resizeObserver = null;
		if (this.renderer) {
			this.renderer.setAnimationLoop(null);
			this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
			this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
			disposeObject3D(this.scene);
			this.renderer.dispose();
			this.renderer.forceContextLoss();
			this.renderer.domElement.remove();
			this.renderer = null;
		}
		this.controls?.dispose();
		this.controls = null;
		this.container = null;
		this.pickables = [];
		this.pickHandler = null;
	}

	private tick = (): void => {
		if (this.disposed || !this.renderer) return;
		const dt = Math.min(this.clock.getDelta(), 0.05);
		this.elapsed += dt;
		this.animator.update(dt);
		this.controls?.update();
		this.onFrame(dt, this.elapsed);
		this.renderer.render(this.scene, this.camera);
	};
}

export function disposeObject3D(root: THREE.Object3D): void {
	root.traverse((object) => {
		const mesh = object as THREE.Mesh;
		if (mesh.geometry) mesh.geometry.dispose();
		const material = (mesh as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
		if (!material) return;
		const materials = Array.isArray(material) ? material : [material];
		for (const entry of materials) {
			const record = entry as THREE.Material & Record<string, unknown>;
			for (const value of Object.values(record)) {
				if (value instanceof THREE.Texture) value.dispose();
			}
			entry.dispose();
		}
	});
}

export function clearGroup(group: THREE.Object3D): void {
	for (const child of [...group.children]) {
		group.remove(child);
		disposeObject3D(child);
	}
}
