import { randomUUID } from 'node:crypto';
import type { Media } from '$lib/db/schema';
import { AppError } from '$lib/server/errors';
import * as mediaRepo from '$lib/server/repositories/media.repository';
import {
	MAX_FILE_BYTES,
	MAX_IMAGE_BYTES,
	isAllowedFileMime,
	isAllowedImageMime
} from '$lib/server/validators/media';
import { processImage } from './images';
import * as local from './local';
import * as s3 from './s3';

/**
 * Storage facade. All media create/delete flows go through here so that object storage
 * (S3-compatible when configured, local disk fallback otherwise) and the `media` table
 * stay in sync. Never touch the storage backend directly elsewhere.
 */

/** Active storage backend is always available (S3 when configured, else local disk). */
export const isStorageConfigured: boolean = true;

/** Whether uploads are stored in S3-compatible object storage. */
export const isS3Enabled: boolean = s3.isS3Configured;

export type UploadOptions = {
	altText?: string | null;
	uploadedBy?: string | null;
};

/** Validate + resize/compress to WebP/AVIF (smaller wins) + upload + persist a `media` row. */
export async function uploadImage(file: File, options: UploadOptions = {}): Promise<Media> {
	if (file.size === 0) throw AppError.validation('Empty file');
	if (file.size > MAX_IMAGE_BYTES) throw AppError.validation('Image exceeds maximum size (8 MB)');
	if (!isAllowedImageMime(file.type)) {
		throw AppError.validation(`Unsupported image type: ${file.type || 'unknown'}`);
	}

	const source = Buffer.from(await file.arrayBuffer());
	const processed = await processImage(source);

	const key = `images/${randomUUID()}.${processed.ext}`;
	const url = s3.isS3Configured
		? await s3.putObject(key, processed.buffer, processed.mime)
		: await local.putObject(key, processed.buffer);

	return mediaRepo.create({
		filename: key.split('/').pop() ?? key,
		originalName: file.name,
		mime: processed.mime,
		size: processed.buffer.byteLength,
		r2Key: key,
		url,
		altText: options.altText ?? null,
		width: processed.width,
		height: processed.height,
		uploadedBy: options.uploadedBy ?? null
	});
}

/** Validate + store a document as-is (no image processing) + persist a `media` row. */
export async function uploadFile(file: File, options: UploadOptions = {}): Promise<Media> {
	if (file.size === 0) throw AppError.validation('Empty file');
	if (file.size > MAX_FILE_BYTES) throw AppError.validation('File exceeds maximum size (25 MB)');
	if (!isAllowedFileMime(file.type)) {
		throw AppError.validation(`Unsupported file type: ${file.type || 'unknown'}`);
	}

	const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
	const key = `files/${randomUUID()}-${safeName}`;
	const buffer = Buffer.from(await file.arrayBuffer());
	const url = s3.isS3Configured
		? await s3.putObject(key, buffer, file.type)
		: await local.putObject(key, buffer);

	return mediaRepo.create({
		filename: safeName,
		originalName: file.name,
		mime: file.type,
		size: buffer.byteLength,
		r2Key: key,
		url,
		altText: options.altText ?? null,
		width: null,
		height: null,
		uploadedBy: options.uploadedBy ?? null
	});
}

/** Delete the stored file and the `media` row together (explicit: no orphans). */
export async function deleteMedia(id: string): Promise<void> {
	const item = await mediaRepo.getById(id);
	if (!item) throw AppError.notFound('Media not found');

	if (s3.isS3Configured) {
		await s3.deleteObject(item.r2Key);
	}
	await local.deleteObject(item.r2Key);
	await mediaRepo.remove(id);
}

/** Read a stored object (with its mime) for the public serving route. */
export async function getObject(key: string): Promise<{ buffer: Buffer; mime: string } | null> {
	const item = await mediaRepo.getByKey(key);
	if (!item) return null;

	let buffer: Buffer | null;
	if (s3.isS3Configured) {
		try {
			buffer = (await s3.readObject(item.r2Key)) ?? (await local.readObject(item.r2Key));
		} catch (err) {
			// Fall back to local disk for pre-migration files if S3 is temporarily unavailable.
			buffer = await local.readObject(item.r2Key);
			if (!buffer) {
				console.error('[storage/s3] readObject failed:', err);
				throw AppError.internal('Gagal membaca berkas dari S3 storage');
			}
		}
	} else {
		buffer = await local.readObject(item.r2Key);
	}
	if (!buffer) return null;

	return { buffer, mime: item.mime };
}
