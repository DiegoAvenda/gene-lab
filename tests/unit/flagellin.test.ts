import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	FLAGELLIN,
	FLAGELLIN_FACTS,
	FLAGELLUM_ASSEMBLY_ORDER,
	FLIC_SEQUENCE
} from '$lib/game-engine/missions/flagellin';

interface FlagellinAsset {
	pdbId: string;
	sequence: string;
	residues: { i: number; aa: string; x: number; y: number; z: number }[];
	resolution: number;
}

const asset = JSON.parse(
	readFileSync(new URL('../../static/assets/flagellin-1ucu-ca.json', import.meta.url), 'utf8')
) as FlagellinAsset;

describe('flagellin reference data', () => {
	it('uses the verified UniProt P06179 sequence', () => {
		expect(FLIC_SEQUENCE).toHaveLength(495);
		expect(FLAGELLIN.precursorLength).toBe(495);
		expect(FLAGELLIN.massDa).toBe(51612);
		expect(FLIC_SEQUENCE.startsWith('MAQVINTNSLSLLTQNNLNKSQSALGTAIERL')).toBe(true);
		expect(FLIC_SEQUENCE.endsWith('AQANQVPQNVLSLLR')).toBe(true);
		expect(FLIC_SEQUENCE).toMatch(/^[ACDEFGHIKLMNPQRSTVWY]+$/);
	});

	it('describes flagellin as a filament component, not the motor', () => {
		expect(FLAGELLIN.function).toMatch(/subunit protein/i);
		expect(FLAGELLIN.function).toMatch(/filament/i);
		expect(FLAGELLIN.notTheMotor).toMatch(/separate/i);
		expect(FLAGELLIN_FACTS.join(' ')).toMatch(/not the motor/i);
	});

	it('ships a real PDB-derived CA backbone', () => {
		expect(asset.pdbId).toBe('1UCU');
		expect(asset.resolution).toBe(4);
		expect(asset.residues).toHaveLength(494);
		expect(asset.sequence).toHaveLength(494);
		// PDB 1UCU models mature flagellin without the initiator methionine.
		const matureReference = FLIC_SEQUENCE.slice(1);
		const differences = [...asset.sequence]
			.map((residue, index) => ({ residue, reference: matureReference[index], index }))
			.filter((entry) => entry.residue !== entry.reference);
		// The straight-filament mutant carries a single A449V substitution.
		expect(differences).toEqual([{ residue: 'V', reference: 'A', index: 448 }]);
		expect(asset.residues[0].aa).toBe('A');
		expect(asset.residues.every((residue) => Number.isFinite(residue.x))).toBe(true);
		const extent = Math.max(
			...asset.residues.map((r) => Math.abs(r.x)),
			...asset.residues.map((r) => Math.abs(r.y)),
			...asset.residues.map((r) => Math.abs(r.z))
		);
		expect(extent).toBeGreaterThan(10);
		expect(extent).toBeLessThan(500);
	});

	it('cites only real, relevant sources', () => {
		expect(FLAGELLIN.sources.map((source) => source.url)).toEqual(
			expect.arrayContaining([
				'https://www.uniprot.org/uniprotkb/P06179/entry',
				'https://www.rcsb.org/structure/1UCU'
			])
		);
		expect(FLAGELLUM_ASSEMBLY_ORDER).toEqual(['export-apparatus', 'motor', 'hook', 'filament']);
	});
});
