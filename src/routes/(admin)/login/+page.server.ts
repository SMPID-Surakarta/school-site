import { fail, isRedirect, redirect } from '@sveltejs/kit';
import { AuthError, CredentialsSignin } from '@auth/sveltekit';
import { message, superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';
import { getAuthErrorMessage, sanitizeRedirectTo } from '$lib/auth/errors';
import { loginSchema } from '$lib/server/validators/auth';
import { signIn as authSignIn } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth();
	if (session?.user) redirect(303, '/admin');

	return {
		form: await superValidate(zod4(loginSchema))
	};
};

export const actions: Actions = {
	default: async (event) => {
		const form = await superValidate(event.request, zod4(loginSchema));
		if (!form.valid) return fail(400, { form });

		const redirectTo = sanitizeRedirectTo(event.url.searchParams.get('redirectTo'));

		// Hand the validated credentials to Auth.js. In @auth/sveltekit, server-side
		// signIn uses `raw` mode: it throws a SvelteKit Redirect on success, or throws
		// CredentialsSignin / AuthError on failure.
		const headers = new Headers(event.request.headers);
		headers.set('content-type', 'application/x-www-form-urlencoded');
		headers.delete('content-length');

		const body = new URLSearchParams({
			providerId: 'credentials',
			email: form.data.email,
			password: form.data.password,
			redirectTo
		});

		const request = new Request(event.request.url, { method: 'POST', headers, body });

		try {
			await authSignIn({ ...event, request });
		} catch (err) {
			if (isRedirect(err)) throw err;

			// Never echo back the failed password in form state.
			form.data.password = '';

			if (err instanceof CredentialsSignin) {
				return message(form, getAuthErrorMessage('CredentialsSignin')!, { status: 401 });
			}

			if (err instanceof AuthError) {
				const isClientAuthError = err.type === 'AccessDenied' || err.type === 'MissingCSRF';
				if (!isClientAuthError) {
					console.error('[auth/login]', err);
				}
				return message(form, getAuthErrorMessage(err.type)!, {
					status: isClientAuthError ? 403 : 500
				});
			}

			console.error('[auth/login] Unexpected error:', err);
			return message(form, 'Terjadi kesalahan pada server saat masuk. Silakan coba lagi.', {
				status: 500
			});
		}

		return { form };
	}
};
