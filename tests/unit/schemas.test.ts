import { describe, expect, it } from 'vitest';
import { defaultProgress } from '$lib/game-engine/progression/progress';
import {
	gameProgressSchema,
	lessonAttemptSchema,
	mergeProgressRequestSchema,
	PROGRESS_STORAGE_KEY,
	safeParseProgress
} from '$lib/shared/schemas/progress';

const NOW = '2026-01-01T00:00:00.000Z';

describe('versioned progress contract', () => {
	it('accepts a freshly defaulted progress document', () => {
		const parsed = gameProgressSchema.safeParse(defaultProgress(NOW));
		expect(parsed.success).toBe(true);
	});

	it('rejects an unknown schema version instead of reinterpreting it', () => {
		const parsed = gameProgressSchema.safeParse({ ...defaultProgress(NOW), version: 2 });
		expect(parsed.success).toBe(false);
	});

	it('rejects unknown fields that could smuggle server-owned state', () => {
		const parsed = gameProgressSchema.safeParse({
			...defaultProgress(NOW),
			admin: true
		});
		expect(parsed.success).toBe(false);
	});

	it('rejects lesson IDs outside 1–6 and impossible XP', () => {
		const progress = defaultProgress(NOW);

		expect(gameProgressSchema.safeParse({ ...progress, completedLessons: [7] }).success).toBe(
			false
		);
		expect(gameProgressSchema.safeParse({ ...progress, xp: 99_999 }).success).toBe(false);
		expect(gameProgressSchema.safeParse({ ...progress, xp: -1 }).success).toBe(false);
	});

	it('validates the guest-merge envelope strictly', () => {
		expect(mergeProgressRequestSchema.safeParse({ progress: defaultProgress(NOW) }).success).toBe(
			true
		);
		expect(
			mergeProgressRequestSchema.safeParse({
				progress: defaultProgress(NOW),
				userId: 'someone-else'
			}).success
		).toBe(false);
	});

	it('bounds attempt duration and lesson identifiers', () => {
		expect(
			lessonAttemptSchema.safeParse({
				lessonId: 4,
				score: 100,
				xpEarned: 120,
				hintsUsed: 0,
				mistakes: 0,
				durationMs: 42_000
			}).success
		).toBe(true);
		expect(
			lessonAttemptSchema.safeParse({
				lessonId: 4,
				score: 100,
				xpEarned: 120,
				hintsUsed: 0,
				mistakes: 0,
				durationMs: -1
			}).success
		).toBe(false);
	});

	it('exposes the versioned storage key and a safe parse helper', () => {
		expect(PROGRESS_STORAGE_KEY).toBe('genome-forge:progress:v1');
		expect(safeParseProgress({ version: 1 }).success).toBe(false);
		expect(safeParseProgress(defaultProgress(NOW)).success).toBe(true);
	});
});
