import type { RequestHandler } from './$types';
import { LESSONS } from '$lib/game-engine/missions/protein-foundry';

const STATIC_PATHS = ['/', '/app', '/encyclopedia', '/auth/sign-in', '/auth/sign-up'];

export const GET: RequestHandler = ({ url }) => {
	const paths = [...STATIC_PATHS, ...LESSONS.map((lesson) => `/laboratory/${lesson.id}`)];

	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
	.map(
		(path) => `	<url>
		<loc>${new URL(path, url.origin).toString()}</loc>
		<changefreq>${path === '/' ? 'weekly' : 'monthly'}</changefreq>
	</url>`
	)
	.join('\n')}
</urlset>`;

	return new Response(body, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
