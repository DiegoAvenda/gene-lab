import { getAminoAcid, type AminoAcidCode } from '../amino-acids/amino-acids';
import { normalizeSequence } from '../genetics/dna';
import { complementRnaBase, isValidRnaSequence } from '../genetics/rna';
import { lookupCodon } from './genetic-code';

export interface TrnaSpec {
	/** Anticodon written 3'→5', the orientation that pairs with the codon. */
	anticodon: string;
	/** Display form, e.g. 3'-UAC-5'. */
	formatted: string;
	/** Cognate mRNA codon written 5'→3'. */
	codon: string;
	aminoAcid: AminoAcidCode | null;
	isStop: boolean;
}

/** Convert a 5'→3' mRNA codon to its antiparallel 3'→5' tRNA anticodon. */
export function anticodonForCodon(codon: string): string {
	const clean = normalizeSequence(codon);
	if (!isValidRnaSequence(clean) || clean.length !== 3) {
		throw new Error(`Cannot build an anticodon for "${codon}"`);
	}
	// Both strings are displayed left-to-right, but the tRNA anticodon is
	// antiparallel to the codon. Complementing each position in place gives
	// 3'-...-5' when the codon is 5'-...-3'.
	return clean
		.split('')
		.map((base) => complementRnaBase(base as 'A' | 'U' | 'C' | 'G'))
		.join('');
}

export function formatAnticodon(anticodon: string): string {
	return `3'-${normalizeSequence(anticodon)}-5'`;
}

/** Accepts "UAC", "3'-UAC-5'" or "3′ UAC 5′". */
export function parseAnticodon(input: string): string {
	return input.replace(/[^A-Za-z]/g, '').toUpperCase();
}

export function trnaForCodon(codon: string): TrnaSpec | null {
	const entry = lookupCodon(codon);
	if (!entry || entry.isStop || !entry.aminoAcid) return null;
	const anticodon = anticodonForCodon(entry.codon);
	return {
		anticodon,
		formatted: formatAnticodon(anticodon),
		codon: entry.codon,
		aminoAcid: getAminoAcid(entry.aminoAcid).code,
		isStop: false
	};
}

/**
 * Strict, introductory wobble-free match. The anticodon is compared in its
 * 3'→5' orientation, directly against the 5'→3' codon.
 */
export function trnaMatchesCodon(anticodon: string, codon: string): boolean {
	const cleanAnticodon = parseAnticodon(anticodon);
	const cleanCodon = normalizeSequence(codon);
	if (cleanAnticodon.length !== 3 || cleanCodon.length !== 3) return false;
	if (!isValidRnaSequence(cleanAnticodon) || !isValidRnaSequence(cleanCodon)) return false;
	return anticodonForCodon(cleanCodon) === cleanAnticodon;
}

export function isTrnaAnticodon(value: string): boolean {
	const clean = parseAnticodon(value);
	return clean.length === 3 && /^[AUCG]{3}$/.test(clean);
}

/**
 * Build a small tray of tRNA candidates: the correct one plus distractors.
 * Every candidate is a real anticodon with its correctly associated amino
 * acid — distractors are wrong for *this codon*, not scientifically invalid.
 */
export function buildTrnaChoices(
	codon: string,
	allCodons: readonly string[],
	count = 4
): TrnaSpec[] {
	const correct = trnaForCodon(codon);
	if (!correct) return [];
	const pool = allCodons
		.filter((candidate) => candidate !== codon.toUpperCase())
		.map((candidate) => trnaForCodon(candidate))
		.filter((candidate): candidate is TrnaSpec => candidate !== null)
		.filter(
			(candidate, index, list) =>
				list.findIndex((item) => item.anticodon === candidate.anticodon) === index
		);
	const shuffled = shuffle(pool);
	const choices = [correct, ...shuffled.slice(0, Math.max(0, count - 1))];
	return shuffle(choices);
}

function shuffle<T>(items: T[]): T[] {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i -= 1) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

/**
 * Educational simplification note:
 * bacterial initiation can use other codons and initiation factors, and
 * wobble pairing allows some tRNAs to read more than one codon. Module 01
 * uses AUG initiation and strict Watson–Crick pairing.
 */
export const TRNA_MODEL_NOTE =
	'Introductory model: AUG initiation and strict codon–anticodon pairing. Real bacteria use initiation factors and some tRNAs exploit wobble pairing.';
