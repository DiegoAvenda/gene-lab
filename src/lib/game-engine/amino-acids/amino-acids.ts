import type { RnaCodon } from '../genetics/types';

export const AMINO_ACID_CODES = [
	'A',
	'R',
	'N',
	'D',
	'C',
	'Q',
	'E',
	'G',
	'H',
	'I',
	'L',
	'K',
	'M',
	'F',
	'P',
	'S',
	'T',
	'W',
	'Y',
	'V'
] as const;

export type AminoAcidCode = (typeof AMINO_ACID_CODES)[number];
export type AminoAcidClass = 'nonpolar' | 'polar' | 'acidic' | 'basic' | 'special';

export interface AminoAcidDefinition {
	code: AminoAcidCode;
	threeLetter: string;
	name: string;
	class: AminoAcidClass;
	color: string;
	codons: RnaCodon[];
	note: string;
}

export const AMINO_ACID_CLASS_LABELS: Record<AminoAcidClass, string> = {
	nonpolar: 'Nonpolar',
	polar: 'Polar',
	acidic: 'Acidic',
	basic: 'Basic',
	special: 'Special'
};

export const AMINO_ACID_CLASS_COLORS: Record<AminoAcidClass, string> = {
	nonpolar: '#f2b84b',
	polar: '#45e0c8',
	acidic: '#fb7185',
	basic: '#9b8cff',
	special: '#56b8f5'
};

export const AMINO_ACIDS: readonly AminoAcidDefinition[] = Object.freeze([
	{
		code: 'A',
		threeLetter: 'Ala',
		name: 'Alanine',
		class: 'nonpolar',
		color: AMINO_ACID_CLASS_COLORS.nonpolar,
		codons: ['GCU', 'GCC', 'GCA', 'GCG'],
		note: 'Small and nonpolar; common in protein cores and helices.'
	},
	{
		code: 'R',
		threeLetter: 'Arg',
		name: 'Arginine',
		class: 'basic',
		color: AMINO_ACID_CLASS_COLORS.basic,
		codons: ['CGU', 'CGC', 'CGA', 'CGG', 'AGA', 'AGG'],
		note: 'Positively charged at physiological pH; often forms salt bridges and binds DNA or phosphate.'
	},
	{
		code: 'N',
		threeLetter: 'Asn',
		name: 'Asparagine',
		class: 'polar',
		color: AMINO_ACID_CLASS_COLORS.polar,
		codons: ['AAU', 'AAC'],
		note: 'Polar amide side chain; frequently found on protein surfaces and in N-linked glycosylation sites.'
	},
	{
		code: 'D',
		threeLetter: 'Asp',
		name: 'Aspartic acid',
		class: 'acidic',
		color: AMINO_ACID_CLASS_COLORS.acidic,
		codons: ['GAU', 'GAC'],
		note: 'Negatively charged carboxylate side chain; common in active sites and metal binding.'
	},
	{
		code: 'C',
		threeLetter: 'Cys',
		name: 'Cysteine',
		class: 'special',
		color: AMINO_ACID_CLASS_COLORS.special,
		codons: ['UGU', 'UGC'],
		note: 'Thiol side chain can form disulfide bonds that stabilise extracellular proteins.'
	},
	{
		code: 'Q',
		threeLetter: 'Gln',
		name: 'Glutamine',
		class: 'polar',
		color: AMINO_ACID_CLASS_COLORS.polar,
		codons: ['CAA', 'CAG'],
		note: 'Polar amide side chain; participates in hydrogen-bond networks.'
	},
	{
		code: 'E',
		threeLetter: 'Glu',
		name: 'Glutamic acid',
		class: 'acidic',
		color: AMINO_ACID_CLASS_COLORS.acidic,
		codons: ['GAA', 'GAG'],
		note: 'Negatively charged side chain; often coordinates metals or forms ion pairs.'
	},
	{
		code: 'G',
		threeLetter: 'Gly',
		name: 'Glycine',
		class: 'special',
		color: AMINO_ACID_CLASS_COLORS.special,
		codons: ['GGU', 'GGC', 'GGA', 'GGG'],
		note: 'The smallest amino acid — its hydrogen side chain gives unusual backbone flexibility.'
	},
	{
		code: 'H',
		threeLetter: 'His',
		name: 'Histidine',
		class: 'basic',
		color: AMINO_ACID_CLASS_COLORS.basic,
		codons: ['CAU', 'CAC'],
		note: 'Imidazole side chain can switch protonation near physiological pH; common in enzyme active sites.'
	},
	{
		code: 'I',
		threeLetter: 'Ile',
		name: 'Isoleucine',
		class: 'nonpolar',
		color: AMINO_ACID_CLASS_COLORS.nonpolar,
		codons: ['AUU', 'AUC', 'AUA'],
		note: 'Branched, hydrophobic side chain; contributes to hydrophobic cores.'
	},
	{
		code: 'L',
		threeLetter: 'Leu',
		name: 'Leucine',
		class: 'nonpolar',
		color: AMINO_ACID_CLASS_COLORS.nonpolar,
		codons: ['UUA', 'UUG', 'CUU', 'CUC', 'CUA', 'CUG'],
		note: 'Hydrophobic and abundant; a common building block of buried protein cores.'
	},
	{
		code: 'K',
		threeLetter: 'Lys',
		name: 'Lysine',
		class: 'basic',
		color: AMINO_ACID_CLASS_COLORS.basic,
		codons: ['AAA', 'AAG'],
		note: 'Positively charged side chain; widely used in electrostatic interactions and protein modification.'
	},
	{
		code: 'M',
		threeLetter: 'Met',
		name: 'Methionine',
		class: 'nonpolar',
		color: AMINO_ACID_CLASS_COLORS.nonpolar,
		codons: ['AUG'],
		note: 'The standard initiation amino acid in the introductory genetic code model. Also contains sulfur.'
	},
	{
		code: 'F',
		threeLetter: 'Phe',
		name: 'Phenylalanine',
		class: 'nonpolar',
		color: AMINO_ACID_CLASS_COLORS.nonpolar,
		codons: ['UUU', 'UUC'],
		note: 'Aromatic and hydrophobic; often packs into protein interiors.'
	},
	{
		code: 'P',
		threeLetter: 'Pro',
		name: 'Proline',
		class: 'special',
		color: AMINO_ACID_CLASS_COLORS.special,
		codons: ['CCU', 'CCC', 'CCA', 'CCG'],
		note: 'A cyclic side chain constrains the backbone; common at turns and in collagen.'
	},
	{
		code: 'S',
		threeLetter: 'Ser',
		name: 'Serine',
		class: 'polar',
		color: AMINO_ACID_CLASS_COLORS.polar,
		codons: ['UCU', 'UCC', 'UCA', 'UCG', 'AGU', 'AGC'],
		note: 'Hydroxyl side chain; a frequent site of phosphorylation.'
	},
	{
		code: 'T',
		threeLetter: 'Thr',
		name: 'Threonine',
		class: 'polar',
		color: AMINO_ACID_CLASS_COLORS.polar,
		codons: ['ACU', 'ACC', 'ACA', 'ACG'],
		note: 'Polar, hydroxyl-bearing side chain; can be phosphorylated and glycosylated.'
	},
	{
		code: 'W',
		threeLetter: 'Trp',
		name: 'Tryptophan',
		class: 'nonpolar',
		color: AMINO_ACID_CLASS_COLORS.nonpolar,
		codons: ['UGG'],
		note: 'Large aromatic side chain with a distinctive indole ring; the largest standard amino acid.'
	},
	{
		code: 'Y',
		threeLetter: 'Tyr',
		name: 'Tyrosine',
		class: 'polar',
		color: AMINO_ACID_CLASS_COLORS.polar,
		codons: ['UAU', 'UAC'],
		note: 'Aromatic hydroxyl side chain; important for signalling and protein–protein interfaces.'
	},
	{
		code: 'V',
		threeLetter: 'Val',
		name: 'Valine',
		class: 'nonpolar',
		color: AMINO_ACID_CLASS_COLORS.nonpolar,
		codons: ['GUU', 'GUC', 'GUA', 'GUG'],
		note: 'Branched hydrophobic side chain; contributes to packing in folded proteins.'
	}
]);

export const AMINO_ACID_BY_CODE: Readonly<Record<AminoAcidCode, AminoAcidDefinition>> =
	Object.freeze(
		Object.fromEntries(AMINO_ACIDS.map((aminoAcid) => [aminoAcid.code, aminoAcid])) as Record<
			AminoAcidCode,
			AminoAcidDefinition
		>
	);

export const AMINO_ACIDS_BY_CODON: Readonly<Record<string, AminoAcidCode>> = Object.freeze(
	Object.fromEntries(
		AMINO_ACIDS.flatMap((aminoAcid) =>
			aminoAcid.codons.map((codon) => [codon, aminoAcid.code] as const)
		)
	)
);

export const START_CODON = 'AUG';
export const STOP_CODONS = ['UAA', 'UAG', 'UGA'] as const;

export function isAminoAcidCode(value: string): value is AminoAcidCode {
	return (AMINO_ACID_CODES as readonly string[]).includes(value);
}

export function getAminoAcid(code: AminoAcidCode): AminoAcidDefinition {
	return AMINO_ACID_BY_CODE[code];
}

export function isStartCodon(codon: string): boolean {
	return codon.toUpperCase() === START_CODON;
}

export function isStopCodon(codon: string): boolean {
	return (STOP_CODONS as readonly string[]).includes(codon.toUpperCase());
}

export function aminoAcidForCodon(codon: string): AminoAcidCode | null {
	return AMINO_ACIDS_BY_CODON[codon.toUpperCase()] ?? null;
}

/** All codons that specify the same amino acid (synonymous codons). */
export function synonymousCodons(code: AminoAcidCode): readonly string[] {
	return AMINO_ACID_BY_CODE[code]?.codons ?? [];
}
