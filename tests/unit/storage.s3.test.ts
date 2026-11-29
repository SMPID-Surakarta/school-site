import { describe, it, expect, vi, beforeEach } from 'vitest';

const sendMock = vi.fn();

vi.mock('@aws-sdk/client-s3', () => {
	class S3Client {
		send = sendMock;
	}
	class PutObjectCommand {
		input: unknown;
		constructor(input: unknown) {
			this.input = input;
		}
	}
	class GetObjectCommand {
		input: unknown;
		constructor(input: unknown) {
			this.input = input;
		}
	}
	class DeleteObjectCommand {
		input: unknown;
		constructor(input: unknown) {
			this.input = input;
		}
	}
	return { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand };
});

const mockEnv = vi.hoisted(() => ({
	S3_ENDPOINT: 'https://s3.example.test',
	S3_REGION: 'garage',
	S3_BUCKET: 'websmk',
	S3_ACCESS_KEY_ID: 'key-id',
	S3_SECRET_ACCESS_KEY: 'secret-key',
	S3_FORCE_PATH_STYLE: true,
	S3_PUBLIC_URL: undefined as string | undefined,
	S3_KEY_PREFIX: ''
}));

vi.mock('$lib/server/env', () => ({
	env: mockEnv
}));

import * as s3 from '$lib/server/storage/s3';

beforeEach(() => {
	vi.resetAllMocks();
	mockEnv.S3_PUBLIC_URL = undefined;
	mockEnv.S3_KEY_PREFIX = '';
});

describe('storage/s3', () => {
	it('reports S3 as configured when required env vars are present', () => {
		expect(s3.isS3Configured).toBe(true);
	});

	it('uploads an object with contentType and returns /uploads/<key>', async () => {
		sendMock.mockResolvedValue({});
		const url = await s3.putObject('images/test.webp', Buffer.from('abc'), 'image/webp');
		expect(url).toBe('/uploads/images/test.webp');
		expect(sendMock).toHaveBeenCalledOnce();
		const [cmd] = sendMock.mock.calls[0];
		expect(cmd.input).toMatchObject({
			Bucket: 'websmk',
			Key: 'images/test.webp',
			ContentType: 'image/webp'
		});
	});

	it('reads an object and returns a Buffer', async () => {
		sendMock.mockResolvedValue({
			Body: {
				transformToByteArray: async () => new Uint8Array([1, 2, 3])
			}
		});
		const buf = await s3.readObject('images/test.webp');
		expect(buf).toEqual(Buffer.from([1, 2, 3]));
	});

	it('returns null when S3 reports NoSuchKey', async () => {
		sendMock.mockRejectedValue({ name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } });
		expect(await s3.readObject('images/missing.webp')).toBeNull();
	});

	it('ignores NoSuchKey on deleteObject', async () => {
		sendMock.mockRejectedValue({ name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } });
		await expect(s3.deleteObject('images/missing.webp')).resolves.toBeUndefined();
	});

	it('applies S3_KEY_PREFIX and S3_PUBLIC_URL to object key and returned URL', async () => {
		mockEnv.S3_PUBLIC_URL = 'https://s3.mediastream.my.id/';
		mockEnv.S3_KEY_PREFIX = 'uploads';
		sendMock.mockResolvedValue({});

		const url = await s3.putObject('images/test.avif', Buffer.from('abc'), 'image/avif');
		expect(url).toBe('https://s3.mediastream.my.id/uploads/images/test.avif');
		const [cmd] = sendMock.mock.calls[0];
		expect(cmd.input).toMatchObject({
			Bucket: 'websmk',
			Key: 'uploads/images/test.avif'
		});
	});

	it('wraps unexpected putObject errors in AppError.internal', async () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		sendMock.mockRejectedValue(new Error('503 Service Unavailable'));
		await expect(
			s3.putObject('images/x.webp', Buffer.from('x'), 'image/webp')
		).rejects.toMatchObject({
			code: 'INTERNAL',
			status: 500
		});
		consoleSpy.mockRestore();
	});
});
