import { describe, expect, it } from 'vitest';
import {
	validateCodonDecoding,
	validateComplementBuild,
	validateFlagellumAssembly,
	validateStructureOrder,
	validateTranscription,
	validateTranslationMission
} from '$lib/game-engine/missions/validators';

describe('lesson completion rules', () => {
	it('Lesson 01 accepts only a fully correct complement', () => {
		expect(validateComplementBuild('GATTACAG', []).complete).toBe(false);
		expect(validateComplementBuild('GATTACAG', ['C', 'T', 'A', 'A']).complete).toBe(false);
		expect(validateComplementBuild('GATTACAG', 'CTAATGTC'.split('')).complete).toBe(true);
		expect(validateComplementBuild('GATTACAG', 'CTAATGTA'.split('')).complete).toBe(false);
	});

	it('Lesson 02 requires the exact transcribed mRNA', () => {
		expect(validateTranscription('TACCCGAAAATT', 'AUGGGCUUUUAA'.split('')).complete).toBe(true);
		expect(validateTranscription('TACCCGAAAATT', 'AUGGGCUUUUAT'.split('')).complete).toBe(false);
	});

	it('Lesson 03 requires correct triplets and full decoding', () => {
		const assignments = { AUG: 'M', GGC: 'G', UUU: 'F', UAA: 'STOP' } as const;
		expect(validateCodonDecoding('AUGGGCUUUUAA', [3, 6, 9], assignments).complete).toBe(true);
		expect(validateCodonDecoding('AUGGGCUUUUAA', [], assignments).complete).toBe(false);
		expect(
			validateCodonDecoding('AUGGGCUUUUAA', [3, 6, 9], {
				AUG: 'M',
				GGC: 'G',
				UUU: 'F',
				UAA: 'F'
			}).complete
		).toBe(false);
	});

	it('Lesson 04 requires all tRNAs and release-factor termination', () => {
		expect(validateTranslationMission('AUGGGCUUUUAA', ['AUG', 'GGC', 'UUU'], false).complete).toBe(
			false
		);
		expect(validateTranslationMission('AUGGGCUUUUAA', ['AUG', 'GGC', 'UUU'], true).complete).toBe(
			true
		);
		expect(validateTranslationMission('AUGGGCUUUUAA', ['AUG', 'GGU', 'UUU'], true).complete).toBe(
			false
		);
	});

	it('Lesson 05 requires the correct structure order', () => {
		expect(
			validateStructureOrder(['primary', 'secondary', 'tertiary', 'quaternary']).complete
		).toBe(true);
		expect(validateStructureOrder(['secondary', 'primary']).complete).toBe(false);
	});

	it('Lesson 06 requires the correct flagellum assembly order', () => {
		expect(
			validateFlagellumAssembly(['export-apparatus', 'motor', 'hook', 'filament']).complete
		).toBe(true);
		expect(
			validateFlagellumAssembly(['filament', 'motor', 'hook', 'export-apparatus']).complete
		).toBe(false);
	});
});
