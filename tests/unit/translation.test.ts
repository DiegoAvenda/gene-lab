import { describe, expect, it } from 'vitest';
import {
	peptideString,
	translateCodons,
	translateExample,
	translateMrna
} from '$lib/game-engine/translation/translation';
import { exampleCodonMeanings, EXAMPLE_MRNA } from '$lib/game-engine/amino-acids/protein';
import {
	anticodonForCodon,
	buildTrnaChoices,
	formatAnticodon,
	parseAnticodon,
	trnaForCodon,
	trnaMatchesCodon
} from '$lib/game-engine/translation/trna';
import { ALL_CODONS } from '$lib/game-engine/translation/genetic-code';

describe('translation', () => {
	it('translates the teaching fragment AUG GGC UUU UAA', () => {
		const result = translateExample();
		expect(result.peptide).toEqual(['M', 'G', 'F']);
		expect(peptideString(result.peptide)).toBe('MGF');
		expect(result.codons).toEqual(['AUG', 'GGC', 'UUU', 'UAA']);
		expect(result.stopCodon).toBe('UAA');
		expect(result.terminated).toBe(true);
		expect(result.startIndex).toBe(0);
	});

	it('never includes a stop codon in the peptide', () => {
		const outcome = translateMrna(EXAMPLE_MRNA, { requireStopCodon: true });
		expect(outcome.ok).toBe(true);
		if (outcome.ok) {
			expect(outcome.result.steps.at(-1)?.isStop).toBe(true);
			expect(outcome.result.steps.at(-1)?.aminoAcid).toBeNull();
			expect(outcome.result.peptide).not.toContain('*');
			expect(outcome.result.peptide).toHaveLength(3);
		}
	});

	it('starts at the first AUG and ignores preceding bases', () => {
		const outcome = translateMrna('GGGAUGGGCUUUUAA', {
			requireStartCodon: true,
			requireStopCodon: true
		});
		expect(outcome.ok).toBe(true);
		if (outcome.ok) {
			expect(outcome.result.startIndex).toBe(3);
			expect(outcome.result.peptide).toEqual(['M', 'G', 'F']);
		}
	});

	it('reports the absence of a start codon', () => {
		const outcome = translateMrna('GGCUUUUAA', { requireStartCodon: true });
		expect(outcome.ok).toBe(false);
		if (!outcome.ok) expect(outcome.error).toMatch(/No AUG/);
	});

	it('supports unterminated fragments but can require a stop', () => {
		const open = translateMrna('AUGGGC', { requireStopCodon: false });
		expect(open.ok).toBe(true);
		if (open.ok) {
			expect(open.result.terminated).toBe(false);
			expect(open.result.peptide).toEqual(['M', 'G']);
		}
		const strict = translateMrna('AUGGGC', { requireStopCodon: true });
		expect(strict.ok).toBe(false);
	});

	it('rejects invalid nucleotides', () => {
		expect(translateMrna('AUGT').ok).toBe(false);
	});

	it('translates codons without conflating codons and amino acids', () => {
		const entries = translateCodons(['AUG', 'UGG', 'UAA']);
		expect(entries[0]).toEqual({ codon: 'AUG', aminoAcid: 'M', isStop: false });
		expect(entries[1]).toEqual({ codon: 'UGG', aminoAcid: 'W', isStop: false });
		expect(entries[2]).toEqual({ codon: 'UAA', aminoAcid: null, isStop: true });
	});

	it('uses the illustrative fragment for Lesson 05', () => {
		expect(exampleCodonMeanings()).toEqual([
			{ codon: 'AUG', meaning: 'M', aminoAcid: 'M' },
			{ codon: 'GGC', meaning: 'G', aminoAcid: 'G' },
			{ codon: 'UUU', meaning: 'F', aminoAcid: 'F' },
			{ codon: 'UAA', meaning: 'STOP', aminoAcid: null }
		]);
	});
});

describe('tRNA and anticodons', () => {
	it('builds antiparallel anticodons for each codon', () => {
		expect(anticodonForCodon('AUG')).toBe('UAC');
		expect(anticodonForCodon('GGC')).toBe('CCG');
		expect(anticodonForCodon('UUU')).toBe('AAA');
		expect(formatAnticodon('UAC')).toBe("3'-UAC-5'");
	});

	it('matches anticodons against codons with correct orientation', () => {
		expect(trnaMatchesCodon("3'-UAC-5'", 'AUG')).toBe(true);
		expect(trnaMatchesCodon('UAC', 'AUG')).toBe(true);
		expect(trnaMatchesCodon('CAU', 'AUG')).toBe(false);
		expect(trnaMatchesCodon('3′-UAC-5′', 'AUG')).toBe(true);
		expect(parseAnticodon("3'-UAC-5'")).toBe('UAC');
	});

	it('carries the amino acid specified by the cognate codon', () => {
		expect(trnaForCodon('AUG')).toMatchObject({
			anticodon: 'UAC',
			codon: 'AUG',
			aminoAcid: 'M'
		});
		expect(trnaForCodon('GGC')).toMatchObject({ anticodon: 'CCG', aminoAcid: 'G' });
		expect(trnaForCodon('UAA')).toBeNull();
	});

	it('offers the correct tRNA among unique, real distractors', () => {
		for (const codon of ['AUG', 'GGC', 'UUU']) {
			const choices = buildTrnaChoices(codon, ALL_CODONS, 4);
			expect(choices).toHaveLength(4);
			expect(choices.filter((choice) => choice.codon === codon)).toHaveLength(1);
			expect(choices.filter((choice) => trnaMatchesCodon(choice.anticodon, codon))).toHaveLength(1);
			expect(new Set(choices.map((choice) => choice.anticodon)).size).toBe(4);
		}
	});
});
