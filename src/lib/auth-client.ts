import { createAuthClient } from 'better-auth/svelte';

export const authClient = createAuthClient({
	fetchOptions: {
		onError(context) {
			console.error('[genome-forge] auth request failed', context.error);
		}
	}
});
