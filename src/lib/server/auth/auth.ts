import { env } from '$env/dynamic/private';
import { dev } from '$app/environment';
import { betterAuth } from 'better-auth';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { getRequestEvent } from '$app/server';
import { getDb, getMongoClient } from '$lib/server/db/mongo';

const database = getDb();
const client = getMongoClient();

const baseURL = env.BETTER_AUTH_URL || (dev ? 'http://localhost:5173' : undefined);

const googleConfigured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
	appName: 'Genome Forge',
	baseURL,
	secret: env.BETTER_AUTH_SECRET,
	database: mongodbAdapter(database, { client }),
	emailAndPassword: {
		enabled: true,
		minPasswordLength: 8
	},
	socialProviders: googleConfigured
		? {
				google: {
					clientId: env.GOOGLE_CLIENT_ID as string,
					clientSecret: env.GOOGLE_CLIENT_SECRET as string
				}
			}
		: {},
	session: {
		expiresIn: 60 * 60 * 24 * 30,
		updateAge: 60 * 60 * 24
	},
	advanced: {
		database: { generateId: 'uuid' }
	},
	plugins: [
		// Must be last: handles Set-Cookie from server actions.
		sveltekitCookies(getRequestEvent)
	]
});

export const isGoogleAuthEnabled = googleConfigured;
