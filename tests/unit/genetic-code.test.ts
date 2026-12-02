import { describe, expect, it } from 'vitest';
import {
	ALL_CODONS,
	GENETIC_CODE,
	codonGroupsByAminoAcid,
	codonMeaning,
	geneticCodeTable,
	lookupCodon,
	stopCodons
} from '$lib/game-engine/translation/genetic-code';
import { AMINO_ACIDS, isStartCodon, isStopCodon } from '$lib/game-engine/amino-acids/amino-acids';

/**
 * Independently written reference table (standard genetic code, NCBI table 1).
 * This is deliberately not generated from the production data.
 */
const REFERENCE: Record<string, string> = {
	// U
	UUU: 'F',
	UUC: 'F',
	UUA: 'L',
	UUG: 'L',
	UCU: 'S',
	UCC: 'S',
	UCA: 'S',
	UCG: 'S',
	UAU: 'Y',
	UAC: 'Y',
	UAA: '*',
	UAG: '*',
	UGU: 'C',
	UGC: 'C',
	UGA: '*',
	UGG: 'W',
	// C
	CUU: 'L',
	CUC: 'L',
	CUA: 'L',
	CUG: 'L',
	CCU: 'P',
	CCC: 'P',
	CCA: 'P',
	CCG: 'P',
	CAU: 'H',
	CAC: 'H',
	CAA: 'Q',
	CAG: 'Q',
	CGU: 'R',
	CGC: 'R',
	CGA: 'R',
	CGG: 'R',
	// A
	AUU: 'I',
	AUC: 'I',
	AUA: 'I',
	AUG: 'M',
	ACU: 'T',
	ACC: 'T',
	ACA: 'T',
	ACG: 'T',
	AAU: 'N',
	AAC: 'N',
	AAA: 'K',
	AAG: 'K',
	AGU: 'S',
	AGC: 'S',
	AGA: 'R',
	AGG: 'R',
	// G
	GUU: 'V',
	GUC: 'V',
	GUA: 'V',
	GUG: 'V',
	GCU: 'A',
	GCC: 'A',
	GCA: 'A',
	GCG: 'A',
	GAU: 'D',
	GAC: 'D',
	GAA: 'E',
	GAG: 'E',
	GGU: 'G',
	GGC: 'G',
	GGA: 'G',
	GGG: 'G'
};

describe('standard genetic code', () => {
	it('contains all 64 codons exactly once', () => {
		expect(Object.keys(GENETIC_CODE)).toHaveLength(64);
		expect(new Set(ALL_CODONS).size).toBe(64);
		expect(new Set(ALL_CODONS)).toEqual(new Set(Object.keys(REFERENCE)));
	});

	it('matches an independent 64-entry reference table', () => {
		for (const [codon, aminoAcid] of Object.entries(REFERENCE)) {
			const entry = lookupCodon(codon);
			expect(entry, codon).not.toBeNull();
			if (aminoAcid === '*') {
				expect(entry?.isStop, codon).toBe(true);
				expect(entry?.aminoAcid, codon).toBeNull();
			} else {
				expect(entry?.aminoAcid, codon).toBe(aminoAcid);
				expect(entry?.isStop, codon).toBe(false);
			}
		}
	});

	it('has 61 amino-acid codons, 3 stops and 20 standard amino acids', () => {
		const sense = ALL_CODONS.filter((codon) => !GENETIC_CODE[codon].isStop);
		expect(sense).toHaveLength(61);
		expect(stopCodons().sort()).toEqual(['UAA', 'UAG', 'UGA']);
		expect(new Set(sense.map((codon) => GENETIC_CODE[codon].aminoAcid)).size).toBe(20);
		expect(AMINO_ACIDS).toHaveLength(20);
		expect(new Set(AMINO_ACIDS.map((aminoAcid) => aminoAcid.code)).size).toBe(20);
	});

	it('recognises the start codon', () => {
		expect(isStartCodon('AUG')).toBe(true);
		expect(GENETIC_CODE.AUG.isStart).toBe(true);
		expect(isStartCodon('AUU')).toBe(false);
	});

	it('recognises all three stop codons and no others', () => {
		expect(isStopCodon('UAA')).toBe(true);
		expect(isStopCodon('UAG')).toBe(true);
		expect(isStopCodon('UGA')).toBe(true);
		expect(isStopCodon('UGG')).toBe(false);
	});

	it('groups synonymous codons', () => {
		expect(GENETIC_CODE.GGU.aminoAcid).toBe('G');
		expect(GENETIC_CODE.GGC.aminoAcid).toBe('G');
		expect(GENETIC_CODE.GGA.aminoAcid).toBe('G');
		expect(GENETIC_CODE.GGG.aminoAcid).toBe('G');
		expect(codonGroupsByAminoAcid().G.sort()).toEqual(['GGA', 'GGC', 'GGG', 'GGU']);
		expect(codonGroupsByAminoAcid().STOP.sort()).toEqual(['UAA', 'UAG', 'UGA']);
	});

	it('exposes a 4x4 table with four third-base choices per cell', () => {
		const rows = geneticCodeTable();
		expect(rows).toHaveLength(4);
		expect(rows[0].columns).toHaveLength(4);
		expect(rows[0].columns[0].entries).toHaveLength(4);
		expect(rows.map((row) => row.firstBase)).toEqual(['U', 'C', 'A', 'G']);
	});

	it('describes codons as instructions, never as amino acids', () => {
		expect(codonMeaning('AUG')).toContain('Specifies M');
		expect(codonMeaning('AUG')).toContain('Methionine');
		expect(codonMeaning('UAA')).toBe('Stop signal (does not encode an amino acid)');
	});
});
