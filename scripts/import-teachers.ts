import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createServer } from 'vite';
import { z } from 'zod';
import type { Media, Teacher } from '../src/lib/db/schema';
import { createTeacherSchema } from '../src/lib/server/validators/teachers';

const SOURCE_URL =
	'https://ypid.or.id/guru-dan-staff/guru-staf-paud-terpadu-islam-diponegoro-surakarta/';

const sourceTeacherSchema = createTeacherSchema.pick({ name: true, position: true }).extend({
	photoUrl: z.url().refine((value) => {
		const url = new URL(value);
		return (
			url.origin === new URL(SOURCE_URL).origin && url.pathname.startsWith('/wp-content/uploads/')
		);
	}, 'Foto harus berasal dari uploads situs sumber')
});

type SourceTeacher = z.infer<typeof sourceTeacherSchema>;

function nameKey(name: string): string {
	return name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');
}

async function scrapeTeachers(): Promise<SourceTeacher[]> {
	const response = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(60_000) });
	if (!response.ok) throw new Error(`Sumber gagal diakses: HTTP ${response.status}`);
	const html = await response.text();
	const browser = await chromium.launch({ headless: true });
	try {
		const context = await browser.newContext({ javaScriptEnabled: false });
		await context.route('**/*', (route) => route.abort());
		const page = await context.newPage();
		const extracted = await page.evaluate((sourceHtml) => {
			const document = new DOMParser().parseFromString(sourceHtml, 'text/html');
			const clean = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').trim() ?? '';
			return {
				titles: Array.from(document.querySelectorAll('h1'), (heading) =>
					clean(heading.textContent)
				),
				teachers: Array.from(document.querySelectorAll('.wpsm_team_2_member_wrapper'), (card) => ({
					name: clean(card.querySelector('h3')?.textContent),
					position: clean(card.querySelector('.wpsm_team_2_b_desig')?.textContent),
					photoUrl: card.querySelector('img')?.getAttribute('src') ?? ''
				}))
			};
		}, html);
		if (!extracted.titles.includes('Guru & Staf SMP Islam Diponegoro Surakarta')) {
			throw new Error('Judul halaman sumber berubah; periksa sumber sebelum mengimpor.');
		}
		const unique = new Map<string, SourceTeacher>();
		for (const raw of extracted.teachers) {
			const teacher = sourceTeacherSchema.parse(raw);
			const key = nameKey(teacher.name);
			const existing = unique.get(key);
			if (
				existing &&
				(existing.position !== teacher.position || existing.photoUrl !== teacher.photoUrl)
			) {
				throw new Error(`Kartu duplikat tidak konsisten: ${teacher.name}`);
			}
			unique.set(key, teacher);
		}
		if (!unique.size) throw new Error('Tidak ada kartu guru; struktur sumber mungkin berubah.');
		console.log(`Sumber: ${SOURCE_URL}`);
		console.log(`Kartu: ${extracted.teachers.length}; guru/staf unik: ${unique.size}`);
		return [...unique.values()];
	} finally {
		await browser.close();
	}
}

async function main() {
	const args = process.argv.slice(2);
	if (args.some((arg) => !['--dry-run', '--write', '--verify'].includes(arg)) || args.length > 1) {
		throw new Error('Gunakan: bun run scripts/import-teachers.ts [--dry-run|--write|--verify]');
	}
	const teachers = await scrapeTeachers();
	console.table(teachers.map(({ name, position }) => ({ name, position })));
	console.log(
		`Foto: ${teachers.length}; tanpa jabatan: ${teachers.filter((teacher) => !teacher.position).length}`
	);
	const server = await createServer({
		server: { middlewareMode: true, watch: null },
		appType: 'custom'
	});
	try {
		const teachersService = (await server.ssrLoadModule(
			'/src/lib/server/services/teachers.service.ts'
		)) as typeof import('../src/lib/server/services/teachers.service');
		const mediaService = (await server.ssrLoadModule(
			'/src/lib/server/services/media.service.ts'
		)) as typeof import('../src/lib/server/services/media.service');
		const usersRepo = (await server.ssrLoadModule(
			'/src/lib/server/repositories/users.repository.ts'
		)) as typeof import('../src/lib/server/repositories/users.repository');
		const storage = (await server.ssrLoadModule(
			'/src/lib/server/storage/index.ts'
		)) as typeof import('../src/lib/server/storage');
		const admin = (await usersRepo.listAll()).find(
			(user) => user.isActive && user.role === 'ADMIN'
		);
		if (!admin) throw new Error('Diperlukan akun ADMIN aktif untuk impor.');
		const actor = { id: admin.id, role: admin.role };
		const existingTeachers = await teachersService.listTeachers(actor);
		const existingMedia = await mediaService.listMedia(actor, { limit: 100_000 });
		const byName = new Map<string, Teacher>();
		for (const teacher of existingTeachers) {
			const key = nameKey(teacher.name);
			if (byName.has(key) && teachers.some((source) => nameKey(source.name) === key)) {
				throw new Error(`Nama ganda di database; selesaikan secara manual: ${teacher.name}`);
			}
			byName.set(key, teacher);
		}
		const byOriginalName = new Map(existingMedia.map((item) => [item.originalName, item]));
		const sourceNames = new Set(teachers.map((teacher) => nameKey(teacher.name)));
		const untouched = existingTeachers.filter((teacher) => !sourceNames.has(nameKey(teacher.name)));
		const newCount = teachers.filter((teacher) => !byName.has(nameKey(teacher.name))).length;
		console.log(
			`Database: ${existingTeachers.length}; baru: ${newCount}; cocok: ${teachers.length - newCount}; tidak disentuh: ${untouched.length}`
		);
		if (!args.includes('--write') && !args.includes('--verify')) {
			console.log('Pratinjau selesai. Database belum diubah. Tambahkan --write untuk mengimpor.');
			return;
		}
		let created = 0;
		let updated = 0;
		let skipped = 0;
		let uploaded = 0;
		for (const source of teachers) {
			const existing = byName.get(nameKey(source.name));
			const sourceId = createHash('sha256').update(source.photoUrl).digest('hex').slice(0, 20);
			const originalName = `ypid-guru-${sourceId}.jpg`;
			let photo = byOriginalName.get(originalName);
			let newPhoto: Media | undefined;
			if (photo && !(await storage.getObject(photo.r2Key))) photo = undefined;
			if (!photo) {
				if (args.includes('--verify'))
					throw new Error(`Foto lokal tidak ditemukan: ${source.name}`);
				const response = await fetch(source.photoUrl, { signal: AbortSignal.timeout(60_000) });
				if (!response.ok) throw new Error(`Foto ${source.name}: HTTP ${response.status}`);
				const blob = await response.blob();
				photo = await mediaService.uploadImage(
					actor,
					new File([blob], originalName, { type: blob.type }),
					source.name
				);
				newPhoto = photo;
				byOriginalName.set(originalName, photo);
				uploaded += 1;
			}
			try {
				const input = createTeacherSchema.parse({
					name: source.name,
					slug: existing?.slug,
					position: source.position || existing?.position || '',
					subject: source.position?.startsWith('Guru ')
						? source.position.slice('Guru '.length)
						: existing?.subject || '',
					nipNuptk: existing?.nipNuptk || '',
					bio: existing?.bio || '',
					photoMediaId: photo.id,
					isActive: existing?.isActive ?? true
				});
				const unchanged =
					existing &&
					existing.name === input.name &&
					(existing.position ?? '') === input.position &&
					(existing.subject ?? '') === input.subject &&
					existing.photoMediaId === input.photoMediaId;
				if (args.includes('--verify')) {
					if (!unchanged) throw new Error(`Data belum sesuai sumber: ${source.name}`);
					const object = await storage.getObject(photo.r2Key);
					if (!object) throw new Error(`File foto hilang: ${source.name}`);
					const metadata = await sharp(object.buffer).metadata();
					if (
						!photo.altText ||
						!photo.width ||
						!photo.height ||
						metadata.width !== photo.width ||
						metadata.height !== photo.height ||
						object.buffer.byteLength !== photo.size
					) {
						throw new Error(`Metadata foto tidak valid: ${source.name}`);
					}
					skipped += 1;
				} else if (unchanged) {
					skipped += 1;
				} else if (existing) {
					await teachersService.updateTeacher(actor, existing.id, input);
					updated += 1;
				} else {
					await teachersService.createTeacher(actor, input);
					created += 1;
				}
			} catch (error) {
				if (newPhoto) await mediaService.deleteMedia(actor, newPhoto.id);
				throw error;
			}
			console.log(`OK: ${source.name}`);
		}
		const finalTeachers = await teachersService.listTeachers(actor);
		for (const original of untouched) {
			const final = finalTeachers.find((teacher) => teacher.id === original.id);
			if (JSON.stringify(final) !== JSON.stringify(original)) {
				throw new Error(`Data di luar sumber berubah: ${original.name}`);
			}
		}
		console.log(
			`Selesai: dibuat ${created}, diperbarui ${updated}, tidak berubah ${skipped}, foto baru ${uploaded}. Total database: ${finalTeachers.length}.`
		);
	} finally {
		await server.close();
	}
}

main().then(
	() => process.exit(0),
	(error: unknown) => {
		console.error(error instanceof Error ? error.message : 'Impor gagal');
		process.exit(1);
	}
);
