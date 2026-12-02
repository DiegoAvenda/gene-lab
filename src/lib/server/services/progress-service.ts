import {
	applyLessonCompletion,
	defaultProgress,
	evaluateAchievements,
	mergeProgress,
	nextLessonId,
	totalXp,
	type GameProgress,
	type LessonId,
	type LessonResult
} from '$lib/game-engine/progression/progress';
import { ACHIEVEMENTS_BY_ID } from '$lib/game-engine/progression/achievements';
import { entriesForLesson } from '$lib/game-engine/progression/encyclopedia';
import { getLesson } from '$lib/game-engine/missions/protein-foundry';
import { gameProgressSchema } from '$lib/shared/schemas/progress';
import {
	findProgress,
	recordAchievements,
	recordLessonAttempt,
	saveProgress
} from '$lib/server/repositories/progress-repository';

/**
 * Server-authoritative canonicalisation.
 *
 * The client may submit its best scores, but XP is recomputed from the score,
 * encyclopedia entries from the completed lessons, and achievements from the
 * achievement predicates. A tampered payload cannot invent XP beyond the
 * lesson caps or unlock arbitrary encyclopedia entries.
 */
export function canonicalizeProgress(
	input: GameProgress,
	now = new Date().toISOString()
): GameProgress {
	const parsed = gameProgressSchema.parse(input);

	const byLesson = new Map<LessonId, LessonResult>();
	for (const result of parsed.lessonResults) {
		const existing = byLesson.get(result.lessonId);
		if (!existing || result.score > existing.score) {
			byLesson.set(result.lessonId, { ...result });
		}
	}

	const lessonResults = [...byLesson.values()]
		.map((result) => {
			const baseXp = getLesson(result.lessonId).xp;
			return {
				...result,
				hintsUsed: Math.max(0, Math.round(result.hintsUsed)),
				mistakes: Math.max(0, Math.round(result.mistakes)),
				attempts: Math.max(1, Math.round(result.attempts)),
				xpEarned: Math.round(baseXp * (0.6 + 0.4 * (result.score / 100)))
			};
		})
		.sort((a, b) => a.lessonId - b.lessonId);

	const completedLessons = [...new Set(lessonResults.map((result) => result.lessonId))].sort(
		(a, b) => a - b
	) as LessonId[];

	const encyclopedia = [
		...new Set(completedLessons.flatMap((lessonId) => entriesForLesson(lessonId).map((e) => e.id)))
	];

	const draft: GameProgress = {
		version: 1,
		courseId: 'protein-foundry',
		currentLessonId: 1,
		completedLessons,
		lessonResults,
		xp: 0,
		achievements: [],
		encyclopedia,
		updatedAt: now,
		organizationId: parsed.organizationId ?? null
	};
	draft.xp = totalXp(draft);
	draft.currentLessonId = nextLessonId(draft);
	const knownAchievements = parsed.achievements.filter((id) => Boolean(ACHIEVEMENTS_BY_ID[id]));
	draft.achievements = evaluateAchievements(draft, knownAchievements);
	return gameProgressSchema.parse(draft);
}

export async function getOrCreateProgress(userId: string, now = new Date().toISOString()) {
	const existing = await findProgress(userId);
	if (existing) return canonicalizeProgress(existing, existing.updatedAt);
	const created = defaultProgress(now);
	await saveProgress(userId, created);
	return created;
}

export interface SaveProgressOptions {
	attemptLessonId?: LessonId;
	durationMs?: number;
}

export async function persistProgress(
	userId: string,
	incoming: unknown,
	options: SaveProgressOptions = {}
): Promise<GameProgress> {
	const now = new Date().toISOString();
	const parsed = gameProgressSchema.parse(incoming);
	const canonical = canonicalizeProgress(parsed, now);
	await saveProgress(userId, canonical);

	const result =
		options.attemptLessonId !== undefined
			? canonical.lessonResults.find((entry) => entry.lessonId === options.attemptLessonId)
			: undefined;
	if (result) {
		await recordLessonAttempt(userId, result, options.durationMs);
	}
	await recordAchievements(userId, canonical.achievements);
	return canonical;
}

/** Merge guest progress into an authenticated account without losing results. */
export async function mergeGuestProgress(
	userId: string,
	localProgress: unknown
): Promise<GameProgress> {
	const now = new Date().toISOString();
	const parsed = gameProgressSchema.parse(localProgress);
	const canonicalLocal = canonicalizeProgress(parsed, now);
	const existing = (await findProgress(userId)) ?? defaultProgress(now);
	const merged = mergeProgress(canonicalizeProgress(existing, existing.updatedAt), canonicalLocal);
	const canonical = canonicalizeProgress({ ...merged, updatedAt: now }, now);
	await saveProgress(userId, canonical);
	await recordAchievements(userId, canonical.achievements);
	return canonical;
}

/** Used by tests to simulate a completion without HTTP. */
export function applyCompletionForTest(
	progress: GameProgress,
	lessonId: LessonId,
	hintsUsed = 0,
	mistakes = 0
) {
	return applyLessonCompletion(progress, { lessonId, hintsUsed, mistakes });
}
