import { getAminoAcid, isStartCodon, type AminoAcidCode } from '../amino-acids/amino-acids';
import { normalizeSequence } from '../genetics/dna';
import { validateRnaSequence } from '../genetics/rna';
import { lookupCodon } from './genetic-code';
import { anticodonForCodon, formatAnticodon } from './trna';

export interface TranslationStep {
	/** 1-based codon position in the translated reading frame. */
	position: number;
	/** Nucleotide offset of the first base of the codon (0-based). */
	offset: number;
	codon: string;
	anticodon: string;
	anticodonFormatted: string;
	aminoAcid: AminoAcidCode | null;
	isStop: boolean;
	isStart: boolean;
}

export interface TranslationResult {
	codons: string[];
	steps: TranslationStep[];
	/** The polypeptide sequence. Stop codons are never included. */
	peptide: AminoAcidCode[];
	startIndex: number;
	stopCodon: string | null;
	stopOffset: number | null;
	terminated: boolean;
}

export type TranslationOutcome =
	{ ok: true; result: TranslationResult } | { ok: false; error: string };

export interface TranslateOptions {
	/** Start at the first AUG in the reading frame (introductory model). */
	requireStartCodon?: boolean;
	/** Require a stop codon for the mission to be considered terminated. */
	requireStopCodon?: boolean;
}

/**
 * Translate an mRNA molecule into a polypeptide.
 *
 * The introductory model begins at the first AUG in the mRNA. If requested,
 * translation reports an error when no start codon is present. A stop codon
 * ends translation and contributes no amino acid.
 */
export function translateMrna(mrna: string, options: TranslateOptions = {}): TranslationOutcome {
	const { requireStartCodon = true, requireStopCodon = false } = options;
	const validation = validateRnaSequence(mrna);
	if (!validation.ok) return { ok: false, error: validation.error };
	const sequence = validation.sequence;
	const startIndex = sequence.indexOf('AUG');

	if (requireStartCodon && startIndex === -1) {
		return {
			ok: false,
			error: 'No AUG initiation codon was found in this mRNA fragment.'
		};
	}

	const effectiveStart = requireStartCodon ? startIndex : 0;
	if (effectiveStart === -1) {
		return { ok: false, error: 'A start codon is required to begin translation.' };
	}

	const codons: string[] = [];
	const steps: TranslationStep[] = [];
	const peptide: AminoAcidCode[] = [];
	let stopCodon: string | null = null;
	let stopOffset: number | null = null;

	for (let offset = effectiveStart; offset + 3 <= sequence.length; offset += 3) {
		const codon = sequence.slice(offset, offset + 3);
		const entry = lookupCodon(codon);
		if (!entry) {
			return { ok: false, error: `"${codon}" is not a valid mRNA codon.` };
		}
		const position = codons.length + 1;
		codons.push(codon);
		const anticodon = entry.isStop ? '' : anticodonForCodon(codon);
		steps.push({
			position,
			offset,
			codon,
			anticodon,
			anticodonFormatted: entry.isStop ? 'release factor' : formatAnticodon(anticodon),
			aminoAcid: entry.aminoAcid,
			isStop: entry.isStop,
			isStart: isStartCodon(codon)
		});
		if (entry.isStop) {
			stopCodon = codon;
			stopOffset = offset;
			break;
		}
		if (entry.aminoAcid) peptide.push(getAminoAcid(entry.aminoAcid).code);
	}

	if (requireStopCodon && !stopCodon) {
		return {
			ok: false,
			error: 'This mRNA fragment does not reach a stop codon in the current reading frame.'
		};
	}

	return {
		ok: true,
		result: {
			codons,
			steps,
			peptide,
			startIndex: effectiveStart,
			stopCodon,
			stopOffset,
			terminated: stopCodon !== null
		}
	};
}

export interface CodonTranslation {
	codon: string;
	aminoAcid: AminoAcidCode | null;
	isStop: boolean;
}

export function translateCodons(codons: readonly string[]): CodonTranslation[] {
	return codons.map((codon) => {
		const entry = lookupCodon(codon);
		if (!entry) throw new Error(`Invalid codon: ${codon}`);
		return { codon: entry.codon, aminoAcid: entry.aminoAcid, isStop: entry.isStop };
	});
}

/** Simple 1-letter peptide string, e.g. "MGF". */
export function peptideString(peptide: readonly AminoAcidCode[]): string {
	return peptide.join('');
}

export function translateExample(mrna = 'AUGGGCUUUUAA'): TranslationResult {
	const outcome = translateMrna(mrna, { requireStartCodon: true, requireStopCodon: true });
	if (!outcome.ok) throw new Error(outcome.error);
	return outcome.result;
}

export function isTerminatedAtStop(result: TranslationResult): boolean {
	return result.terminated && result.stopCodon !== null;
}

export function normalizeCodonInput(input: string): string {
	return normalizeSequence(input).replace(/T/g, 'U');
}
