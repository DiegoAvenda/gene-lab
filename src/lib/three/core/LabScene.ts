import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Animator } from './animator';

export interface LabSceneOptions {
	camera?: [number, number, number];
	lookAt?: [number, number, number];
	fov?: number;
	autoRotate?: boolean;
	fog?: boolean;
	enablePan?: boolean;
	minDistance?: number;
	maxDistance?: number;
	dampingFactor?: number;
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
	protected motionPaused = false;
	protected prefersReducedMotion = false;
	protected hoveredName: string | null = null;
	protected userInteracting = false;

	private readonly defaultCamera: THREE.Vector3;
	private readonly defaultLookAt: THREE.Vector3;
	private readonly enablePan: boolean;
	private readonly minDistance: number;
	private readonly maxDistance: number;
	private readonly dampingFactor: number;

	private container: HTMLElement | null = null;
	private resizeObserver: ResizeObserver | null = null;
	private pickables: THREE.Object3D[] = [];
	private pickHandler: ((name: string) => void) | null = null;
	private hoverHandler: ((name: string | null) => void) | null = null;
	private pointerStart: { x: number; y: number } | null = null;
	private pausedByHost = false;
	private renderRequested = true;
	private dampingUntil = 0;
	private lastHoverCheck = 0;
	private motionMediaQuery: MediaQueryList | null = null;
	private readonly raycaster = new THREE.Raycaster();
	private readonly pointer = new THREE.Vector2();

	private readonly onMotionPreferenceChange = (event: MediaQueryListEvent) => {
		this.prefersReducedMotion = event.matches;
		this.requestRender();
	};

	private readonly onVisibilityChange = () => {
		if (!this.renderer || this.disposed) return;
		if (document.hidden) {
			this.renderer.setAnimationLoop(null);
		} else if (!this.pausedByHost) {
			this.clock.getDelta();
			this.requestRender();
			this.renderer.setAnimationLoop(this.tick);
		}
	};

	private readonly onControlsStart = () => {
		this.userInteracting = true;
		this.dampingUntil = performance.now() + 1400;
		if (this.renderer) this.renderer.domElement.style.cursor = 'grabbing';
		this.requestRender();
	};

	private readonly onControlsEnd = () => {
		this.userInteracting = false;
		this.dampingUntil = performance.now() + 1200;
		if (this.renderer) {
			this.renderer.domElement.style.cursor = this.hoveredName ? 'pointer' : 'grab';
		}
		this.requestRender();
	};

	private readonly onControlsChange = () => {
		this.dampingUntil = Math.max(this.dampingUntil, performance.now() + 600);
		this.requestRender();
	};

	private findPickName(clientX: number, clientY: number): string | null {
		if (!this.renderer || this.pickables.length === 0) return null;
		const rect = this.renderer.domElement.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return null;
		this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
		this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
		this.raycaster.setFromCamera(this.pointer, this.camera);
		const hits = this.raycaster.intersectObjects(this.pickables, true);
		for (const hit of hits) {
			let node: THREE.Object3D | null = hit.object;
			while (node) {
				const name = node.userData?.pickName as string | undefined;
				if (name) return name;
				node = node.parent;
			}
		}
		return null;
	}

	private updateHover(name: string | null): void {
		if (name === this.hoveredName) return;
		this.hoveredName = name;
		if (this.renderer && !this.userInteracting) {
			this.renderer.domElement.style.cursor = name ? 'pointer' : 'grab';
		}
		this.onHover(name);
		this.hoverHandler?.(name);
		this.requestRender();
	}

	private readonly onPointerDown = (event: PointerEvent) => {
		this.pointerStart = { x: event.clientX, y: event.clientY };
	};

	private readonly onPointerMove = (event: PointerEvent) => {
		if (this.pointerStart || this.userInteracting || this.pickables.length === 0) return;
		const now = performance.now();
		if (now - this.lastHoverCheck < 24) return;
		this.lastHoverCheck = now;
		this.updateHover(this.findPickName(event.clientX, event.clientY));
	};

	private readonly onPointerLeave = () => {
		this.updateHover(null);
	};

	private readonly onPointerUp = (event: PointerEvent) => {
		if (!this.pointerStart || !this.renderer) return;
		const distance = Math.hypot(
			event.clientX - this.pointerStart.x,
			event.clientY - this.pointerStart.y
		);
		this.pointerStart = null;
		if (distance > 7) return;
		const name = this.findPickName(event.clientX, event.clientY);
		if (name) {
			this.pickHandler?.(name);
			this.requestRender();
		}
	};

	constructor(options: LabSceneOptions = {}) {
		this.defaultCamera = new THREE.Vector3(...(options.camera ?? [0, 1, 9]));
		this.defaultLookAt = new THREE.Vector3(...(options.lookAt ?? [0, 0.3, 0]));
		this.enablePan = options.enablePan ?? false;
		this.minDistance = options.minDistance ?? 4.5;
		this.maxDistance = options.maxDistance ?? 24;
		this.dampingFactor = options.dampingFactor ?? 0.06;

		this.camera = new THREE.PerspectiveCamera(options.fov ?? 42, 1, 0.1, 200);
		this.camera.position.copy(this.defaultCamera);
		this.camera.lookAt(new THREE.Vector3(...(options.lookAt ?? [0, 0, 0])));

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
		if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
			this.motionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
			this.prefersReducedMotion = this.motionMediaQuery.matches;
			this.motionMediaQuery.addEventListener('change', this.onMotionPreferenceChange);
		}
		if (typeof document !== 'undefined') {
			document.addEventListener('visibilitychange', this.onVisibilityChange);
		}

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
		renderer.domElement.style.cursor = 'grab';
		container.appendChild(renderer.domElement);
		this.renderer = renderer;

		const controls = new OrbitControls(this.camera, renderer.domElement);
		controls.enableDamping = true;
		controls.dampingFactor = this.dampingFactor;
		controls.enablePan = this.enablePan;
		controls.screenSpacePanning = true;
		controls.minDistance = this.minDistance;
		controls.maxDistance = this.maxDistance;
		controls.autoRotate = false;
		controls.autoRotateSpeed = 0.5;
		controls.target.copy(this.defaultLookAt);
		controls.update();
		controls.addEventListener('start', this.onControlsStart);
		controls.addEventListener('end', this.onControlsEnd);
		controls.addEventListener('change', this.onControlsChange);
		this.controls = controls;

		this.resizeObserver = new ResizeObserver(() => this.resize());
		this.resizeObserver.observe(container);
		this.resize();

		renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
		renderer.domElement.addEventListener('pointermove', this.onPointerMove);
		renderer.domElement.addEventListener('pointerleave', this.onPointerLeave);
		renderer.domElement.addEventListener('pointerup', this.onPointerUp);
		this.requestRender();
		if (!this.pausedByHost && !document.hidden) {
			renderer.setAnimationLoop(this.tick);
		}
	}

	resize(): void {
		if (!this.renderer || !this.container) return;
		const width = this.container.clientWidth;
		const height = this.container.clientHeight;
		if (width === 0 || height === 0) return;
		this.camera.aspect = width / height;
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(width, height, false);
		this.requestRender();
	}

	protected onFrame(_dt: number, _elapsed: number): void {
		/* subclass hook */
	}

	protected onHover(_name: string | null): void {
		/* subclass hook */
	}

	protected hasActiveMotion(): boolean {
		return true;
	}

	protected requestRender(): void {
		this.renderRequested = true;
	}

	setMotionPaused(paused: boolean): void {
		this.motionPaused = paused;
		this.requestRender();
	}

	resetView(): void {
		if (!this.controls) return;
		this.camera.position.copy(this.defaultCamera);
		this.controls.target.copy(this.defaultLookAt);
		this.controls.update();
		this.requestRender();
	}

	pause(): void {
		this.pausedByHost = true;
		this.renderer?.setAnimationLoop(null);
	}

	resume(): void {
		this.pausedByHost = false;
		if (this.disposed || !this.renderer || document.hidden) return;
		this.clock.getDelta();
		this.requestRender();
		this.renderer.setAnimationLoop(this.tick);
	}

	/** Called by the component after construction. Implementations may be async internally. */
	update(_state: unknown): void {
		/* subclass hook */
	}

	setPickHandler(handler: ((name: string) => void) | null): void {
		this.pickHandler = handler;
	}

	setHoverHandler(handler: ((name: string | null) => void) | null): void {
		this.hoverHandler = handler;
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
		this.motionMediaQuery?.removeEventListener('change', this.onMotionPreferenceChange);
		this.motionMediaQuery = null;
		if (typeof document !== 'undefined') {
			document.removeEventListener('visibilitychange', this.onVisibilityChange);
		}
		if (this.controls) {
			this.controls.removeEventListener('start', this.onControlsStart);
			this.controls.removeEventListener('end', this.onControlsEnd);
			this.controls.removeEventListener('change', this.onControlsChange);
			this.controls.dispose();
			this.controls = null;
		}
		if (this.renderer) {
			this.renderer.setAnimationLoop(null);
			this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
			this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
			this.renderer.domElement.removeEventListener('pointerleave', this.onPointerLeave);
			this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
			disposeObject3D(this.scene);
			this.renderer.dispose();
			this.renderer.forceContextLoss();
			this.renderer.domElement.remove();
			this.renderer = null;
		}
		this.container = null;
		this.pickables = [];
		this.pickHandler = null;
		this.hoverHandler = null;
	}

	private tick = (): void => {
		if (this.disposed || !this.renderer) return;
		const dt = Math.min(this.clock.getDelta(), 0.05);
		const dampingActive = this.userInteracting || performance.now() < this.dampingUntil;
		const activeMotion =
			this.animator.hasActive() || dampingActive || this.hasActiveMotion() || this.renderRequested;
		if (!activeMotion) return;

		this.renderRequested = false;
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
