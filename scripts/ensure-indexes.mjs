import { existsSync } from 'node:fs';
import { MongoClient } from 'mongodb';

/**
 * Idempotently create the MongoDB indexes used by the progress service.
 * Run with: pnpm db:indexes
 */
if (existsSync('.env')) {
	process.loadEnvFile('.env');
}

const uri = process.env.MONGODB_URI;
if (!uri) {
	console.error('MONGODB_URI is not set. Add it to .env before running this script.');
	process.exitCode = 1;
} else {
	const client = new MongoClient(uri, { appName: 'genome-forge-indexes' });
	try {
		const db = client.db(process.env.MONGODB_DB_NAME || 'genome_forge');
		await Promise.all([
			db.collection('gameProgress').createIndex({ userId: 1 }, { unique: true }),
			db.collection('lessonAttempts').createIndex({ userId: 1, lessonId: 1, completedAt: -1 }),
			db.collection('lessonAttempts').createIndex({ userId: 1, completedAt: -1 }),
			db.collection('achievements').createIndex({ userId: 1, achievementId: 1 }, { unique: true }),
			db.collection('achievements').createIndex({ userId: 1, unlockedAt: -1 })
		]);
		console.log('MongoDB indexes are present.');
	} catch (error) {
		console.error('Could not create MongoDB indexes:', error);
		process.exitCode = 1;
	} finally {
		await client.close();
	}
}
