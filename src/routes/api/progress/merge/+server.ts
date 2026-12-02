import { json } from '@sveltejs/kit';
import { mergeGuestProgress } from '$lib/server/services/progress-service';
import { mergeProgressRequestSchema } from '$lib/shared/schemas/progress';

export async function POST({ locals, request }) {
	if (!locals.user) {
		return json({ error: 'Authentication required.' }, { status: 401 });
	}
	let payload: unknown;
	try {
		payload = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body.' }, { status: 400 });
	}
	const parsed = mergeProgressRequestSchema.safeParse(payload);
	if (!parsed.success) {
		return json(
			{
				error: 'Invalid progress payload.',
				issues: parsed.error.issues.map((issue) => issue.message)
			},
			{ status: 400 }
		);
	}
	try {
		const progress = await mergeGuestProgress(locals.user.id, parsed.data.progress);
		return json({ progress });
	} catch (error) {
		console.error('[genome-forge] POST /api/progress/merge failed', error);
		return json({ error: 'Guest progress could not be merged.' }, { status: 503 });
	}
}
