import type { MountedScene, SceneKind } from './types';

/**
 * All Three.js imports live behind dynamic imports. This module is safe to
 * reference from SSR components: no WebGL code is evaluated until createLabScene
 * is called in the browser.
 */
export async function createLabScene(kind: SceneKind): Promise<MountedScene> {
	switch (kind) {
		case 'dna': {
			const { DnaScene } = await import('./DnaScene');
			return new DnaScene();
		}
		case 'transcription': {
			const { TranscriptionScene } = await import('./TranscriptionScene');
			return new TranscriptionScene();
		}
		case 'codons': {
			const { CodonScene } = await import('./CodonScene');
			return new CodonScene();
		}
		case 'ribosome': {
			const { RibosomeScene } = await import('./RibosomeScene');
			return new RibosomeScene();
		}
		case 'protein': {
			const { ProteinScene } = await import('./ProteinScene');
			return new ProteinScene();
		}
		case 'flagellin': {
			const { FlagellinScene } = await import('./FlagellinScene');
			return new FlagellinScene();
		}
		default: {
			const exhaustive: never = kind;
			throw new Error(`Unknown scene kind: ${String(exhaustive)}`);
		}
	}
}
