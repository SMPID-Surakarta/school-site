const AUTH_ERROR_MESSAGES: Record<string, string> = {
	CredentialsSignin: 'Email atau password salah.',
	AccessDenied: 'Akses ditolak. Akun Anda tidak memiliki izin untuk masuk.',
	SessionRequired: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
	MissingCSRF: 'Sesi formulir tidak valid. Muat ulang halaman lalu coba lagi.',
	Configuration: 'Terjadi kesalahan konfigurasi autentikasi. Hubungi administrator.',
	CallbackRouteError: 'Terjadi kesalahan pada server saat masuk. Silakan coba lagi.'
};

export const DEFAULT_AUTH_ERROR_MESSAGE = 'Gagal masuk. Silakan coba lagi.';

/** Map an Auth.js error code to a user-facing Indonesian message. */
export function getAuthErrorMessage(code: string | null | undefined): string | null {
	if (!code) return null;
	return AUTH_ERROR_MESSAGES[code] ?? DEFAULT_AUTH_ERROR_MESSAGE;
}

/**
 * Prevent open redirects by allowing only relative internal paths
 * (must start with a single `/` and must not contain backslashes).
 */
export function sanitizeRedirectTo(raw: string | null | undefined, fallback = '/admin'): string {
	if (!raw) return fallback;
	if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
		return fallback;
	}
	return raw;
}
