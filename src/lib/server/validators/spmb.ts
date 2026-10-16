import { z } from 'zod';

const optionalText = (max: number, fallback = '') => z.string().trim().max(max).default(fallback);

const linkSchema = (fallback = '') =>
	z
		.string()
		.trim()
		.max(300)
		.refine(
			(value) =>
				value === '' ||
				value.startsWith('/') ||
				/^https?:\/\//i.test(value) ||
				/^whatsapp:\/\//i.test(value),
			'Gunakan path internal (/halaman) atau URL http(s)'
		)
		.default(fallback);

export const spmbAdvantageSchema = z.object({
	title: z.string().trim().min(1, 'Judul keunggulan wajib diisi').max(120),
	description: z.string().trim().min(1, 'Deskripsi keunggulan wajib diisi').max(400),
	items: z.array(z.string().trim().min(1).max(160)).max(6).default([])
});

export const spmbFaqSchema = z.object({
	question: z.string().trim().min(1, 'Pertanyaan wajib diisi').max(200),
	answer: z.string().trim().min(1, 'Jawaban wajib diisi').max(1500),
	linkText: optionalText(100),
	linkUrl: linkSchema('')
});

export const spmbContactSchema = z.object({
	name: z.string().trim().min(1, 'Nama kontak wajib diisi').max(80),
	whatsappUrl: linkSchema('https://wa.me/')
});

export const defaultSpmbAdvantages: z.infer<typeof spmbAdvantageSchema>[] = [
	{
		title: 'Pendidikan Islami',
		description:
			'Lingkungan belajar yang menumbuhkan kecerdasan, kemandirian, prestasi, dan akhlak mulia.',
		items: []
	},
	{
		title: 'Excellent School',
		description:
			'Pilihan program ISP, ASP, serta TILP untuk mengembangkan minat, bakat, dan keunggulan setiap siswa.',
		items: [
			'Infotech & Science Program (ISP)',
			'Academic Smart Program (ASP)',
			'Tahfidz & Islamic Learning Program (TILP)'
		]
	},
	{
		title: 'Lingkungan putra dan putri terpisah',
		description:
			'Suasana belajar yang nyaman, tertib, dan fokus, selaras dengan nilai-nilai Islami.',
		items: []
	},
	{
		title: 'Prestasi gemilang',
		description:
			'Siswa didorong untuk berprestasi dalam bidang akademik maupun non-akademik hingga tingkat regional dan nasional.',
		items: []
	}
];

export const defaultSpmbRequirements: string[] = [
	'Fotokopi akta kelahiran',
	'Fotokopi kartu keluarga',
	'Fotokopi KTP ayah dan ibu',
	'Fotokopi nilai rapor kelas 4, 5, dan 6 semester gasal',
	'Fotokopi piagam prestasi (jika ada)',
	'Pas foto 3 × 4 sebanyak 2 lembar',
	'Fotokopi SKL',
	'Fotokopi ijazah'
];

export const defaultSpmbFaqs: z.infer<typeof spmbFaqSchema>[] = [
	{
		question: 'Kapan pendaftaran SPMB dibuka?',
		answer:
			'Pendaftaran SPMB telah dibuka. Gelombang Istimewa berlangsung pada 1 Agustus sampai 31 Desember 2026.\nSelama periode ini, calon murid bisa memperoleh potongan biaya pendidikan Rp2.000.000.',
		linkText: '',
		linkUrl: ''
	},
	{
		question: 'Apakah tersedia beasiswa untuk siswa baru?',
		answer:
			'Calon murid dapat mengikuti seleksi beasiswa yang dibuka mulai September 2026, sesuai kriteria dan ketentuan sekolah.\nBidang beasiswa meliputi Tahfidz, akademik, basket, dan futsal.',
		linkText: 'Daftar seleksi beasiswa',
		linkUrl: 'https://forms.gle/vKKGvnkAbex6KHus6'
	},
	{
		question: 'Apa keuntungan mendaftar di Gelombang Istimewa?',
		answer:
			'Pendaftar pada 1 Agustus–31 Desember 2026 memperoleh potongan biaya pendidikan sebesar Rp2.000.000.',
		linkText: '',
		linkUrl: ''
	},
	{
		question: 'Bagaimana cara mendaftar?',
		answer:
			'Pendaftaran online: Isi formulir melalui laman PPDB YPI Diponegoro, periksa kembali data, lalu kirim pendaftaran.\nDatang langsung ke sekolah: Panitia SPMB di SMP Islam Diponegoro Surakarta siap membantu proses pendaftaran dan menjawab pertanyaan keluarga calon murid.',
		linkText: 'Buka laman pendaftaran',
		linkUrl: 'https://ppdb.ypid.or.id/'
	},
	{
		question: 'Berapa biaya masuk SMP Islam Diponegoro?',
		answer: 'Untuk rincian biaya terbaru, hubungi CP SPMB SMP Islam Diponegoro Surakarta.',
		linkText: 'Hubungi panitia',
		linkUrl: 'https://wa.me/6282136168120'
	}
];

export const defaultSpmbContacts: z.infer<typeof spmbContactSchema>[] = [
	{
		name: 'Bu Solikah',
		whatsappUrl: 'https://wa.me/6282136168120'
	},
	{
		name: 'Bu Mutri',
		whatsappUrl: 'https://wa.me/6289676913299'
	}
];

export const spmbSchema = z.object({
	eyebrow: optionalText(120, 'SPMB Tahun Ajaran 2026/2027'),
	title: z
		.string()
		.trim()
		.min(1, 'Judul halaman wajib diisi')
		.max(200)
		.default('SPMB SMP Islam Diponegoro Surakarta'),
	subtitle: optionalText(200, 'Langkah tepat memilih sekolah hebat.'),
	description: optionalText(
		500,
		'Temukan lingkungan belajar Islami, program unggulan, dan ruang untuk mengembangkan potensi ananda.'
	),
	primaryCtaText: optionalText(80, 'Daftar sekarang'),
	primaryCtaUrl: linkSchema('https://ppdb.ypid.or.id/'),
	secondaryCtaText: optionalText(80, 'Seleksi beasiswa'),
	secondaryCtaUrl: linkSchema('https://forms.gle/vKKGvnkAbex6KHus6'),
	showPromo: z.boolean().default(true),
	promoBadge: optionalText(80, 'Gelombang istimewa'),
	promoTitle: optionalText(120, 'Potongan Rp2 juta'),
	promoDescription: optionalText(
		300,
		'Raih kesempatan istimewa dan mulai langkah menuju sekolah hebat dengan lebih ringan.'
	),
	promoPeriodLabel: optionalText(80, 'Periode pendaftaran'),
	promoPeriod: optionalText(120, '1 Agustus – 31 Desember 2026'),
	advantagesEyebrow: optionalText(80, 'Kenali sekolah kami'),
	advantagesTitle: optionalText(160, 'Alasan memilih sekolah hebat'),
	advantages: z.array(spmbAdvantageSchema).min(1).max(8).default(defaultSpmbAdvantages),
	faqEyebrow: optionalText(80, 'Informasi pendaftaran'),
	faqTitle: optionalText(160, 'Pertanyaan umum'),
	requirementsQuestion: optionalText(200, 'Apa saja persyaratan pendaftaran?'),
	requirements: z
		.array(z.string().trim().min(1, 'Persyaratan tidak boleh kosong').max(200))
		.min(1)
		.max(20)
		.default(defaultSpmbRequirements),
	faqs: z.array(spmbFaqSchema).min(1).max(15).default(defaultSpmbFaqs),
	contactEyebrow: optionalText(80, 'Butuh informasi lebih lanjut?'),
	contactTitle: optionalText(160, 'Hubungi panitia SPMB'),
	contactDescription: optionalText(
		300,
		'Tanyakan informasi pendaftaran dan biaya pendidikan kepada Bu Solikah atau Bu Mutri.'
	),
	contacts: z.array(spmbContactSchema).min(1).max(6).default(defaultSpmbContacts),
	footerTitle: optionalText(160, 'SMP Islam Diponegoro Surakarta'),
	instagramUrl: linkSchema('https://instagram.com/smpislamdiponegoro/'),
	tiktokUrl: linkSchema('https://www.tiktok.com/@smpislamdiponegoro'),
	youtubeUrl: linkSchema('https://www.youtube.com/@smpislamdiponegorosurakart9303')
});

export type SpmbConfigInput = z.infer<typeof spmbSchema>;

export const defaultSpmbConfig: SpmbConfigInput = spmbSchema.parse({});
