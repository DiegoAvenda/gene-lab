import * as THREE from 'three';
import { baseHex } from './materials';

export interface TextSpriteOptions {
	color?: string;
	background?: string | null;
	scale?: number;
	fontSize?: number;
	bold?: boolean;
	font?: 'mono' | 'sans';
	width?: number;
	height?: number;
}

export function createTextSprite(text: string, options: TextSpriteOptions = {}): THREE.Sprite {
	const {
		color = '#e7f1f7',
		background = 'rgba(7,12,18,0.78)',
		scale = 1,
		fontSize = 54,
		bold = true,
		font = 'mono',
		width = 256,
		height = 128
	} = options;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('2D canvas unavailable');
	ctx.clearRect(0, 0, width, height);

	if (background) {
		const radius = 18;
		ctx.beginPath();
		ctx.roundRect(4, 4, width - 8, height - 8, radius);
		ctx.fillStyle = background;
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.strokeStyle = 'rgba(255,255,255,0.1)';
		ctx.stroke();
	}

	ctx.fillStyle = color;
	ctx.font = `${bold ? '600 ' : '400 '}${fontSize}px ${
		font === 'mono' ? "'JetBrains Mono', monospace" : "'Inter', sans-serif"
	}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(text, width / 2, height / 2 + 2);

	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 4;
	const material = new THREE.SpriteMaterial({
		map: texture,
		transparent: true,
		depthWrite: false,
		opacity: 0.98
	});
	const sprite = new THREE.Sprite(material);
	sprite.scale.set(scale, (scale * height) / width, 1);
	sprite.renderOrder = 5;
	return sprite;
}

/** A nucleotide bead: coloured sphere + base letter. */
export function createBaseBead(
	base: string,
	options: { radius?: number; muted?: boolean } = {}
): THREE.Group {
	const { radius = 0.32, muted = false } = options;
	const color = new THREE.Color(baseHex(base));
	const group = new THREE.Group();
	const sphere = new THREE.Mesh(
		new THREE.SphereGeometry(radius, 24, 18),
		new THREE.MeshStandardMaterial({
			color: muted ? color.clone().multiplyScalar(0.3) : color,
			emissive: color.clone().multiplyScalar(muted ? 0.08 : 0.45),
			roughness: 0.3,
			metalness: 0.2
		})
	);
	group.add(sphere);
	const label = createTextSprite(base || '·', {
		color: muted ? '#8399a8' : '#05100e',
		background: null,
		scale: radius * 2.6,
		fontSize: 76,
		width: 128,
		height: 128
	});
	label.position.z = radius * 1.02;
	group.add(label);
	group.userData.base = base;
	return group;
}

/** An amino acid token used in codon and protein views. */
export function createAminoToken(label: string, color: string, radius = 0.3): THREE.Group {
	const group = new THREE.Group();
	const mesh = new THREE.Mesh(
		new THREE.IcosahedronGeometry(radius, 0),
		new THREE.MeshStandardMaterial({
			color,
			emissive: new THREE.Color(color).multiplyScalar(0.4),
			roughness: 0.3,
			metalness: 0.3,
			flatShading: true
		})
	);
	group.add(mesh);
	const sprite = createTextSprite(label, {
		color: '#ffffff',
		background: null,
		scale: radius * 3,
		fontSize: label.length > 3 ? 40 : 64,
		width: 256,
		height: 128
	});
	sprite.position.z = radius * 1.3;
	group.add(sprite);
	return group;
}

export interface BlobOptions {
	color: string;
	radius: number;
	seed?: number;
	opacity?: number;
	detail?: number;
}

/** A deterministic, organic-looking molecular body (not an atomic model). */
export function createOrganicBlob(options: BlobOptions): THREE.Group {
	const { color, radius, seed = 1, opacity = 0.55, detail = 2 } = options;
	const geometry = new THREE.IcosahedronGeometry(radius, detail);
	const position = geometry.getAttribute('position') as THREE.BufferAttribute;
	const vector = new THREE.Vector3();
	for (let i = 0; i < position.count; i += 1) {
		vector.fromBufferAttribute(position, i);
		const n = vector.clone().normalize();
		const wobble =
			1 +
			0.11 * Math.sin(n.x * 4.1 + seed) +
			0.08 * Math.cos(n.y * 5.3 + seed * 1.7) +
			0.06 * Math.sin(n.z * 6.7 + seed * 0.3);
		vector.multiplyScalar(wobble);
		position.setXYZ(i, vector.x, vector.y, vector.z);
	}
	position.needsUpdate = true;
	geometry.computeVertexNormals();

	const group = new THREE.Group();
	const material = new THREE.MeshStandardMaterial({
		color,
		emissive: new THREE.Color(color).multiplyScalar(0.18),
		transparent: opacity < 1,
		opacity,
		roughness: 0.42,
		metalness: 0.15,
		side: THREE.DoubleSide,
		depthWrite: opacity >= 1
	});
	group.add(new THREE.Mesh(geometry, material));

	const wire = new THREE.Mesh(
		new THREE.IcosahedronGeometry(radius * 1.008, Math.max(1, detail - 1)),
		new THREE.MeshBasicMaterial({
			color,
			wireframe: true,
			transparent: true,
			opacity: 0.1,
			depthWrite: false
		})
	);
	group.add(wire);
	return group;
}

export function createTube(
	points: THREE.Vector3[],
	radius: number,
	color: string,
	opacity = 1,
	radialSegments = 8
): THREE.Mesh {
	const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.4);
	const geometry = new THREE.TubeGeometry(
		curve,
		Math.max(20, points.length * 4),
		radius,
		radialSegments,
		false
	);
	return new THREE.Mesh(
		geometry,
		new THREE.MeshStandardMaterial({
			color,
			emissive: new THREE.Color(color).multiplyScalar(0.25),
			roughness: 0.4,
			metalness: 0.2,
			transparent: opacity < 1,
			opacity
		})
	);
}

export function createBondLine(
	from: THREE.Vector3,
	to: THREE.Vector3,
	color = '#7c96a6',
	opacity = 0.6
): THREE.Line {
	const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
	return new THREE.Line(
		geometry,
		new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
	);
}

export function createRing(radius: number, color: string, thickness = 0.04): THREE.Mesh {
	return new THREE.Mesh(
		new THREE.TorusGeometry(radius, thickness, 8, 64),
		new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5 })
	);
}
