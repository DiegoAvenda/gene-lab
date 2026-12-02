import type { AminoAcidCode } from '../amino-acids/amino-acids';
import { isCorrectStructureOrder } from '../amino-acids/protein';
import { normalizeSequence, pairDnaStrands } from '../genetics/dna';
import { transcribeDnaTemplate } from '../genetics/rna';
import { codonAt, isValidCodonBoundary } from '../genetics/codons';
import { FLAGELLUM_ASSEMBLY_ORDER, isCorrectAssemblyOrder } from './flagellin';
import { translateMrna } from '../translation/translation';

export interface ValidationResult {
	complete: boolean;
	message: string;
}

/** Lesson 1: every template position has its correct DNA complement. */
export function validateComplementBuild(
	template: string,
	built: readonly string[]
): ValidationResult {
	const cleanTemplate = normalizeSequence(template);
	const partner = built.join('');
	if (built.length < cleanTemplate.length || built.some((base) => !base)) {
		return {
			complete: false,
			message: `${built.filter(Boolean).length} of ${cleanTemplate.length} complementary bases placed.`
		};
	}
	const pairs = pairDnaStrands(cleanTemplate, partner);
	const wrong = pairs.filter((pair) => !pair.pairs);
	if (wrong.length > 0) {
		return {
			complete: false,
			message: `${wrong.length} base${wrong.length === 1 ? ' does' : 's do'} not pair correctly. Check the highlighted positions.`
		};
	}
	return { complete: true, message: 'Every base is correctly paired. The double helix is ready.' };
}

export function isComplementBuildComplete(template: string, built: readonly string[]): boolean {
	return validateComplementBuild(template, built).complete;
}

/** Lesson 2: the assembled string must equal the mRNA transcribed from the template. */
export function validateTranscription(
	template: string,
	built: readonly string[]
): ValidationResult {
	const target = transcribeDnaTemplate(template);
	const assembled = built.join('');
	if (assembled.length < target.length) {
		return {
			complete: false,
			message: `${assembled.length} of ${target.length} mRNA nucleotides assembled.`
		};
	}
	if (assembled !== target) {
		const wrong = assembled.split('').filter((base, index) => base !== target[index]).length;
		return {
			complete: false,
			message: `${wrong} mRNA nucleotide${wrong === 1 ? '' : 's'} do not match the template.`
		};
	}
	return { complete: true, message: 'Transcription complete. The mRNA matches the template.' };
}

export function isTranscriptionComplete(template: string, built: readonly string[]): boolean {
	return validateTranscription(template, built).complete;
}

export type CodonAssignment = AminoAcidCode | 'STOP';

/**
 * Lesson 3: boundaries must split the mRNA into triplets and every codon must
 * be mapped to the correct amino acid or to STOP.
 */
export function validateCodonDecoding(
	mrna: string,
	boundaries: readonly number[],
	assignments: Readonly<Record<string, CodonAssignment>>
): ValidationResult {
	const clean = normalizeSequence(mrna);
	if (clean.length === 0 || clean.length % 3 !== 0) {
		return { complete: false, message: 'The mRNA must contain a whole number of codons.' };
	}
	const expectedBoundaries: number[] = [];
	for (let i = 3; i < clean.length; i += 3) expectedBoundaries.push(i);
	const sorted = [...new Set(boundaries)].sort((a, b) => a - b);
	if (
		sorted.some((boundary) => !isValidCodonBoundary(clean, boundary)) ||
		sorted.length !== expectedBoundaries.length ||
		sorted.some((boundary, index) => boundary !== expectedBoundaries[index])
	) {
		return {
			complete: false,
			message: 'Divide the sequence after every third nucleotide before decoding.'
		};
	}
	for (let offset = 0; offset < clean.length; offset += 3) {
		const codon = codonAt(clean, offset);
		if (!codon) return { complete: false, message: 'Invalid codon boundary.' };
		const assigned = assignments[codon];
		if (!assigned) {
			return { complete: false, message: `Codon ${codon} has not been decoded yet.` };
		}
	}
	const translation = translateMrna(clean, { requireStartCodon: false });
	if (!translation.ok) {
		return { complete: false, message: translation.error };
	}
	const wrong = translation.result.steps.filter((step) => {
		const expected: CodonAssignment = step.isStop ? 'STOP' : (step.aminoAcid as AminoAcidCode);
		return assignments[step.codon] !== expected;
	});
	if (wrong.length > 0) {
		return {
			complete: false,
			message: `${wrong.length} codon${wrong.length === 1 ? ' is' : 's are'} decoded incorrectly.`
		};
	}
	return { complete: true, message: 'All codons decoded with the standard genetic code.' };
}

export function isCodonDecodingComplete(
	mrna: string,
	boundaries: readonly number[],
	assignments: Readonly<Record<string, CodonAssignment>>
): boolean {
	return validateCodonDecoding(mrna, boundaries, assignments).complete;
}

/**
 * Lesson 4: the learner must deliver the correct aminoacyl-tRNAs in order for
 * every sense codon, then terminate at the stop codon with a release factor.
 */
export function validateTranslationMission(
	mrna: string,
	deliveredCodons: readonly string[],
	terminated: boolean
): ValidationResult {
	const outcome = translateMrna(mrna, { requireStartCodon: true, requireStopCodon: true });
	if (!outcome.ok) return { complete: false, message: outcome.error };
	const senseCodons = outcome.result.steps.filter((step) => !step.isStop).map((step) => step.codon);
	const expectedStop = outcome.result.stopCodon;
	const wrongIndex = deliveredCodons.findIndex((codon, index) => codon !== senseCodons[index]);
	if (wrongIndex !== -1) {
		return {
			complete: false,
			message: `The tRNA delivered at position ${wrongIndex + 1} does not match the codon in the A site.`
		};
	}
	if (deliveredCodons.length < senseCodons.length) {
		return {
			complete: false,
			message: `${deliveredCodons.length} of ${senseCodons.length} amino acids delivered.`
		};
	}
	if (!terminated) {
		return {
			complete: false,
			message: `The stop codon ${expectedStop} is in the A site. Release the peptide with a release factor.`
		};
	}
	return {
		complete: true,
		message: 'Translation terminated correctly. The polypeptide has been released.'
	};
}

export function isTranslationMissionComplete(
	mrna: string,
	deliveredCodons: readonly string[],
	terminated: boolean
): boolean {
	return validateTranslationMission(mrna, deliveredCodons, terminated).complete;
}

/** Lesson 5: order primary → secondary → tertiary → quaternary. */
export function validateStructureOrder(order: readonly string[]): ValidationResult {
	if (isCorrectStructureOrder(order)) {
		return { complete: true, message: 'All four levels are in the correct order.' };
	}
	return {
		complete: false,
		message: 'Start with the amino acid sequence, then move to larger-scale structure.'
	};
}

export function validateFlagellumAssembly(order: readonly string[]): ValidationResult {
	if (isCorrectAssemblyOrder(order)) {
		return {
			complete: true,
			message:
				'The flagellum is assembled in the correct order — with flagellin as the final filament subunit.'
		};
	}
	return {
		complete: false,
		message: `The assembly order is not complete. ${order.length} of ${FLAGELLUM_ASSEMBLY_ORDER.length} components placed.`
	};
}
