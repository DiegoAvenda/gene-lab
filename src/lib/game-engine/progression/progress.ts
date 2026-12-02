import { LESSONS, getLesson } from '../missions/protein-foundry';
import type { LessonId } from '../missions/types';
import { isEncyclopediaComplete, entriesForLesson } from './encyclopedia';
import { ACHIEVEMENTS, evaluateAchievements } from './achievements';

export const PROGRESS_VERSION = 1 as const;
export const COURSE_ID = 'protein-foundry';

export interface LessonResult {
	lessonId: LessonId;
	score: number;
	xpEarned: number;
	hintsUsed: number;
	mistakes: number;
	attempts: number;
	completedAt: string;
}

/**
 * Versioned learner progress. The shape is intentionally independent of the
 * transport (localStorage or MongoDB) and of future modules: new modules add
 * new lesson results and achievements without rewriting old documents.
 *
 * `organizationId` is reserved for a future organization-level learning model;
 * Module 01 only writes personal progress.
 */
export interface GameProgress {
	version: typeof PROGRESS_VERSION;
	courseId: string;
	currentLessonId: LessonId;
	completedLessons: LessonId[];
	lessonResults: LessonResult[];
	xp: number;
	achievements: string[];
	encyclopedia: string[];
	updatedAt: string;
	organizationId?: string | null;
}

export interface LessonAttemptInput {
	lessonId: LessonId;
	hintsUsed?: number;
	mistakes?: number;
	durationMs?: number;
}

export interface LessonOutcome {
	score: number;
	xpEarned: number;
	baseXp: number;
	understanding: number;
}

export function defaultProgress(now = new Date().toISOString()): GameProgress {
	return {
		version: PROGRESS_VERSION,
		courseId: COURSE_ID,
		currentLessonId: 1,
		completedLessons: [],
		lessonResults: [],
		xp: 0,
		achievements: [],
		encyclopedia: [],
		updatedAt: now,
		organizationId: null
	};
}

export function computeLessonOutcome(
	lessonId: LessonId,
	hintsUsed = 0,
	mistakes = 0
): LessonOutcome {
	const baseXp = getLesson(lessonId).xp;
	const hints = Math.max(0, Math.min(10, Math.round(hintsUsed)));
	const errors = Math.max(0, Math.min(100, Math.round(mistakes)));
	const understanding = Math.max(0, 1 - hints * 0.06 - errors * 0.03);
	const score = Math.round(40 + 60 * understanding);
	const xpEarned = Math.round(baseXp * (0.6 + 0.4 * understanding));
	return { score, xpEarned, baseXp, understanding };
}

export function uniqueCompleted(progress: GameProgress): LessonId[] {
	return [...new Set(progress.completedLessons)].sort((a, b) => a - b);
}

export function nextLessonId(progress: GameProgress): LessonId {
	const completed = new Set(uniqueCompleted(progress));
	for (const lesson of LESSONS) {
		if (!completed.has(lesson.id)) return lesson.id;
	}
	return 6;
}

export function isModuleComplete(progress: GameProgress): boolean {
	return uniqueCompleted(progress).length >= LESSONS.length;
}

export function isLessonUnlocked(lessonId: LessonId, progress: GameProgress): boolean {
	if (lessonId === 1) return true;
	return uniqueCompleted(progress).includes((lessonId - 1) as LessonId);
}

/** Lesson N unlocks only after lesson N-1 is complete. */
export function unlockedLessonIds(progress: GameProgress): LessonId[] {
	return LESSONS.filter((lesson) => isLessonUnlocked(lesson.id, progress)).map(
		(lesson) => lesson.id
	);
}

export function progressPercent(progress: GameProgress): number {
	const completed = uniqueCompleted(progress).length;
	return Math.round((completed / LESSONS.length) * 100);
}

export function bestResult(progress: GameProgress, lessonId: LessonId): LessonResult | undefined {
	return progress.lessonResults.find((result) => result.lessonId === lessonId);
}

export function totalXp(progress: GameProgress): number {
	return Math.round(
		progress.lessonResults.reduce((sum, result) => sum + Math.max(0, result.xpEarned), 0)
	);
}

export interface CompletionUpdate {
	progress: GameProgress;
	outcome: LessonOutcome;
	isFirstCompletion: boolean;
	scoreImproved: boolean;
	newAchievements: string[];
	newEncyclopediaEntries: string[];
}

/**
 * Record a completion. Replays can improve the best score and XP, but a learner
 * cannot farm XP by repeating a lesson: only the best result per lesson counts.
 * Hints never block progress.
 */
export function applyLessonCompletion(
	progress: GameProgress,
	input: LessonAttemptInput,
	now = new Date().toISOString()
): CompletionUpdate {
	const outcome = computeLessonOutcome(input.lessonId, input.hintsUsed, input.mistakes);
	const existing = bestResult(progress, input.lessonId);
	const isFirstCompletion = !existing;
	const scoreImproved = !existing || outcome.score > existing.score;

	const results: LessonResult[] = progress.lessonResults.filter(
		(result) => result.lessonId !== input.lessonId
	);

	const result: LessonResult = {
		lessonId: input.lessonId,
		score: scoreImproved ? outcome.score : existing!.score,
		xpEarned: scoreImproved ? outcome.xpEarned : existing!.xpEarned,
		hintsUsed: scoreImproved ? Math.max(0, input.hintsUsed ?? 0) : existing!.hintsUsed,
		mistakes: scoreImproved ? Math.max(0, input.mistakes ?? 0) : existing!.mistakes,
		attempts: (existing?.attempts ?? 0) + 1,
		completedAt: scoreImproved ? now : existing!.completedAt
	};
	results.push(result);
	results.sort((a, b) => a.lessonId - b.lessonId);

	const completedLessons = [...new Set([...progress.completedLessons, input.lessonId])].sort(
		(a, b) => a - b
	) as LessonId[];

	const encyclopedia = [
		...new Set([
			...progress.encyclopedia,
			...entriesForLesson(input.lessonId).map((entry) => entry.id)
		])
	];

	const draft: GameProgress = {
		...progress,
		completedLessons,
		lessonResults: results,
		encyclopedia,
		xp: 0,
		currentLessonId: progress.currentLessonId,
		updatedAt: now
	};
	draft.xp = totalXp(draft);
	draft.currentLessonId = nextLessonId(draft);
	draft.achievements = evaluateAchievements(draft, progress.achievements);

	return {
		progress: draft,
		outcome,
		isFirstCompletion,
		scoreImproved,
		newAchievements: draft.achievements.filter((id) => !progress.achievements.includes(id)),
		newEncyclopediaEntries: encyclopedia.filter((id) => !progress.encyclopedia.includes(id))
	};
}

export function completionSummary(progress: GameProgress): {
	completed: number;
	total: number;
	percent: number;
	xp: number;
	achievements: number;
	encyclopedia: number;
} {
	return {
		completed: uniqueCompleted(progress).length,
		total: LESSONS.length,
		percent: progressPercent(progress),
		xp: totalXp(progress),
		achievements: progress.achievements.length,
		encyclopedia: progress.encyclopedia.length
	};
}

export interface PlayerRank {
	name: string;
	minimumXp: number;
}

export const PLAYER_RANKS: readonly PlayerRank[] = Object.freeze([
	{ name: 'Lab Intern', minimumXp: 0 },
	{ name: 'Sequence Reader', minimumXp: 150 },
	{ name: 'Translation Technician', minimumXp: 350 },
	{ name: 'Protein Engineer', minimumXp: 500 },
	{ name: 'Molecular Architect', minimumXp: 650 }
]);

export function playerRank(xp: number): PlayerRank {
	return [...PLAYER_RANKS].reverse().find((rank) => xp >= rank.minimumXp) ?? PLAYER_RANKS[0];
}

/** Union-merge two progress snapshots, preferring the stronger result per lesson. */
export function mergeProgress(a: GameProgress, b: GameProgress): GameProgress {
	const results = new Map<LessonId, LessonResult>();
	for (const result of [...a.lessonResults, ...b.lessonResults]) {
		const current = results.get(result.lessonId);
		if (!current || result.score > current.score) {
			results.set(result.lessonId, { ...result });
		} else if (result.score === current.score) {
			results.set(result.lessonId, {
				...current,
				attempts: Math.max(current.attempts, result.attempts)
			});
		}
	}
	const completedLessons = [...new Set([...a.completedLessons, ...b.completedLessons])].sort(
		(x, y) => x - y
	) as LessonId[];
	const encyclopedia = [...new Set([...a.encyclopedia, ...b.encyclopedia])];
	const merged: GameProgress = {
		version: PROGRESS_VERSION,
		courseId: COURSE_ID,
		currentLessonId: 1,
		completedLessons,
		lessonResults: [...results.values()].sort((x, y) => x.lessonId - y.lessonId),
		xp: 0,
		achievements: [...new Set([...a.achievements, ...b.achievements])],
		encyclopedia,
		updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
		organizationId: a.organizationId ?? b.organizationId ?? null
	};
	merged.xp = totalXp(merged);
	merged.currentLessonId = nextLessonId(merged);
	merged.achievements = evaluateAchievements(merged, merged.achievements);
	if (isEncyclopediaComplete(merged.encyclopedia)) {
		// evaluateAchievements already handles this; the guard keeps merge idempotent.
	}
	return merged;
}

export { ACHIEVEMENTS, evaluateAchievements };
export type { LessonId } from '../missions/types';
