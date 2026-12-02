import {
	AMINO_ACIDS_BY_CODON,
	getAminoAcid,
	isStartCodon,
	isStopCodon,
	type AminoAcidCode
} from '../amino-acids/amino-acids';
import { RNA_BASES, type RnaBase, type RnaCodon } from '../genetics/types';

export const GENETIC_CODE_VERSION = 'standard-genetic-code/1.0';

/** Conventional display order for the standard genetic code table. */
export const CODON_BASE_ORDER: readonly RnaBase[] = ['U', 'C', 'A', 'G'];

export interface CodonSpec {
	codon: RnaCodon;
	/** Null for the three stop codons: a codon is an instruction, not an amino acid. */
	aminoAcid: AminoAcidCode | null;
	isStop: boolean;
	isStart: boolean;
}

function buildGeneticCode(): Record<string, CodonSpec> {
	const table: Record<string, CodonSpec> = {};
	for (const first of CODON_BASE_ORDER) {
		for (const second of CODON_BASE_ORDER) {
			for (const third of CODON_BASE_ORDER) {
				const codon = `${first}${second}${third}`;
				const aminoAcid = AMINO_ACIDS_BY_CODON[codon] ?? null;
				const stop = isStopCodon(codon);
				if (!aminoAcid && !stop) {
					throw new Error(`Incomplete genetic code: ${codon} has no meaning`);
				}
				if (aminoAcid && stop) {
					throw new Error(
						`Invalid genetic code entry: ${codon} cannot encode an amino acid and stop`
					);
				}
				table[codon] = {
					codon,
					aminoAcid,
					isStop: stop,
					isStart: isStartCodon(codon)
				};
			}
		}
	}
	const count = Object.keys(table).length;
	if (count !== 64)
		throw new Error(`The standard genetic code must contain 64 codons, found ${count}`);
	const stops = Object.values(table).filter((entry) => entry.isStop).length;
	if (stops !== 3)
		throw new Error(`The standard genetic code must contain 3 stop codons, found ${stops}`);
	return table;
}

/**
 * The complete standard genetic code: 64 codons, 61 amino-acid codons and
 * three stop codons (UAA, UAG, UGA).
 */
export const GENETIC_CODE: Readonly<Record<string, CodonSpec>> = Object.freeze(buildGeneticCode());

export const ALL_CODONS: readonly RnaCodon[] = Object.freeze(
	Object.keys(GENETIC_CODE)
) as readonly RnaCodon[];

export function isStandardCodon(codon: string): boolean {
	return Object.hasOwn(GENETIC_CODE, codon.toUpperCase());
}

export function lookupCodon(codon: string): CodonSpec | null {
	return GENETIC_CODE[codon.toUpperCase()] ?? null;
}

/** Human-readable meaning of a codon. Never conflates codons with amino acids. */
export function codonMeaning(codon: string): string {
	const entry = lookupCodon(codon);
	if (!entry) return 'Not a valid mRNA codon';
	if (entry.isStop) return 'Stop signal (does not encode an amino acid)';
	return `Specifies ${entry.aminoAcid} (${entry.aminoAcid ? getAminoAcid(entry.aminoAcid).name : ''})`;
}

export interface CodonTableColumn {
	secondBase: RnaBase;
	entries: CodonSpec[];
}

export interface CodonTableRow {
	firstBase: RnaBase;
	columns: CodonTableColumn[];
}

/**
 * Standard 4×4 table layout: first base selects the row, second base selects
 * the column, and the four third-base choices are listed in each cell.
 */
export function geneticCodeTable(): CodonTableRow[] {
	return CODON_BASE_ORDER.map((firstBase) => ({
		firstBase,
		columns: CODON_BASE_ORDER.map((secondBase) => ({
			secondBase,
			entries: CODON_BASE_ORDER.map(
				(thirdBase) => GENETIC_CODE[`${firstBase}${secondBase}${thirdBase}`]
			)
		}))
	}));
}

export function stopCodons(): string[] {
	return ALL_CODONS.filter((codon) => GENETIC_CODE[codon].isStop);
}

export function aminoAcidCodons(): string[] {
	return ALL_CODONS.filter((codon) => !GENETIC_CODE[codon].isStop);
}

export function codonGroupsByAminoAcid(): Record<string, string[]> {
	const groups: Record<string, string[]> = {};
	for (const codon of ALL_CODONS) {
		const entry = GENETIC_CODE[codon];
		const key = entry.aminoAcid ?? 'STOP';
		(groups[key] ??= []).push(codon);
	}
	return groups;
}

export { RNA_BASES };
