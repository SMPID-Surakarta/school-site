import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isRedirect, redirect } from '@sveltejs/kit';
import { AuthError, CredentialsSignin } from '@auth/sveltekit';

vi.mock('$lib/server/auth', () => ({
	signIn: vi.fn()
}));

import { signIn as authSignIn } from '$lib/server/auth';
import { actions } from '../../src/routes/(admin)/login/+page.server';
import {
	DEFAULT_AUTH_ERROR_MESSAGE,
	getAuthErrorMessage,
	sanitizeRedirectTo
} from '$lib/auth/errors';

function makeLoginEvent(fields: Record<string, string>, query = '') {
	const body = new URLSearchParams(fields);
	const url = new URL(`http://localhost/login${query}`);
	const request = new Request(url.toString(), {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body
	});
	return { request, url } as unknown as Parameters<NonNullable<typeof actions.default>>[0];
}

beforeEach(() => {
	vi.resetAllMocks();
});

describe('auth error helpers', () => {
	it('maps known Auth.js error codes to Indonesian messages', () => {
		expect(getAuthErrorMessage('CredentialsSignin')).toBe('Email atau password salah.');
		expect(getAuthErrorMessage('AccessDenied')).toContain('Akses ditolak');
		expect(getAuthErrorMessage('SessionRequired')).toContain('Sesi Anda telah berakhir');
		expect(getAuthErrorMessage('MissingCSRF')).toContain('Sesi formulir tidak valid');
		expect(getAuthErrorMessage('Configuration')).toContain('konfigurasi');
		expect(getAuthErrorMessage('CallbackRouteError')).toContain('kesalahan pada server');
	});

	it('falls back to default message for unknown codes and returns null when empty', () => {
		expect(getAuthErrorMessage('SomeUnknownCode')).toBe(DEFAULT_AUTH_ERROR_MESSAGE);
		expect(getAuthErrorMessage(null)).toBeNull();
		expect(getAuthErrorMessage(undefined)).toBeNull();
		expect(getAuthErrorMessage('')).toBeNull();
	});

	it('sanitizes redirectTo to prevent open redirects', () => {
		expect(sanitizeRedirectTo('/admin/posts')).toBe('/admin/posts');
		expect(sanitizeRedirectTo('/admin/posts?page=2')).toBe('/admin/posts?page=2');
		expect(sanitizeRedirectTo('https://evil.example/phish')).toBe('/admin');
		expect(sanitizeRedirectTo('//evil.example/phish')).toBe('/admin');
		expect(sanitizeRedirectTo('/\\evil.example')).toBe('/admin');
		expect(sanitizeRedirectTo(null)).toBe('/admin');
	});
});

describe('login form action error handling', () => {
	it('returns 400 with validation errors when fields are empty or invalid', async () => {
		const res = await actions.default!(makeLoginEvent({ email: 'bukan-email', password: '' }));
		expect(authSignIn).not.toHaveBeenCalled();
		expect(res).toMatchObject({ status: 400 });
		const data = (res as { data: { form: { valid: boolean; errors: Record<string, string[]> } } })
			.data;
		expect(data.form.valid).toBe(false);
		expect(data.form.errors.email).toContain('Format email tidak valid');
		expect(data.form.errors.password).toContain('Password wajib diisi');
	});

	it('returns 401 with friendly message and clears password on CredentialsSignin', async () => {
		vi.mocked(authSignIn).mockRejectedValue(new CredentialsSignin());

		const res = await actions.default!(
			makeLoginEvent({ email: 'admin@sekolah.test', password: 'wrong-password' })
		);

		expect(res).toMatchObject({ status: 401 });
		const data = (
			res as { data: { form: { message: string; data: { email: string; password: string } } } }
		).data;
		expect(data.form.message).toBe('Email atau password salah.');
		expect(data.form.data.email).toBe('admin@sekolah.test');
		expect(data.form.data.password).toBe('');
	});

	it('returns 403 on AccessDenied AuthError', async () => {
		const err = new AuthError('Access denied');
		err.type = 'AccessDenied';
		vi.mocked(authSignIn).mockRejectedValue(err);

		const res = await actions.default!(
			makeLoginEvent({ email: 'admin@sekolah.test', password: 'secret' })
		);

		expect(res).toMatchObject({ status: 403 });
		const data = (res as { data: { form: { message: string } } }).data;
		expect(data.form.message).toContain('Akses ditolak');
	});

	it('returns 500 with friendly message on unexpected server/DB error', async () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.mocked(authSignIn).mockRejectedValue(new Error('ECONNREFUSED'));

		const res = await actions.default!(
			makeLoginEvent({ email: 'admin@sekolah.test', password: 'secret' })
		);

		expect(res).toMatchObject({ status: 500 });
		const data = (res as { data: { form: { message: string; data: { password: string } } } }).data;
		expect(data.form.message).toBe('Terjadi kesalahan pada server saat masuk. Silakan coba lagi.');
		expect(data.form.data.password).toBe('');
		consoleSpy.mockRestore();
	});

	it('rethrows SvelteKit redirect on successful login and sanitizes redirectTo', async () => {
		vi.mocked(authSignIn).mockImplementation(async (ev) => {
			const formData = await ev.request.formData();
			expect(formData.get('redirectTo')).toBe('/admin');
			redirect(302, '/admin');
		});

		let caught: unknown;
		try {
			await actions.default!(
				makeLoginEvent(
					{ email: 'admin@sekolah.test', password: 'correct-password' },
					'?redirectTo=https://evil.example'
				)
			);
		} catch (err) {
			caught = err;
		}

		expect(isRedirect(caught)).toBe(true);
	});
});
