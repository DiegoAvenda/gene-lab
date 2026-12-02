import { describe, expect, it } from 'vitest';
import {
	complementDnaSequence,
	gcContent,
	mismatchPositions,
	normalizeSequence,
	pairDnaStrands,
	reverseComplementDna,
	validateDnaSequence
} from '$lib/game-engine/genetics/dna';

describe('DNA complementarity', () => {
	it('pairs A with T and C with G', () => {
		expect(complementDnaSequence('ATCG')).toBe('TAGC');
	});

	it('builds a partner in place for an antiparallel display', () => {
		expect(complementDnaSequence('GATTACAG')).toBe('CTAATGTC');
	});

	it('computes the standard reverse complement', () => {
		expect(reverseComplementDna('ATGCC')).toBe('GGCAT');
	});

	it('reports pairs and mismatches per position', () => {
		const pairs = pairDnaStrands('ATCG', 'TAGC');
		expect(pairs.every((pair) => pair.pairs)).toBe(true);
		expect(mismatchPositions('ATCG', 'TAGC')).toEqual([]);
		expect(mismatchPositions('ATCG', 'TAGG')).toEqual([3]);
		expect(mismatchPositions('ATCG', 'TA')).toEqual([2, 3]);
	});

	it('never silently repairs an invalid partner base', () => {
		const pairs = pairDnaStrands('AT', 'TU');
		expect(pairs[0].pairs).toBe(true);
		expect(pairs[1].pairs).toBe(false);
		expect(pairs[1].complement).toBeNull();
	});

	it('validates DNA and rejects T-free RNA alphabets', () => {
		expect(validateDnaSequence(' at cg ')).toEqual({ ok: true, sequence: 'ATCG' });
		const invalid = validateDnaSequence('ATUX');
		expect(invalid.ok).toBe(false);
		if (!invalid.ok) {
			expect(invalid.invalidCharacters).toEqual(['U', 'X']);
		}
		expect(validateDnaSequence('').ok).toBe(false);
	});

	it('normalizes whitespace and case', () => {
		expect(normalizeSequence('  aT c G\n')).toBe('ATCG');
	});

	it('calculates GC content', () => {
		expect(gcContent('GGCC')).toBe(1);
		expect(gcContent('ATAT')).toBe(0);
		expect(gcContent('ATGC')).toBe(0.5);
		expect(gcContent('')).toBe(0);
	});
});
