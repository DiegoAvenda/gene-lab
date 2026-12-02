import { error } from '@sveltejs/kit';
import { getLesson, getLessonBySlug } from '$lib/game-engine/missions/protein-foundry';
import type { LessonId } from '$lib/game-engine/missions/types';

export function load({ params }: { params: { lesson: string } }) {
	const raw = params.lesson;
	const numeric = Number(raw);
	let lessonId: LessonId | undefined;

	if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 6) {
		lessonId = numeric as LessonId;
	} else {
		lessonId = getLessonBySlug(raw)?.id;
	}

	if (!lessonId) {
		error(404, 'That laboratory mission does not exist.');
	}

	try {
		return { lessonId, lesson: getLesson(lessonId) };
	} catch {
		error(404, 'That laboratory mission does not exist.');
	}
}
