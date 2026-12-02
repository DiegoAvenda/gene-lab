import { isGoogleAuthEnabled } from '$lib/server/auth/auth';
import { getOrCreateProgress } from '$lib/server/services/progress-service';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const googleEnabled = isGoogleAuthEnabled;
	if (!locals.user) {
		return { user: null, progress: null, googleEnabled, persistence: 'guest' as const };
	}

	const user = {
		id: locals.user.id,
		name: locals.user.name,
		email: locals.user.email,
		image: locals.user.image ?? null
	};

	try {
		const progress = await getOrCreateProgress(locals.user.id);
		return { user, progress, googleEnabled, persistence: 'connected' as const };
	} catch (error) {
		console.error('[genome-forge] Could not load account progress', error);
		return { user, progress: null, googleEnabled, persistence: 'unavailable' as const };
	}
};
