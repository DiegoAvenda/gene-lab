import { z } from 'zod';

export const lessonIdSchema = z.union([
	z.literal(1),
	z.literal(2),
	z.literal(3),
	z.literal(4),
	z.literal(5),
	z.literal(6)
]);

export const lessonResultSchema = z
	.object({
		lessonId: lessonIdSchema,
		score: z.number().int().min(0).max(100),
		xpEarned: z.number().int().min(0).max(500),
		hintsUsed: z.number().int().min(0).max(50),
		mistakes: z.number().int().min(0).max(1000),
		attempts: z.number().int().min(1).max(10_000),
		completedAt: z.iso.datetime()
	})
	.strict();

/**
 * Versioned progress contract shared by localStorage and MongoDB.
 * New modules must add a new schema version rather than reinterpret old data.
 */
export const gameProgressSchema = z
	.object({
		version: z.literal(1),
		courseId: z.literal('protein-foundry'),
		currentLessonId: lessonIdSchema,
		completedLessons: z.array(lessonIdSchema).max(6),
		lessonResults: z.array(lessonResultSchema).max(6),
		xp: z.number().int().min(0).max(10_000),
		achievements: z.array(z.string().min(1).max(64)).max(32),
		encyclopedia: z.array(z.string().min(1).max(64)).max(64),
		updatedAt: z.iso.datetime(),
		organizationId: z.string().min(1).max(128).nullable().optional()
	})
	.strict();

export const mergeProgressRequestSchema = z
	.object({
		progress: gameProgressSchema
	})
	.strict();

export const lessonAttemptSchema = z
	.object({
		lessonId: lessonIdSchema,
		score: z.number().int().min(0).max(100),
		xpEarned: z.number().int().min(0).max(500),
		hintsUsed: z.number().int().min(0).max(50),
		mistakes: z.number().int().min(0).max(1000),
		durationMs: z.number().int().min(0).max(86_400_000).optional()
	})
	.strict();

export type LessonAttemptPayload = z.infer<typeof lessonAttemptSchema>;
export type ProgressPayload = z.infer<typeof gameProgressSchema>;

export const PROGRESS_STORAGE_KEY = 'genome-forge:progress:v1';

export function safeParseProgress(value: unknown) {
	return gameProgressSchema.safeParse(value);
}
