import { redirect } from '@sveltejs/kit';
import { getOrCreateProgress } from '$lib/server/services/progress-service';
import { loadAccountSnapshot } from '$lib/server/repositories/progress-repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(302, '/auth/sign-in?next=/account');

	const user = {
		id: locals.user.id,
		name: locals.user.name,
		email: locals.user.email,
		image: locals.user.image ?? null
	};

	try {
		const progress = await getOrCreateProgress(locals.user.id);
		const snapshot = await loadAccountSnapshot(locals.user.id, progress);
		return { user, snapshot, storageAvailable: true };
	} catch (error) {
		console.error('[genome-forge] Account snapshot unavailable', error);
		return { user, snapshot: null, storageAvailable: false };
	}
};
