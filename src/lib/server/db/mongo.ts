import { MongoClient, type Db } from 'mongodb';
import { env } from '$env/dynamic/private';

const DEFAULT_URI = 'mongodb://127.0.0.1:27017';
const uri = env.MONGODB_URI || DEFAULT_URI;
const dbName = env.MONGODB_DB_NAME || 'genome_forge';

export const isDatabaseConfigured = Boolean(env.MONGODB_URI);

/**
 * Reuse one client across hot reloads and lambda invocations. `MongoClient`
 * connects lazily; construction never performs network I/O, so importing this
 * module is safe during builds and SSR.
 */
const globalForMongo = globalThis as typeof globalThis & {
	__genomeForgeMongoClient?: MongoClient;
};

export function getMongoClient(): MongoClient {
	if (!globalForMongo.__genomeForgeMongoClient) {
		globalForMongo.__genomeForgeMongoClient = new MongoClient(uri, {
			appName: 'genome-forge',
			serverSelectionTimeoutMS: 8_000,
			maxPoolSize: 10
		});
	}
	return globalForMongo.__genomeForgeMongoClient;
}

export function getDb(): Db {
	return getMongoClient().db(dbName);
}

let indexPromise: Promise<void> | null = null;

/** Idempotent index creation. Failures are logged, never fatal for gameplay. */
export async function ensureIndexes(): Promise<void> {
	if (indexPromise) return indexPromise;
	indexPromise = (async () => {
		try {
			const db = getDb();
			await Promise.all([
				db.collection('gameProgress').createIndex({ userId: 1 }, { unique: true }),
				db.collection('lessonAttempts').createIndex({ userId: 1, lessonId: 1, completedAt: -1 }),
				db.collection('lessonAttempts').createIndex({ userId: 1, completedAt: -1 }),
				db
					.collection('achievements')
					.createIndex({ userId: 1, achievementId: 1 }, { unique: true }),
				db.collection('achievements').createIndex({ userId: 1, unlockedAt: -1 })
			]);
		} catch (error) {
			console.error('[genome-forge] Could not ensure MongoDB indexes', error);
		}
	})();
	return indexPromise;
}
