import { normalizeSequence } from '../genetics/dna';
import { validateRnaSequence } from '../genetics/rna';
import type { RnaCodon } from '../genetics/types';

export interface CodonParseResult {
	codons: RnaCodon[];
	remainder: string;
	complete: boolean;
}

/** Split an mRNA sequence into consecutive triplets from the first base. */
export function splitCodons(sequence: string): string[] {
	const clean = normalizeSequence(sequence);
	const codons: string[] = [];
	for (let i = 0; i + 3 <= clean.length; i += 3) {
		codons.push(clean.slice(i, i + 3));
	}
	return codons;
}

export function parseCodons(sequence: string): CodonParseResult {
	const validation = validateRnaSequence(sequence);
	if (!validation.ok) {
		return { codons: [], remainder: '', complete: false };
	}
	const clean = validation.sequence;
	const codons = splitCodons(clean);
	const remainder = clean.slice(codons.length * 3);
	return {
		codons,
		remainder,
		complete: clean.length > 0 && clean.length % 3 === 0
	};
}

/** A codon is a triplet of mRNA nucleotides — never an amino acid. */
export function isCodon(value: string): boolean {
	const clean = normalizeSequence(value);
	return clean.length === 3 && validateRnaSequence(clean).ok;
}

export function codonAt(sequence: string, index: number): RnaCodon | null {
	const clean = normalizeSequence(sequence);
	if (index < 0 || index % 3 !== 0) return null;
	const codon = clean.slice(index, index + 3);
	return codon.length === 3 ? codon : null;
}

/**
 * Returns the index of a valid codon boundary that can be inserted between two
 * positions. A boundary of 12 means "after 12 nucleotides".
 */
export function isValidCodonBoundary(sequence: string, boundary: number): boolean {
	const clean = normalizeSequence(sequence);
	return boundary > 0 && boundary < clean.length && boundary % 3 === 0;
}

export function codonNumber(sequenceIndex: number): number {
	return Math.floor(sequenceIndex / 3) + 1;
}

/** Build default boundaries for every third position, e.g. [3, 6, 9]. */
export function defaultCodonBoundaries(length: number): number[] {
	const boundaries: number[] = [];
	for (let i = 3; i < length; i += 3) boundaries.push(i);
	return boundaries;
}

/**
 * Validate a set of learner-placed boundaries. The final boundary is implicit
 * at the end of the sequence.
 */
export function validateCodonGrouping(
	sequence: string,
	boundaries: number[]
): { valid: boolean; message: string } {
	const clean = normalizeSequence(sequence);
	if (!validateRnaSequence(clean).ok) {
		return { valid: false, message: 'The mRNA sequence contains invalid nucleotides.' };
	}
	const unique = [...new Set(boundaries)].sort((a, b) => a - b);
	if (unique.some((b) => !isValidCodonBoundary(clean, b))) {
		return {
			valid: false,
			message: 'Every divider must fall between nucleotides at a multiple of three.'
		};
	}
	return {
		valid: true,
		message: 'Triplets are separated correctly. Each group is one codon.'
	};
}
