import {
	DeleteObjectCommand,
	GetObjectCommand,
	PutObjectCommand,
	S3Client
} from '@aws-sdk/client-s3';
import { env } from '$lib/server/env';
import { AppError } from '$lib/server/errors';

/**
 * S3-compatible object storage driver (Garage, MinIO, Cloudflare R2, AWS S3, etc.).
 * Only the storage facade (`src/lib/server/storage/index.ts`) should call this module.
 */

export const isS3Configured: boolean = Boolean(
	env.S3_ENDPOINT && env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
);

let client: S3Client | null = null;

function getClient(): S3Client {
	if (!isS3Configured || !env.S3_ENDPOINT) {
		throw AppError.internal('Konfigurasi S3 storage belum lengkap');
	}
	if (!client) {
		client = new S3Client({
			endpoint: env.S3_ENDPOINT,
			region: env.S3_REGION,
			forcePathStyle: env.S3_FORCE_PATH_STYLE,
			credentials: {
				accessKeyId: env.S3_ACCESS_KEY_ID,
				secretAccessKey: env.S3_SECRET_ACCESS_KEY
			},
			// Garage / R2 / some S3-compatible servers reject AWS SDK v3 default
			// automatic CRC32 chunked checksum headers.
			requestChecksumCalculation: 'WHEN_REQUIRED',
			responseChecksumValidation: 'WHEN_REQUIRED'
		});
	}
	return client;
}

function isNotFoundError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const candidate = err as {
		name?: string;
		Code?: string;
		$metadata?: { httpStatusCode?: number };
	};
	return (
		candidate.name === 'NoSuchKey' ||
		candidate.name === 'NotFound' ||
		candidate.Code === 'NoSuchKey' ||
		candidate.$metadata?.httpStatusCode === 404
	);
}

function objectKey(key: string): string {
	const prefix = env.S3_KEY_PREFIX?.replace(/^\/+|\/+$/g, '');
	return prefix ? `${prefix}/${key}` : key;
}

/** Uploads a buffer to S3 and returns the public URL for the object. */
export async function putObject(key: string, body: Buffer, contentType?: string): Promise<string> {
	try {
		await getClient().send(
			new PutObjectCommand({
				Bucket: env.S3_BUCKET,
				Key: objectKey(key),
				Body: body,
				ContentType: contentType ?? 'application/octet-stream',
				CacheControl: 'public, max-age=31536000, immutable'
			})
		);
	} catch (err) {
		console.error('[storage/s3] putObject failed:', err);
		throw AppError.internal('Gagal mengunggah berkas ke S3 storage');
	}
	return publicUrl(key);
}

/** Deletes an object from S3 (ignores missing keys). */
export async function deleteObject(key: string): Promise<void> {
	try {
		await getClient().send(
			new DeleteObjectCommand({
				Bucket: env.S3_BUCKET,
				Key: objectKey(key)
			})
		);
	} catch (err) {
		if (isNotFoundError(err)) return;
		console.error('[storage/s3] deleteObject failed:', err);
		throw AppError.internal('Gagal menghapus berkas dari S3 storage');
	}
}

/** Reads an object from S3; returns null when the key does not exist. */
export async function readObject(key: string): Promise<Buffer | null> {
	try {
		const res = await getClient().send(
			new GetObjectCommand({
				Bucket: env.S3_BUCKET,
				Key: objectKey(key)
			})
		);
		if (!res.Body) return null;
		const bytes = await res.Body.transformToByteArray();
		return Buffer.from(bytes);
	} catch (err) {
		if (isNotFoundError(err)) return null;
		throw err;
	}
}

export function publicUrl(key: string): string {
	if (env.S3_PUBLIC_URL) {
		return `${env.S3_PUBLIC_URL.replace(/\/+$/, '')}/${objectKey(key)}`;
	}
	return `/uploads/${key}`;
}
