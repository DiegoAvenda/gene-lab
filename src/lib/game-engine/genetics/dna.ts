import { DNA_BASES, type DnaBase } from './types';

export const DNA_COMPLEMENT: Readonly<Record<DnaBase, DnaBase>> = Object.freeze({
	A: 'T',
	T: 'A',
	C: 'G',
	G: 'C'
});

export interface SequenceValidationOk {
	ok: true;
	sequence: string;
}

export interface SequenceValidationError {
	ok: false;
	error: string;
	invalidCharacters: string[];
}

export type SequenceValidation = SequenceValidationOk | SequenceValidationError;

export function normalizeSequence(input: string): string {
	return input.replace(/\s+/g, '').toUpperCase();
}

export function isDnaBase(value: string): value is DnaBase {
	return (DNA_BASES as readonly string[]).includes(value);
}

export function complementDnaBase(base: DnaBase): DnaBase {
	return DNA_COMPLEMENT[base];
}

/**
 * Complement of a strand written left-to-right without reversing it.
 *
 * The two strands of DNA are antiparallel. When we display a template strand
 * 3'→5' left-to-right, its partner is conventionally displayed 5'→3'
 * left-to-right beneath it, so each position is simply complemented in place.
 */
export function complementDnaSequence(sequence: string): string {
	return normalizeSequence(sequence)
		.split('')
		.map((base) => {
			if (!isDnaBase(base)) throw new Error(`Invalid DNA base: ${base}`);
			return complementDnaBase(base);
		})
		.join('');
}

/** Standard reverse complement for a sequence written 5'→3'. */
export function reverseComplementDna(sequence: string): string {
	return complementDnaSequence(sequence).split('').reverse().join('');
}

export interface BasePair {
	position: number;
	template: DnaBase;
	complement: DnaBase | null;
	pairs: boolean;
}

/**
 * Pair a template strand (displayed 3'→5') with a partner (displayed 5'→3').
 * Missing or invalid positions are reported as non-pairing, never corrected
 * silently — the UI needs to know exactly where the learner is wrong.
 */
export function pairDnaStrands(template: string, partner: string): BasePair[] {
	const cleanTemplate = normalizeSequence(template);
	const cleanPartner = normalizeSequence(partner);
	return cleanTemplate.split('').map((base, position) => {
		const candidate = cleanPartner[position] ?? null;
		const valid = isDnaBase(base);
		return {
			position,
			template: base as DnaBase,
			complement: candidate && isDnaBase(candidate) ? candidate : null,
			pairs: valid && candidate !== null && complementDnaBase(base as DnaBase) === candidate
		};
	});
}

export function mismatchPositions(template: string, partner: string): number[] {
	return pairDnaStrands(template, partner)
		.filter((pair) => !pair.pairs)
		.map((pair) => pair.position);
}

export function validateDnaSequence(input: string): SequenceValidation {
	const sequence = normalizeSequence(input);
	if (sequence.length === 0) {
		return { ok: false, error: 'The sequence is empty.', invalidCharacters: [] };
	}
	const invalid = [...new Set(sequence.split('').filter((char) => !isDnaBase(char)))];
	if (invalid.length > 0) {
		return {
			ok: false,
			error: `DNA uses A, T, C and G. Unsupported character${invalid.length > 1 ? 's' : ''}: ${invalid.join(', ')}.`,
			invalidCharacters: invalid
		};
	}
	return { ok: true, sequence };
}

export function isValidDnaSequence(input: string): boolean {
	return validateDnaSequence(input).ok;
}

export function gcContent(sequence: string): number {
	const clean = normalizeSequence(sequence);
	if (!clean) return 0;
	const gc = clean.split('').filter((base) => base === 'G' || base === 'C').length;
	return gc / clean.length;
}
