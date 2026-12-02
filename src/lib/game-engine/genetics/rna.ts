import { normalizeSequence, validateDnaSequence } from './dna';
import { RNA_BASES, type DnaBase, type RnaBase } from './types';

/**
 * Base-pairing rules used during transcription.
 * The template strand is read 3'→5' and mRNA is built 5'→3'.
 */
export const DNA_TO_RNA: Readonly<Record<DnaBase, RnaBase>> = Object.freeze({
	A: 'U',
	T: 'A',
	C: 'G',
	G: 'C'
});

/** Complement used for RNA:RNA pairing (codon ↔ anticodon), written antiparallel. */
export const RNA_COMPLEMENT: Readonly<Record<RnaBase, RnaBase>> = Object.freeze({
	A: 'U',
	U: 'A',
	C: 'G',
	G: 'C'
});

export function isRnaBase(value: string): value is RnaBase {
	return (RNA_BASES as readonly string[]).includes(value);
}

export interface RnaValidationOk {
	ok: true;
	sequence: string;
}

export interface RnaValidationError {
	ok: false;
	error: string;
	invalidCharacters: string[];
}

export type RnaValidation = RnaValidationOk | RnaValidationError;

export function validateRnaSequence(input: string): RnaValidation {
	const sequence = normalizeSequence(input);
	if (sequence.length === 0) {
		return { ok: false, error: 'The sequence is empty.', invalidCharacters: [] };
	}
	const invalid = [...new Set(sequence.split('').filter((char) => !isRnaBase(char)))];
	if (invalid.length > 0) {
		return {
			ok: false,
			error: `RNA uses A, U, C and G. Unsupported character${invalid.length > 1 ? 's' : ''}: ${invalid.join(', ')}.`,
			invalidCharacters: invalid
		};
	}
	return { ok: true, sequence };
}

export function isValidRnaSequence(input: string): boolean {
	return validateRnaSequence(input).ok;
}

/**
 * Transcribe a DNA template written 3'→5' into mRNA written 5'→3'.
 *
 * Example: 3'-TAC CCG AAA ATT-5' → 5'-AUG GGC UUU UAA-3'.
 * Because the two polymers are antiparallel, complementing each position in
 * place produces the mRNA in its 5'→3' reading direction. No reversal is
 * applied — reversing would silently produce the wrong molecule.
 */
export function transcribeDnaTemplate(template: string): string {
	const validation = validateDnaSequence(template);
	if (!validation.ok) throw new Error(validation.error);
	return validation.sequence
		.split('')
		.map((base) => DNA_TO_RNA[base as DnaBase])
		.join('');
}

export function tryTranscribeDnaTemplate(
	template: string
): { ok: true; mrna: string } | { ok: false; error: string } {
	const validation = validateDnaSequence(template);
	if (!validation.ok) return { ok: false, error: validation.error };
	return { ok: true, mrna: transcribeDnaTemplate(validation.sequence) };
}

/**
 * The coding strand runs antiparallel to the template and has the same
 * sequence as the mRNA except that T replaces U.
 */
export function codingStrandFromTemplate(template: string): string {
	const validation = validateDnaSequence(template);
	if (!validation.ok) throw new Error(validation.error);
	return validation.sequence
		.split('')
		.map((base) => {
			switch (base as DnaBase) {
				case 'A':
					return 'T';
				case 'T':
					return 'A';
				case 'C':
					return 'G';
				case 'G':
					return 'C';
			}
		})
		.join('');
}

/** RNA complement, used for codon→anticodon matching (antiparallel convention). */
export function complementRnaBase(base: RnaBase): RnaBase {
	return RNA_COMPLEMENT[base];
}
