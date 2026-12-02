import { redirect } from '@sveltejs/kit';
import { isGoogleAuthEnabled } from '$lib/server/auth/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(302, '/app');
	const requested = url.searchParams.get('next') ?? '/app';
	const next = requested.startsWith('/') && !requested.startsWith('//') ? requested : '/app';
	return { googleEnabled: isGoogleAuthEnabled, next };
};
