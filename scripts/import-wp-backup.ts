/**
 * Migrasi backup WordPress lokal → tabel `posts`, `categories`, dan `achievements`.
 *
 * Sumber: dump SQL MariaDB (boleh gzip) + folder `wp-content/uploads` dari backup —
 * tidak perlu situs WP yang masih online.
 *
 * - MENGGANTI semua post & achievement lama (hard delete), lalu impor ulang dari backup.
 * - Hanya post_type='post' dengan status publish/draft yang diimpor (halaman WP berbasis
 *   Elementor dilewati — tidak bisa dikonversi ke HTML bersih).
 * - Kategori WP (selain Uncategorized) di-upsert ke tabel `categories`; post memakai
 *   kategori pertama yang bukan Uncategorized.
 * - Post berkategori "Prestasi" juga dimasukkan ke tabel `achievements`.
 * - Gambar (featured + dalam konten) dibaca dari folder uploads backup, dikompres ala
 *   Squoosh (WebP vs AVIF, pilih terkecil — paritas src/lib/server/storage/images.ts),
 *   disimpan ke UPLOAD_DIR + baris `media`; URL konten ditulis ulang ke /uploads/...
 *
 * Jalankan:
 *   bun run scripts/import-wp-backup.ts [path-dump.sql[.gz]] [path-wp-uploads]
 */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import postgres from 'postgres';
import sharp from 'sharp';
import { buildExcerpt, htmlToPlainText, sanitizePostHtml } from '../src/lib/server/html';

const DEFAULT_DUMP =
	'C:/Users/AHA/Desktop/Datum/backup_3/home/smpid/backups/databases/smpid/2026-01-21/smpid_1769008404.sql';
const DEFAULT_WP_UPLOADS =
	'C:/Users/AHA/Desktop/Datum/backup_3/home/smpid/htdocs/smpid.sch.id/wp-content/uploads';

const dumpPath = process.argv[2] ?? DEFAULT_DUMP;
const wpUploadsRoot = path.resolve(process.argv[3] ?? DEFAULT_WP_UPLOADS);

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
	console.error('DATABASE_URL is not set');
	process.exit(1);
}
const sql = postgres(dbUrl, { max: 1 });

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
const uploadRoot = path.resolve(UPLOAD_DIR);

// ── Parser dump MySQL/MariaDB ────────────────────────────────────────────────
type SqlValue = string | number | null;

/** Semua baris `INSERT INTO \`table\` VALUES (...),(...);` → array per baris. */
function parseInserts(sqlText: string, table: string): SqlValue[][] {
	const rows: SqlValue[][] = [];
	const re = new RegExp('INSERT INTO `' + table + '`[^(]*VALUES\\s*', 'g');
	let m: RegExpExecArray | null;
	while ((m = re.exec(sqlText))) {
		let i = m.index + m[0].length;
		while (i < sqlText.length) {
			while (sqlText[i] === ' ' || sqlText[i] === '\n' || sqlText[i] === ',') i++;
			if (sqlText[i] !== '(') break;
			i++;
			const row: SqlValue[] = [];
			let field = '';
			let isString = false;
			let inStr = false;
			let done = false;
			while (!done && i < sqlText.length) {
				const c = sqlText[i];
				if (inStr) {
					if (c === '\\') {
						const n = sqlText[i + 1];
						field += n === 'n' ? '\n' : n === 'r' ? '\r' : n === 't' ? '\t' : n === '0' ? '\0' : n;
						i += 2;
					} else if (c === "'") {
						if (sqlText[i + 1] === "'") {
							field += "'";
							i += 2;
						} else {
							inStr = false;
							i++;
						}
					} else {
						field += c;
						i++;
					}
					continue;
				}
				if (c === "'") {
					inStr = true;
					isString = true;
					i++;
					continue;
				}
				if (c === ',' || c === ')') {
					const t = field.trim();
					if (isString) row.push(field);
					else if (t === 'NULL') row.push(null);
					else row.push(Number.isNaN(Number(t)) ? t : Number(t));
					field = '';
					isString = false;
					if (c === ')') done = true;
					i++;
					continue;
				}
				field += c;
				i++;
			}
			rows.push(row);
		}
	}
	return rows;
}

// wp_posts: 0=ID 2=post_date 3=post_date_gmt 4=post_content 5=post_title 6=post_excerpt
//           7=post_status 11=post_name 15=post_modified_gmt 20=post_type
type WpPost = {
	id: number;
	status: string;
	slug: string;
	title: string;
	excerpt: string;
	content: string;
	publishedAt: Date | null;
	modifiedAt: Date | null;
	categories: { name: string; slug: string }[];
	featuredFile: string | null;
};

/** '2025-06-13 04:12:46' (GMT) → Date; nilai nol WP → null. */
function parseWpDate(value: SqlValue): Date | null {
	if (typeof value !== 'string' || value.startsWith('0000')) return null;
	const d = new Date(value.replace(' ', 'T') + 'Z');
	return Number.isNaN(d.getTime()) ? null : d;
}

function slugify(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 200);
}

function decodeEntities(text: string): string {
	return text
		.replace(/&amp;/gi, '&')
		.replace(/&nbsp;/gi, ' ')
		.replace(/&#8211;/g, '–')
		.replace(/&#8217;/g, '’');
}

// ── Impor gambar dari folder uploads backup ─────────────────────────────────
type StoredImage = { id: string; url: string; width: number; height: number };
const imageCache = new Map<string, StoredImage | null>();

/** URL/path WP → path relatif di dalam wp-content/uploads. */
function toUploadsRelative(src: string): string | null {
	const m = src.match(/\/wp-content\/uploads\/(.+)$/i);
	if (m) return decodeURIComponent(m[1]);
	return /^https?:/i.test(src) ? null : src.replace(/^\/+/, '');
}

/** Kandidat file lokal: resolusi penuh (tanpa -WxH) dulu, lalu apa adanya. */
function localCandidates(relPath: string): string[] {
	const full = relPath.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, '$1');
	return full !== relPath ? [full, relPath] : [relPath];
}

async function importImage(
	src: string,
	altText: string,
	uploadedBy: string | null
): Promise<StoredImage | null> {
	const relPath = toUploadsRelative(src);
	if (!relPath) {
		console.warn(`  ! bukan file uploads WP, dilewati: ${src}`);
		return null;
	}
	const cacheKey = localCandidates(relPath)[0];
	if (imageCache.has(cacheKey)) return imageCache.get(cacheKey) ?? null;

	// Idempoten antar-run: original_name = path relatif WP (basename bisa tabrakan).
	const [existing] = await sql`
		select id, url, width, height from media where original_name = ${cacheKey} limit 1`;
	if (existing) {
		const reused = existing as unknown as StoredImage;
		imageCache.set(cacheKey, reused);
		return reused;
	}

	let buffer: Buffer | null = null;
	for (const candidate of localCandidates(relPath)) {
		const filePath = path.join(wpUploadsRoot, ...candidate.split('/'));
		if (existsSync(filePath)) {
			buffer = await readFile(filePath);
			break;
		}
	}
	if (!buffer) {
		console.warn(`  ! file tidak ada di backup: ${relPath}`);
		imageCache.set(cacheKey, null);
		return null;
	}

	// Squoosh-style: WebP q80 vs AVIF q50, simpan yang lebih kecil (paritas images.ts).
	const pipeline = sharp(buffer, { failOn: 'error' })
		.rotate()
		.resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true });
	const [webp, avif] = await Promise.all([
		pipeline.clone().webp({ quality: 80 }).toBuffer({ resolveWithObject: true }),
		pipeline.clone().avif({ quality: 50 }).toBuffer({ resolveWithObject: true })
	]);
	const pick = avif.data.byteLength < webp.data.byteLength ? avif : webp;
	const ext = avif.data.byteLength < webp.data.byteLength ? 'avif' : 'webp';

	const key = `images/${randomUUID()}.${ext}`;
	const filePath = path.join(uploadRoot, ...key.split('/'));
	await mkdir(path.dirname(filePath), { recursive: true });
	await writeFile(filePath, pick.data);

	const [row] = await sql`
		insert into media (filename, original_name, mime, size, r2_key, url, alt_text, width, height, uploaded_by)
		values (${key.split('/').pop()!}, ${cacheKey}, ${`image/${ext}`}, ${pick.data.byteLength},
			${key}, ${`/uploads/${key}`}, ${altText}, ${pick.info.width}, ${pick.info.height}, ${uploadedBy})
		returning id, url, width, height`;
	const stored = row as unknown as StoredImage;
	imageCache.set(cacheKey, stored);
	console.log(`  ✓ foto: ${cacheKey} → ${stored.url} (${ext})`);
	return stored;
}

// ── Konversi konten Gutenberg → HTML bersih ──────────────────────────────────
async function convertContent(post: WpPost, uploadedBy: string | null): Promise<string> {
	// Komentar blok Gutenberg (<!-- wp:... -->) dibuang; isinya sudah HTML biasa.
	let content = post.content.replace(/<!--\s*\/?wp:[^>]*-->/g, '');
	if (!content.trim()) return '';

	// <img> → impor dari backup, tulis ulang dengan URL + dimensi lokal.
	const imgMatches = [...content.matchAll(/<img\b[^>]*?src="([^"]+)"[^>]*?\/?>(?:\s*<\/img>)?/gi)];
	for (const m of imgMatches) {
		const alt = /alt="([^"]+)"/.exec(m[0])?.[1] || post.title;
		const stored = await importImage(m[1], alt, uploadedBy);
		const replacement = stored
			? `<img src="${stored.url}" alt="${alt.replace(/"/g, '&quot;')}" width="${stored.width}" height="${stored.height}" />`
			: '';
		content = content.replace(m[0], replacement);
	}

	return sanitizePostHtml(content);
}

// ── Main ─────────────────────────────────────────────────────────────────────
try {
	let rawBytes = await readFile(dumpPath);
	if (rawBytes[0] === 0x1f && rawBytes[1] === 0x8b) rawBytes = gunzipSync(rawBytes);
	const dump = rawBytes.toString('utf8');
	console.log(`Dump: ${dumpPath} (${(dump.length / 1024 / 1024).toFixed(1)} MB teks)`);
	console.log(`Uploads WP: ${wpUploadsRoot}`);

	const allPosts = parseInserts(dump, 'wp_posts');
	const postmeta = parseInserts(dump, 'wp_postmeta');
	const terms = parseInserts(dump, 'wp_terms');
	const termTaxonomy = parseInserts(dump, 'wp_term_taxonomy');
	const termRels = parseInserts(dump, 'wp_term_relationships');

	// wp_postmeta: 0=meta_id 1=post_id 2=meta_key 3=meta_value
	const thumbIdByPost = new Map<number, number>();
	const attachedFileById = new Map<number, string>();
	for (const m of postmeta) {
		if (m[2] === '_thumbnail_id') thumbIdByPost.set(Number(m[1]), Number(m[3]));
		if (m[2] === '_wp_attached_file') attachedFileById.set(Number(m[1]), String(m[3]));
	}

	// wp_terms: 0=term_id 1=name 2=slug · wp_term_taxonomy: 0=tt_id 1=term_id 2=taxonomy
	const termById = new Map(terms.map((t) => [Number(t[0]), t]));
	const taxonomyByTtId = new Map(termTaxonomy.map((t) => [Number(t[0]), t]));
	const categoriesByPost = new Map<number, { name: string; slug: string }[]>();
	for (const r of termRels) {
		const tt = taxonomyByTtId.get(Number(r[1]));
		if (tt?.[2] !== 'category') continue;
		const term = termById.get(Number(tt[1]));
		if (!term || term[2] === 'uncategorized') continue;
		const list = categoriesByPost.get(Number(r[0])) ?? [];
		list.push({ name: decodeEntities(String(term[1])), slug: String(term[2]) });
		categoriesByPost.set(Number(r[0]), list);
	}

	const wpPosts: WpPost[] = allPosts
		.filter((r) => r[20] === 'post' && (r[7] === 'publish' || r[7] === 'draft'))
		.map((r) => ({
			id: Number(r[0]),
			status: String(r[7]),
			slug: String(r[11] ?? ''),
			title: decodeEntities(String(r[5] ?? '')).trim(),
			excerpt: String(r[6] ?? ''),
			content: String(r[4] ?? ''),
			publishedAt: parseWpDate(r[3]) ?? parseWpDate(r[2]),
			modifiedAt: parseWpDate(r[15]),
			categories: categoriesByPost.get(Number(r[0])) ?? [],
			featuredFile: attachedFileById.get(thumbIdByPost.get(Number(r[0])) ?? -1) ?? null
		}))
		.filter((p) => p.title)
		.sort((a, b) => (a.publishedAt?.getTime() ?? 0) - (b.publishedAt?.getTime() ?? 0));

	console.log(`Post ditemukan: ${wpPosts.length}`);

	const [admin] = await sql`select id from users where role = 'ADMIN' limit 1`;
	const authorId: string | null = admin?.id ?? null;

	// GANTI TOTAL: hapus post & achievement lama.
	const removedPosts = await sql`delete from posts returning id`;
	const removedAch = await sql`delete from achievements returning id`;
	console.log(`✓ ${removedPosts.length} post & ${removedAch.length} achievement lama dihapus`);

	const categoryIdBySlug = new Map<string, string>();
	async function resolveCategoryId(post: WpPost): Promise<string | null> {
		const cat = post.categories[0];
		if (!cat) return null;
		const cached = categoryIdBySlug.get(cat.slug);
		if (cached) return cached;
		const [row] = await sql`
			insert into categories (name, slug) values (${cat.name}, ${cat.slug})
			on conflict (slug) do update set name = excluded.name
			returning id`;
		categoryIdBySlug.set(cat.slug, row.id as string);
		return row.id as string;
	}

	const usedSlugs = new Set<string>();
	let imported = 0;
	let achievements = 0;

	for (const post of wpPosts) {
		console.log(`\n[${post.id}] ${post.title}`);

		const baseSlug = post.slug || slugify(post.title) || `post-${post.id}`;
		let slug = baseSlug;
		let n = 2;
		while (usedSlugs.has(slug)) slug = `${baseSlug}-${n++}`;
		usedSlugs.add(slug);

		const content = await convertContent(post, authorId);
		const excerpt = post.excerpt.trim() ? htmlToPlainText(post.excerpt) : buildExcerpt(content);

		const featured = post.featuredFile
			? await importImage(post.featuredFile, post.title, authorId)
			: null;

		const categoryId = await resolveCategoryId(post);
		const status = post.status === 'publish' ? 'PUBLISHED' : 'DRAFT';
		const createdAt = post.publishedAt ?? post.modifiedAt ?? new Date();

		await sql`
			insert into posts (title, slug, content, excerpt, thumbnail_media_id, author_id,
				category_id, status, published_at, created_at, updated_at)
			values (${post.title}, ${slug}, ${content}, ${excerpt || null}, ${featured?.id ?? null},
				${authorId}, ${categoryId}, ${status},
				${status === 'PUBLISHED' ? createdAt : null}, ${createdAt}, ${post.modifiedAt ?? createdAt})`;
		imported += 1;
		console.log(`  ✓ ${status} /berita/${slug}`);

		// Post kategori Prestasi → juga masuk tabel achievements.
		if (post.categories.some((c) => c.slug === 'prestasi')) {
			const rank = /juara\s*(\d+)/i.exec(post.title)?.[0] ?? null;
			await sql`
				insert into achievements (title, description, image_media_id, date, rank)
				values (${post.title}, ${excerpt || null}, ${featured?.id ?? null},
					${createdAt.toISOString().slice(0, 10)}, ${rank})`;
			achievements += 1;
			console.log(`  ✓ prestasi: ${post.title.slice(0, 60)}${rank ? ` (${rank})` : ''}`);
		}
	}

	console.log(
		`\nSelesai: ${imported} post, ${categoryIdBySlug.size} kategori, ${achievements} prestasi.`
	);
} finally {
	await sql.end();
}
