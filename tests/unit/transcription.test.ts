import { describe, expect, it } from 'vitest';
import {
	codingStrandFromTemplate,
	transcribeDnaTemplate,
	validateRnaSequence
} from '$lib/game-engine/genetics/rna';
import {
	defaultCodonBoundaries,
	isCodon,
	parseCodons,
	splitCodons,
	validateCodonGrouping
} from '$lib/game-engine/genetics/codons';

const TEMPLATE = 'TACCCGAAAATT';

describe('transcription', () => {
	it("transcribes the illustrative template 3'-TAC CCG AAA ATT-5'", () => {
		expect(transcribeDnaTemplate(TEMPLATE)).toBe('AUGGGCUUUUAA');
		expect(transcribeDnaTemplate('TAC CCG AAA ATT')).toBe('AUG GGC UUU UAA'.replaceAll(' ', ''));
	});

	it('uses U instead of T in mRNA', () => {
		expect(transcribeDnaTemplate('AAAA')).toBe('UUUU');
		expect(validateRnaSequence('AUGC').ok).toBe(true);
		const withT = validateRnaSequence('AUGT');
		expect(withT.ok).toBe(false);
	});

	it('derives the coding strand without reversing the display orientation', () => {
		expect(codingStrandFromTemplate(TEMPLATE)).toBe('ATGGGCTTTTAA');
	});

	it('rejects invalid template characters', () => {
		expect(() => transcribeDnaTemplate('TACX')).toThrow(/Unsupported/);
	});
});

describe('codon parsing', () => {
	it('splits mRNA into codons and reports the remainder', () => {
		expect(splitCodons('AUGGGCUUUUAA')).toEqual(['AUG', 'GGC', 'UUU', 'UAA']);
		expect(parseCodons('AUGGGCUU')).toEqual({
			codons: ['AUG', 'GGC'],
			remainder: 'UU',
			complete: false
		});
	});

	it('recognises exactly three RNA nucleotides as a codon', () => {
		expect(isCodon('AUG')).toBe(true);
		expect(isCodon('AUGG')).toBe(false);
		expect(isCodon('ATG')).toBe(false);
	});

	it('validates triplet boundaries', () => {
		expect(validateCodonGrouping('AUGGGCUUUUAA', [3, 6, 9]).valid).toBe(true);
		expect(validateCodonGrouping('AUGGGCUUUUAA', [4, 8]).valid).toBe(false);
		expect(defaultCodonBoundaries(12)).toEqual([3, 6, 9]);
	});
});
