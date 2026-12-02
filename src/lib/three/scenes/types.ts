/** Serialisable state contracts shared by Svelte lessons and Three.js scenes. */

export type SceneKind = 'dna' | 'transcription' | 'codons' | 'ribosome' | 'protein' | 'flagellin';

export interface MountedScene {
	mount(container: HTMLElement): void;
	update(state: unknown): void;
	setPickHandler(handler: ((name: string) => void) | null): void;
	setHoverHandler?: (handler: ((name: string | null) => void) | null) => void;
	resetView?: () => void;
	setMotionPaused?: (paused: boolean) => void;
	pause?(): void;
	resume?(): void;
	dispose(): void;
}

export interface DnaPlacementEvent {
	index: number;
	base: string;
	correct: boolean;
	nonce: number;
}

export interface DnaSceneState {
	template: string;
	partner: (string | null)[];
	target: string;
	complete: boolean;
	errorIndex: number | null;
	selectedIndex?: number | null;
	introMode?: boolean;
	highlightedBase?: string | null;
	lastPlaced?: DnaPlacementEvent | null;
}

export interface TranscriptionSceneState {
	template: string;
	coding: string;
	built: (string | null)[];
	target: string;
	complete: boolean;
	errorIndex: number | null;
}

export interface CodonSceneState {
	mrna: string;
	boundaries: number[];
	assignments: Record<string, string>;
	selectedCodon: string | null;
	grouped: boolean;
}

export interface RibosomeTrnaView {
	anticodon: string;
	aminoAcid: string | null;
}

export type TranslationPhase =
	'load' | 'select' | 'dock' | 'bond' | 'translocate' | 'terminate' | 'done';

export interface RibosomeSceneState {
	mrna: string;
	codonIndex: number;
	phase: TranslationPhase;
	selectedTrna: RibosomeTrnaView | null;
	chain: string[];
	terminated: boolean;
	errorNonce: number;
}

export interface ProteinSceneState {
	level: 'primary' | 'secondary' | 'tertiary' | 'quaternary';
	placed: string[];
}

export interface FlagellinSceneState {
	view: 'structure' | 'filament';
	assembled: string[];
	selected: string | null;
	loaded: boolean;
}

export function detectWebGL(): boolean {
	if (typeof window === 'undefined') return false;
	try {
		const canvas = document.createElement('canvas');
		const context =
			canvas.getContext('webgl2') ||
			canvas.getContext('webgl') ||
			canvas.getContext('experimental-webgl');
		return Boolean(context);
	} catch {
		return false;
	}
}
