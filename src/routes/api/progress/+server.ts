import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { gameProgressSchema, lessonIdSchema } from '$lib/shared/schemas/progress';
import { persistProgress } from '$lib/server/services/progress-service';

const bodySchema = z
	.object({
		progress: gameProgressSchema,
		attempt: z
			.object({
				lessonId: lessonIdSchema,
				durationMs: z.number().int().min(0).max(86_400_000).optional()
			})
			.optional()
	})
	.strict();

export async function GET({ locals }) {
	if (!locals.user) {
		return json({ error: 'Authentication required.' }, { status: 401 });
	}
	try {
		const { getOrCreateProgress } = await import('$lib/server/services/progress-service');
		const progress = await getOrCreateProgress(locals.user.id);
		return json({ progress });
	} catch (error) {
		console.error('[genome-forge] GET /api/progress failed', error);
		return json({ error: 'Progress storage is temporarily unavailable.' }, { status: 503 });
	}
}

export async function PUT({ locals, request }) {
	if (!locals.user) {
		return json({ error: 'Authentication required.' }, { status: 401 });
	}
	let payload: unknown;
	try {
		payload = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body.' }, { status: 400 });
	}
	const parsed = bodySchema.safeParse(payload);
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
		const progress = await persistProgress(locals.user.id, parsed.data.progress, {
			attemptLessonId: parsed.data.attempt?.lessonId,
			durationMs: parsed.data.attempt?.durationMs
		});
		return json({ progress });
	} catch (error) {
		console.error('[genome-forge] PUT /api/progress failed', error);
		return json({ error: 'Progress could not be saved.' }, { status: 503 });
	}
}
