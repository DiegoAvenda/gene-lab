import { building } from '$app/environment';
import { auth } from '$lib/server/auth/auth';
import { svelteKitHandler } from 'better-auth/svelte-kit';

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	// Never let an auth/database outage take down the guest laboratory.
	try {
		const session = await auth.api.getSession({ headers: event.request.headers });
		if (session) {
			event.locals.session = session.session;
			event.locals.user = session.user;
		}
	} catch (error) {
		console.error('[genome-forge] auth session lookup failed', error);
	}

	return svelteKitHandler({ event, resolve, auth, building });
}
