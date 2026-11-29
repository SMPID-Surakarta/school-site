import { z } from 'zod';
import { env as privateEnv } from '$env/dynamic/private';

/**
 * Runtime validation of required private environment variables (PRD §7 Phase 1).
 * Import this module from server-only code; it throws early at startup if the
 * environment is misconfigured, instead of failing deep inside a request.
 */

const envSchema = z
	.object({
		// Database
		DATABASE_URL: z.string().url(),

		// Auth.js
		AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters'),

		// Local media storage directory (relative to the process cwd, or absolute).
		UPLOAD_DIR: z.preprocess(
			(v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
			z.string().min(1).default('uploads')
		),

		// S3-compatible object storage (optional; falls back to local disk when unset).
		S3_ENDPOINT: z.preprocess(
			(v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
			z.string().url().optional()
		),
		S3_REGION: z.preprocess(
			(v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
			z.string().min(1).default('auto')
		),
		S3_BUCKET: z.string().trim().default(''),
		S3_ACCESS_KEY_ID: z.string().trim().default(''),
		S3_SECRET_ACCESS_KEY: z.string().trim().default(''),
		S3_FORCE_PATH_STYLE: z.preprocess(
			(v) => (typeof v === 'string' ? v.trim().toLowerCase() === 'true' || v.trim() === '1' : v),
			z.boolean().default(false)
		),
		S3_PUBLIC_URL: z.preprocess(
			(v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
			z.string().url().optional()
		),
		S3_KEY_PREFIX: z.preprocess(
			(v) => (typeof v === 'string' ? v.trim().replace(/^\/+|\/+$/g, '') : ''),
			z.string().default('')
		),

		// Runtime
		NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

		// WhatsApp gateway. Forwarding is disabled when these are empty.
		WA_API_KEY: z.string().default(''),
		WA_SENDER: z.string().default(''),
		WA_RECIPIENT: z.string().default('')
	})
	.superRefine((data, ctx) => {
		const requiredS3 = [
			['S3_ENDPOINT', data.S3_ENDPOINT],
			['S3_BUCKET', data.S3_BUCKET],
			['S3_ACCESS_KEY_ID', data.S3_ACCESS_KEY_ID],
			['S3_SECRET_ACCESS_KEY', data.S3_SECRET_ACCESS_KEY]
		] as const;
		const providedCount = requiredS3.filter(([, value]) => Boolean(value)).length;
		if (providedCount > 0 && providedCount < requiredS3.length) {
			for (const [key, value] of requiredS3) {
				if (!value) {
					ctx.addIssue({
						code: 'custom',
						path: [key],
						message: `${key} wajib diisi ketika S3 storage diaktifkan`
					});
				}
			}
		}
	});

const parsed = envSchema.safeParse(privateEnv);

if (!parsed.success) {
	const issues = parsed.error.issues
		.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
		.join('\n');
	throw new Error(`Invalid environment variables:\n${issues}`);
}

export const env = parsed.data;
