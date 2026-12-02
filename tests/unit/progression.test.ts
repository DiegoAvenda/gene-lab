import { describe, expect, it } from 'vitest';
import {
	applyLessonCompletion,
	computeLessonOutcome,
	defaultProgress,
	isLessonUnlocked,
	isModuleComplete,
	mergeProgress,
	nextLessonId,
	playerRank,
	progressPercent,
	totalXp,
	unlockedLessonIds
} from '$lib/game-engine/progression/progress';
import { ACHIEVEMENTS } from '$lib/game-engine/progression/achievements';
import { ENCYCLOPEDIA } from '$lib/game-engine/progression/encyclopedia';
import type { LessonId } from '$lib/game-engine/missions/types';

const NOW = '2026-01-01T00:00:00.000Z';

function completeLesson(
	progress = defaultProgress(NOW),
	lessonId: LessonId = 1,
	hints = 0,
	mistakes = 0
) {
	return applyLessonCompletion(progress, { lessonId, hintsUsed: hints, mistakes }, NOW);
}

describe('lesson scoring', () => {
	it('rewards understanding and never blocks completion', () => {
		const perfect = computeLessonOutcome(1, 0, 0);
		expect(perfect.score).toBe(100);
		expect(perfect.xpEarned).toBe(100);

		const withHints = computeLessonOutcome(1, 3, 0);
		expect(withHints.score).toBeLessThan(100);
		expect(withHints.score).toBeGreaterThanOrEqual(40);
		expect(withHints.xpEarned).toBeLessThan(100);
		expect(withHints.xpEarned).toBeGreaterThanOrEqual(60);

		const manyMistakes = computeLessonOutcome(1, 0, 100);
		expect(manyMistakes.score).toBe(40);
		expect(manyMistakes.xpEarned).toBeGreaterThanOrEqual(60);
	});

	it('gives the final lesson more XP', () => {
		expect(computeLessonOutcome(6, 0, 0).xpEarned).toBe(150);
	});
});

describe('progression', () => {
	it('starts with lesson 1 unlocked and nothing completed', () => {
		const progress = defaultProgress(NOW);
		expect(progress.completedLessons).toEqual([]);
		expect(progress.currentLessonId).toBe(1);
		expect(progressPercent(progress)).toBe(0);
		expect(unlockedLessonIds(progress)).toEqual([1]);
		expect(isLessonUnlocked(2, progress)).toBe(false);
		expect(nextLessonId(progress)).toBe(1);
		expect(playerRank(0).name).toBe('Lab Intern');
	});

	it('completes lesson 1, awards XP and unlocks lesson 2', () => {
		const update = completeLesson();
		expect(update.progress.completedLessons).toEqual([1]);
		expect(update.progress.currentLessonId).toBe(2);
		expect(update.progress.xp).toBe(100);
		expect(isLessonUnlocked(2, update.progress)).toBe(true);
		expect(isLessonUnlocked(3, update.progress)).toBe(false);
		expect(progressPercent(update.progress)).toBe(17);
		expect(update.newAchievements).toContain('base-pair-architect');
		expect(update.newEncyclopediaEntries).toEqual(
			expect.arrayContaining(['nucleotides', 'base-pairing'])
		);
	});

	it('does not allow XP farming by replaying a lesson', () => {
		const first = completeLesson();
		const replay = completeLesson(first.progress, 1, 0, 0);
		expect(replay.progress.xp).toBe(first.progress.xp);
		expect(replay.progress.lessonResults[0].attempts).toBe(2);
		expect(replay.isFirstCompletion).toBe(false);
	});

	it('keeps the best score when a replay improves', () => {
		const first = completeLesson(defaultProgress(NOW), 1, 2, 1);
		const better = completeLesson(first.progress, 1, 0, 0);
		expect(better.progress.xp).toBe(100);
		expect(better.progress.lessonResults[0].score).toBe(100);
		expect(better.progress.lessonResults[0].attempts).toBe(2);
	});

	it('completes the whole module', () => {
		let progress = defaultProgress(NOW);
		for (const id of [1, 2, 3, 4, 5, 6] as LessonId[]) {
			progress = applyLessonCompletion(
				progress,
				{ lessonId: id, hintsUsed: 0, mistakes: 0 },
				NOW
			).progress;
		}
		expect(isModuleComplete(progress)).toBe(true);
		expect(progressPercent(progress)).toBe(100);
		expect(totalXp(progress)).toBe(670);
		expect(progress.achievements).toEqual(expect.arrayContaining(ACHIEVEMENTS.map((a) => a.id)));
		expect(progress.encyclopedia).toHaveLength(ENCYCLOPEDIA.length);
		expect(progress.currentLessonId).toBe(6);
	});

	it('only awards Ribosome Operator for a hint-free translation', () => {
		let progress = defaultProgress(NOW);
		progress = completeLesson(progress, 1).progress;
		progress = completeLesson(progress, 2).progress;
		progress = completeLesson(progress, 3).progress;
		progress = completeLesson(progress, 4, 1).progress;
		expect(progress.achievements).not.toContain('ribosome-operator');
		progress = completeLesson(progress, 4, 0).progress;
		expect(progress.achievements).toContain('ribosome-operator');
	});

	it('unlocks lessons strictly in sequence', () => {
		let progress = defaultProgress(NOW);
		progress = completeLesson(progress, 1).progress;
		expect(unlockedLessonIds(progress)).toEqual([1, 2]);
		expect(isLessonUnlocked(3, progress)).toBe(false);
		progress = completeLesson(progress, 2).progress;
		expect(unlockedLessonIds(progress)).toEqual([1, 2, 3]);
	});

	it('merges guest and account progress without losing the best result', () => {
		const guest = completeLesson(defaultProgress(NOW), 1, 2, 0).progress;
		let account = completeLesson(defaultProgress(NOW), 1, 0, 0).progress;
		account = completeLesson(account, 2, 0, 0).progress;
		const merged = mergeProgress(guest, account);
		expect(merged.completedLessons).toEqual([1, 2]);
		expect(merged.lessonResults.find((result) => result.lessonId === 1)?.score).toBe(100);
		expect(merged.encyclopedia).toEqual(
			expect.arrayContaining(['nucleotides', 'base-pairing', 'transcription'])
		);
		expect(merged.currentLessonId).toBe(3);
	});

	it('reports a player rank from XP', () => {
		expect(playerRank(700).name).toBe('Molecular Architect');
		expect(playerRank(360).name).toBe('Translation Technician');
	});
});
