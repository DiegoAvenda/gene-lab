/** Core nucleotide vocabulary shared by the biological engine. */

export const DNA_BASES = ['A', 'T', 'C', 'G'] as const;
export const RNA_BASES = ['A', 'U', 'C', 'G'] as const;

export type DnaBase = (typeof DNA_BASES)[number];
export type RnaBase = (typeof RNA_BASES)[number];
export type Nucleotide = DnaBase | RnaBase;

/** A codon is exactly three consecutive mRNA nucleotides, e.g. "AUG". */
export type RnaCodon = string;

export const DNA_BASE_NAMES: Record<DnaBase, string> = {
	A: 'Adenine',
	T: 'Thymine',
	C: 'Cytosine',
	G: 'Guanine'
};

export const RNA_BASE_NAMES: Record<RnaBase, string> = {
	A: 'Adenine',
	U: 'Uracil',
	C: 'Cytosine',
	G: 'Guanine'
};

export const BASE_COLORS: Record<Nucleotide, string> = {
	A: '#34d399',
	T: '#f2b84b',
	C: '#56b8f5',
	G: '#9b8cff',
	U: '#fb7185'
};
