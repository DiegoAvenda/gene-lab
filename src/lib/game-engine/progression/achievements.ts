import type { GameProgress } from './progress';
import { isEncyclopediaComplete } from './encyclopedia';

export interface AchievementDefinition {
	id: string;
	title: string;
	description: string;
	/** One of the icon names understood by the UI. */
	icon: 'helix' | 'mail' | 'binary' | 'ribosome' | 'fold' | 'flagellum' | 'spark' | 'book';
	check: (progress: GameProgress) => boolean;
}

function completed(progress: GameProgress, lessonId: number): boolean {
	return progress.completedLessons.includes(lessonId as 1 | 2 | 3 | 4 | 5 | 6);
}

function result(progress: GameProgress, lessonId: number) {
	return progress.lessonResults.find((entry) => entry.lessonId === lessonId);
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = Object.freeze([
	{
		id: 'base-pair-architect',
		title: 'Base Pair Architect',
		description: 'Completed The Four Letters and built a complementary DNA strand.',
		icon: 'helix',
		check: (progress) => completed(progress, 1)
	},
	{
		id: 'messenger',
		title: 'Messenger',
		description: 'Transcribed a DNA template into mRNA.',
		icon: 'mail',
		check: (progress) => completed(progress, 2)
	},
	{
		id: 'codon-reader',
		title: 'Codon Reader',
		description: 'Grouped mRNA into codons and decoded the standard genetic code.',
		icon: 'binary',
		check: (progress) => completed(progress, 3)
	},
	{
		id: 'ribosome-operator',
		title: 'Ribosome Operator',
		description: 'Completed The Translator without using a hint.',
		icon: 'ribosome',
		check: (progress) => {
			const entry = result(progress, 4);
			return completed(progress, 4) && (entry?.hintsUsed ?? 0) === 0;
		}
	},
	{
		id: 'structure-solved',
		title: 'Structure Solved',
		description: 'Ordered all four levels of protein structure.',
		icon: 'fold',
		check: (progress) => completed(progress, 5)
	},
	{
		id: 'first-molecular-component',
		title: 'First Molecular Component',
		description: 'Discovered flagellin and completed Protein Foundry.',
		icon: 'flagellum',
		check: (progress) => completed(progress, 6)
	},
	{
		id: 'self-directed',
		title: 'Self-Directed Learner',
		description: 'Completed three lessons with at most one hint each.',
		icon: 'spark',
		check: (progress) => progress.lessonResults.filter((entry) => entry.hintsUsed <= 1).length >= 3
	},
	{
		id: 'encyclopedia-complete',
		title: 'Molecular Encyclopedist',
		description: 'Unlocked every Molecular Encyclopedia entry in Module 01.',
		icon: 'book',
		check: (progress) => isEncyclopediaComplete(progress.encyclopedia)
	}
]);

export const ACHIEVEMENTS_BY_ID: Readonly<Record<string, AchievementDefinition>> = Object.freeze(
	Object.fromEntries(ACHIEVEMENTS.map((achievement) => [achievement.id, achievement]))
);

export function evaluateAchievements(progress: GameProgress, existing: string[] = []): string[] {
	const unlocked = new Set(existing);
	for (const achievement of ACHIEVEMENTS) {
		if (achievement.check(progress)) unlocked.add(achievement.id);
	}
	// Preserve definition order for deterministic UI and tests.
	return ACHIEVEMENTS.filter((achievement) => unlocked.has(achievement.id)).map(
		(achievement) => achievement.id
	);
}
