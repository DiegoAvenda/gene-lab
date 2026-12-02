import * as THREE from 'three';
import { BASE_COLORS, type Nucleotide } from '$lib/game-engine/genetics/types';

export const LAB = {
	accent: '#45e0c8',
	accentDim: '#1e8b7d',
	sky: '#56b8f5',
	violet: '#9b8cff',
	amber: '#f2b84b',
	rose: '#fb7185',
	good: '#4ade80',
	muted: '#8399a8',
	faint: '#5a7080',
	line: '#1b2a36',
	background: '#070c12'
} as const;

export function baseHex(base: string): string {
	return BASE_COLORS[base as Nucleotide] ?? LAB.muted;
}

export function baseMaterial(base: string, muted = false): THREE.MeshStandardMaterial {
	const color = new THREE.Color(baseHex(base));
	return new THREE.MeshStandardMaterial({
		color: muted ? color.clone().multiplyScalar(0.28) : color,
		emissive: color.clone().multiplyScalar(muted ? 0.12 : 0.42),
		roughness: 0.32,
		metalness: 0.18
	});
}

export function aminoMaterial(color: string): THREE.MeshStandardMaterial {
	const base = new THREE.Color(color);
	return new THREE.MeshStandardMaterial({
		color: base,
		emissive: base.clone().multiplyScalar(0.32),
		roughness: 0.38,
		metalness: 0.22
	});
}
