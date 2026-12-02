import { getAminoAcid, type AminoAcidCode } from './amino-acids';
import { translateCodons } from '../translation/translation';
import { lookupCodon } from '../translation/genetic-code';

export interface PeptideChain {
	aminoAcids: AminoAcidCode[];
	sequence: string;
	length: number;
	peptideBonds: number;
}

export function buildPeptideChain(aminoAcids: readonly AminoAcidCode[]): PeptideChain {
	return {
		aminoAcids: [...aminoAcids],
		sequence: aminoAcids.join(''),
		length: aminoAcids.length,
		peptideBonds: Math.max(0, aminoAcids.length - 1)
	};
}

/** Build the polypeptide encoded by a list of codons, ignoring stop codons. */
export function peptideFromCodons(codons: readonly string[]): PeptideChain {
	const aminoAcids = translateCodons(codons)
		.filter((entry) => !entry.isStop)
		.map((entry) => entry.aminoAcid)
		.filter((code): code is AminoAcidCode => code !== null);
	return buildPeptideChain(aminoAcids);
}

export function peptideNames(aminoAcids: readonly AminoAcidCode[]): string[] {
	return aminoAcids.map((code) => getAminoAcid(code).name);
}

export function peptideOneLetterString(aminoAcids: readonly AminoAcidCode[]): string {
	return aminoAcids.join('');
}

export interface ProteinStructureLevel {
	id: 'primary' | 'secondary' | 'tertiary' | 'quaternary';
	index: number;
	name: string;
	short: string;
	description: string;
	visualHint: string;
}

export const PROTEIN_STRUCTURE_LEVELS: readonly ProteinStructureLevel[] = Object.freeze([
	{
		id: 'primary',
		index: 1,
		name: 'Primary structure',
		short: 'Sequence',
		description:
			'The order of amino acids in a polypeptide, read from the N-terminus to the C-terminus. This is the information encoded by the mRNA.',
		visualHint: 'A linear chain of beads.'
	},
	{
		id: 'secondary',
		index: 2,
		name: 'Secondary structure',
		short: 'Local patterns',
		description:
			'Local folding patterns such as α-helices and β-sheets, stabilised mainly by hydrogen bonds between backbone atoms.',
		visualHint: 'A helix or a flat sheet.'
	},
	{
		id: 'tertiary',
		index: 3,
		name: 'Tertiary structure',
		short: 'One folded chain',
		description:
			'The overall three-dimensional shape of a single folded chain, produced by many side-chain and backbone interactions.',
		visualHint: 'One compact, folded chain.'
	},
	{
		id: 'quaternary',
		index: 4,
		name: 'Quaternary structure',
		short: 'Multiple chains',
		description:
			'How two or more folded polypeptide chains assemble into a larger functional complex. Not every protein has a quaternary structure.',
		visualHint: 'Several folded chains packed together.'
	}
]);

export function getStructureLevel(id: ProteinStructureLevel['id']): ProteinStructureLevel {
	const level = PROTEIN_STRUCTURE_LEVELS.find((entry) => entry.id === id);
	if (!level) throw new Error(`Unknown protein structure level: ${id}`);
	return level;
}

export function expectedStructureOrder(): ProteinStructureLevel['id'][] {
	return PROTEIN_STRUCTURE_LEVELS.map((level) => level.id);
}

export function isCorrectStructureOrder(order: readonly string[]): boolean {
	const expected = expectedStructureOrder();
	return order.length === expected.length && order.every((id, index) => id === expected[index]);
}

/**
 * Codons for the teaching fragment used in Module 01.
 * This is an illustrative teaching fragment, not a real gene or the FliC gene.
 */
export const EXAMPLE_MRNA = 'AUGGGCUUUUAA';
export const EXAMPLE_DNA_TEMPLATE = 'TACCCGAAAATT';
export const EXAMPLE_PEPTIDE: readonly AminoAcidCode[] = ['M', 'G', 'F'];

export function exampleCodonMeanings(): {
	codon: string;
	meaning: string;
	aminoAcid: string | null;
}[] {
	return ['AUG', 'GGC', 'UUU', 'UAA'].map((codon) => {
		const entry = lookupCodon(codon);
		return {
			codon,
			meaning: entry?.isStop ? 'STOP' : (entry?.aminoAcid ?? '?'),
			aminoAcid: entry?.aminoAcid ?? null
		};
	});
}

export const PROTEIN_MODEL_NOTE =
	'Protein folding views in Module 01 are conceptual teaching animations, not molecular dynamics simulations or experimentally determined atomic structures.';
