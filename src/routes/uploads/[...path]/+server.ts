import { error } from '@sveltejs/kit';
import { isAppError } from '$lib/server/errors';
import { getObject } from '$lib/server/storage';
import type { RequestHandler } from './$types';

/**
 * Serves uploaded media from the active storage backend (S3-compatible or local disk).
 * Only keys that exist in the `media` table are served (no directory listing / traversal).
 * Keys are UUID-based, so responses are safe to cache immutably.
 */
export const GET: RequestHandler = async ({ params }) => {
	let object;
	try {
		object = await getObject(params.path);
	} catch (err) {
		if (isAppError(err)) throw error(err.status, err.message);
		throw error(500, 'Gagal memuat berkas');
	}
	if (!object) throw error(404, 'Berkas tidak ditemukan');

	return new Response(new Uint8Array(object.buffer), {
		headers: {
			'Content-Type': object.mime,
			'Content-Length': String(object.buffer.byteLength),
			'Cache-Control': 'public, max-age=31536000, immutable'
		}
	});
};
