import type { Collection, Db } from 'mongodb';
import type { GameProgress, LessonResult } from '$lib/game-engine/progression/progress';
import { ensureIndexes, getDb } from '$lib/server/db/mongo';

export interface ProgressDocument extends GameProgress {
	userId: string;
}

export interface AttemptDocument {
	userId: string;
	lessonId: number;
	score: number;
	xpEarned: number;
	hintsUsed: number;
	mistakes: number;
	durationMs?: number;
	completedAt: Date;
}

export interface AchievementDocument {
	userId: string;
	achievementId: string;
	unlockedAt: Date;
}

async function progressCollection(): Promise<Collection<ProgressDocument>> {
	await ensureIndexes();
	return getDb().collection<ProgressDocument>('gameProgress');
}

export async function findProgress(userId: string): Promise<GameProgress | null> {
	const collection = await progressCollection();
	const document = await collection.findOne({ userId });
	if (!document) return null;
	const { _id, userId: _userId, ...progress } = document as ProgressDocument & { _id?: unknown };
	return progress as GameProgress;
}

export async function saveProgress(userId: string, progress: GameProgress): Promise<GameProgress> {
	const collection = await progressCollection();
	const document: ProgressDocument = { ...progress, userId };
	await collection.replaceOne({ userId }, document, { upsert: true });
	return progress;
}

export async function recordLessonAttempt(
	userId: string,
	result: LessonResult,
	durationMs?: number
): Promise<void> {
	const db = getDb();
	await db.collection<AttemptDocument>('lessonAttempts').insertOne({
		userId,
		lessonId: result.lessonId,
		score: result.score,
		xpEarned: result.xpEarned,
		hintsUsed: result.hintsUsed,
		mistakes: result.mistakes,
		durationMs,
		completedAt: new Date(result.completedAt)
	});
}

export async function recordAchievements(
	userId: string,
	achievementIds: readonly string[],
	unlockedAt = new Date()
): Promise<void> {
	if (achievementIds.length === 0) return;
	const db = getDb();
	const collection = db.collection<AchievementDocument>('achievements');
	await Promise.all(
		achievementIds.map((achievementId) =>
			collection.updateOne(
				{ userId, achievementId },
				{ $setOnInsert: { userId, achievementId, unlockedAt } },
				{ upsert: true }
			)
		)
	);
}

export interface AccountSnapshot {
	progress: GameProgress;
	attempts: number;
	achievements: { achievementId: string; unlockedAt: string }[];
}

export async function loadAccountSnapshot(
	userId: string,
	progress: GameProgress
): Promise<AccountSnapshot> {
	const db = getDb();
	const [attempts, achievements] = await Promise.all([
		db.collection('lessonAttempts').countDocuments({ userId }),
		db
			.collection<AchievementDocument>('achievements')
			.find({ userId })
			.sort({ unlockedAt: 1 })
			.toArray()
	]);
	return {
		progress,
		attempts,
		achievements: achievements.map((entry) => ({
			achievementId: entry.achievementId,
			unlockedAt: entry.unlockedAt.toISOString()
		}))
	};
}

export type { Db };
