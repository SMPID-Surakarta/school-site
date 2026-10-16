<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import headerBackground from '$lib/assets/header-background.jpg';
	import SocialIcon from '$lib/components/ui/SocialIcon.svelte';
	import { Seo, pageTitle } from '$lib/seo';
	import {
		ArrowRight,
		ArrowUpRight,
		BookOpen,
		CalendarDays,
		CheckCircle2,
		ChevronDown,
		ClipboardCheck,
		FileCheck2,
		GraduationCap,
		HeartHandshake,
		HelpCircle,
		MessageCircle,
		School,
		ShieldCheck,
		Sparkles,
		Trophy,
		Users
	} from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const siteName = $derived(page.data.siteName as string);
	const origin = $derived(page.data.origin as string);
	const canonical = $derived(new URL(resolve('/spmb'), origin).href);
	const spmb = $derived(data.spmb);

	const advantageIcons = [HeartHandshake, GraduationCap, Users, Trophy, ShieldCheck, BookOpen];
	const programIcons = [BookOpen, GraduationCap, School];

	const socialLinks = $derived(
		[
			{ key: 'instagram' as const, name: 'Instagram', url: spmb.instagramUrl },
			{ key: 'youtube' as const, name: 'YouTube', url: spmb.youtubeUrl },
			{ key: 'tiktok' as const, name: 'TikTok', url: spmb.tiktokUrl }
		].filter((item) => Boolean(item.url))
	);

	const faqJsonLd = $derived({
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: [
			...spmb.faqs.map((f) => ({
				'@type': 'Question',
				name: f.question,
				acceptedAnswer: { '@type': 'Answer', text: f.answer }
			})),
			...(spmb.requirements.length
				? [
						{
							'@type': 'Question',
							name: spmb.requirementsQuestion || 'Apa saja persyaratan pendaftaran?',
							acceptedAnswer: {
								'@type': 'Answer',
								text: spmb.requirements.join(', ')
							}
						}
					]
				: [])
		]
	});
</script>

<Seo
	{siteName}
	title={spmb.title}
	fullTitle={pageTitle(spmb.title, siteName)}
	description={spmb.description ||
		'Informasi SPMB SMP Islam Diponegoro Surakarta: Gelombang Istimewa, program unggulan, beasiswa, persyaratan, dan pendaftaran.'}
	{canonical}
	jsonLd={faqJsonLd}
/>

<!-- HERO SECTION -->
<section class="relative overflow-hidden border-b border-line bg-primary text-white">
	<img
		src={headerBackground}
		alt=""
		class="absolute inset-0 size-full object-cover object-center opacity-20 mix-blend-luminosity"
		fetchpriority="high"
	/>
	<div
		aria-hidden="true"
		class="absolute inset-0 bg-[linear-gradient(115deg,rgba(7,22,39,0.92)_0%,color-mix(in_srgb,var(--color-primary),#071627_42%)_55%,color-mix(in_srgb,var(--color-primary),#071627_20%)_100%)]"
	></div>
	<div aria-hidden="true" class="blueprint-grid absolute inset-0 opacity-12"></div>

	<div class="relative mx-auto max-w-public px-4 pt-12 pb-10 sm:pt-16 sm:pb-14 lg:pt-20 lg:pb-16">
		<div
			class="grid gap-10 {spmb.showPromo
				? 'lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-12'
				: ''}"
		>
			<div>
				{#if spmb.eyebrow}
					<div
						class="mb-5 inline-flex items-center gap-2.5 border border-white/20 bg-white/10 px-3.5 py-1.5 backdrop-blur-xs"
					>
						<span class="size-2 bg-accent" aria-hidden="true"></span>
						<span class="font-mono text-xs font-semibold tracking-[0.14em] text-white uppercase">
							{spmb.eyebrow}
						</span>
					</div>
				{/if}

				<h1
					class="max-w-3xl font-display text-4xl leading-[1.12] font-bold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl"
				>
					{spmb.title}
				</h1>

				{#if spmb.subtitle}
					<p class="mt-4 font-display text-xl font-semibold text-accent-on-dark sm:text-2xl">
						{spmb.subtitle}
					</p>
				{/if}

				{#if spmb.description}
					<p class="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
						{spmb.description}
					</p>
				{/if}

				<div class="mt-8 flex flex-wrap items-center gap-3.5">
					<!-- eslint-disable svelte/no-navigation-without-resolve -- admin-defined URL -->
					{#if spmb.primaryCtaText && spmb.primaryCtaUrl}
						<a
							href={spmb.primaryCtaUrl}
							target={spmb.primaryCtaUrl.startsWith('http') ? '_blank' : undefined}
							rel={spmb.primaryCtaUrl.startsWith('http') ? 'noreferrer' : undefined}
							class="inline-flex min-h-12 items-center justify-center gap-2.5 bg-accent px-6 py-3.5 font-display text-sm font-bold text-on-accent shadow-sm transition-all hover:-translate-y-0.5 hover:bg-white hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
						>
							{spmb.primaryCtaText}
							<ArrowRight class="size-4" aria-hidden="true" />
						</a>
					{/if}
					{#if spmb.secondaryCtaText && spmb.secondaryCtaUrl}
						<a
							href={spmb.secondaryCtaUrl}
							target={spmb.secondaryCtaUrl.startsWith('http') ? '_blank' : undefined}
							rel={spmb.secondaryCtaUrl.startsWith('http') ? 'noreferrer' : undefined}
							class="inline-flex min-h-12 items-center justify-center gap-2.5 border border-white/60 bg-white/10 px-6 py-3.5 font-display text-sm font-bold text-white backdrop-blur-xs transition-colors hover:border-white hover:bg-white hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
						>
							{spmb.secondaryCtaText}
							<ArrowUpRight class="size-4" aria-hidden="true" />
						</a>
					{/if}
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</div>
			</div>

			{#if spmb.showPromo}
				<aside
					class="crop-marks relative border border-line bg-bg text-ink shadow-xl"
					aria-label={spmb.promoBadge || 'Promo SPMB'}
				>
					<div class="h-1.5 w-full bg-accent" aria-hidden="true"></div>
					<div class="p-6 sm:p-8">
						<div class="flex items-center justify-between gap-3 border-b border-line pb-4">
							<div class="flex items-center gap-2.5">
								<span
									class="flex size-9 shrink-0 items-center justify-center bg-accent text-on-accent"
								>
									<Sparkles class="size-4.5" aria-hidden="true" />
								</span>
								<p class="font-mono text-xs font-bold tracking-[0.12em] text-primary uppercase">
									{spmb.promoBadge}
								</p>
							</div>
							<span
								class="inline-flex items-center gap-1.5 bg-success-50 px-2.5 py-1 font-mono text-[0.68rem] font-semibold tracking-wider text-success uppercase"
							>
								<span class="size-1.5 rounded-full bg-success" aria-hidden="true"></span>
								Dibuka
							</span>
						</div>

						<div class="mt-5">
							<p class="font-mono text-[0.7rem] tracking-widest text-ink-muted uppercase">
								Program Apresiasi Pendaftar Awal
							</p>
							<p class="mt-1 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
								{spmb.promoTitle}
							</p>
							{#if spmb.promoDescription}
								<p class="mt-3 text-sm leading-6 text-ink-muted">
									{spmb.promoDescription}
								</p>
							{/if}
						</div>

						{#if spmb.promoPeriod}
							<div class="mt-6 flex items-start gap-3.5 border border-line bg-bg-subtle p-4">
								<div
									class="flex size-10 shrink-0 items-center justify-center border border-line bg-bg text-primary"
								>
									<CalendarDays class="size-5" aria-hidden="true" />
								</div>
								<div class="min-w-0">
									<p
										class="font-mono text-[0.68rem] font-semibold tracking-widest text-ink-muted uppercase"
									>
										{spmb.promoPeriodLabel || 'Periode pendaftaran'}
									</p>
									<p class="mt-0.5 font-display text-base font-bold text-ink">
										{spmb.promoPeriod}
									</p>
								</div>
							</div>
						{/if}

						{#if spmb.primaryCtaText && spmb.primaryCtaUrl}
							<!-- eslint-disable svelte/no-navigation-without-resolve -- admin-defined URL -->
							<div class="mt-6 border-t border-line pt-4">
								<a
									href={spmb.primaryCtaUrl}
									target={spmb.primaryCtaUrl.startsWith('http') ? '_blank' : undefined}
									rel={spmb.primaryCtaUrl.startsWith('http') ? 'noreferrer' : undefined}
									class="flex w-full items-center justify-center gap-2 bg-primary px-4 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-primary-700"
								>
									Ambil Kesempatan Ini
									<ArrowRight class="size-4" aria-hidden="true" />
								</a>
							</div>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						{/if}
					</div>
				</aside>
			{/if}
		</div>

		<!-- SPEC SHEET QUICK NAVIGATION / SUMMARY BAR -->
		<div class="mt-12 grid grid-cols-2 gap-px border border-white/20 bg-white/20 sm:grid-cols-4">
			<a
				href="#keunggulan-spmb"
				class="group flex items-center justify-between gap-3 bg-ink/45 px-4 py-3.5 backdrop-blur-xs transition-colors hover:bg-ink/70"
			>
				<div>
					<p class="font-mono text-[0.65rem] tracking-widest text-white/65 uppercase">
						01 · PROFIL
					</p>
					<p class="mt-0.5 font-display text-sm font-bold text-white">
						{spmb.advantages.length} Keunggulan Utama
					</p>
				</div>
				<ArrowRight
					class="size-4 shrink-0 text-accent-on-dark transition-transform group-hover:translate-x-0.5"
					aria-hidden="true"
				/>
			</a>
			<a
				href="#syarat-spmb"
				class="group flex items-center justify-between gap-3 bg-ink/45 px-4 py-3.5 backdrop-blur-xs transition-colors hover:bg-ink/70"
			>
				<div>
					<p class="font-mono text-[0.65rem] tracking-widest text-white/65 uppercase">
						02 · BERKAS
					</p>
					<p class="mt-0.5 font-display text-sm font-bold text-white">
						{spmb.requirements.length} Syarat Pendaftaran
					</p>
				</div>
				<ArrowRight
					class="size-4 shrink-0 text-accent-on-dark transition-transform group-hover:translate-x-0.5"
					aria-hidden="true"
				/>
			</a>
			<a
				href="#faq-spmb"
				class="group flex items-center justify-between gap-3 bg-ink/45 px-4 py-3.5 backdrop-blur-xs transition-colors hover:bg-ink/70"
			>
				<div>
					<p class="font-mono text-[0.65rem] tracking-widest text-white/65 uppercase">
						03 · PANDUAN
					</p>
					<p class="mt-0.5 font-display text-sm font-bold text-white">
						{spmb.faqs.length} Tanya Jawab (FAQ)
					</p>
				</div>
				<ArrowRight
					class="size-4 shrink-0 text-accent-on-dark transition-transform group-hover:translate-x-0.5"
					aria-hidden="true"
				/>
			</a>
			<a
				href="#kontak-spmb"
				class="group flex items-center justify-between gap-3 bg-ink/45 px-4 py-3.5 backdrop-blur-xs transition-colors hover:bg-ink/70"
			>
				<div>
					<p class="font-mono text-[0.65rem] tracking-widest text-white/65 uppercase">
						04 · KONSULTASI
					</p>
					<p class="mt-0.5 font-display text-sm font-bold text-white">
						{spmb.contacts.length} Kontak Panitia
					</p>
				</div>
				<ArrowRight
					class="size-4 shrink-0 text-accent-on-dark transition-transform group-hover:translate-x-0.5"
					aria-hidden="true"
				/>
			</a>
		</div>
	</div>
</section>

<!-- ADVANTAGES / KEUNGGULAN SECTION -->
<section
	id="keunggulan-spmb"
	class="scroll-mt-24 border-b border-line bg-bg-subtle"
	aria-labelledby="alasan-title"
>
	<div class="mx-auto max-w-public px-4 py-14 sm:py-18">
		<div
			class="mb-10 flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end"
		>
			<div class="max-w-2xl">
				{#if spmb.advantagesEyebrow}
					<p class="eyebrow">{spmb.advantagesEyebrow}</p>
				{/if}
				<h2 id="alasan-title" class="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
					{spmb.advantagesTitle}
				</h2>
			</div>
			<p class="font-mono text-xs tracking-widest text-ink-muted uppercase">
				PILAR PENDIDIKAN · {String(spmb.advantages.length).padStart(2, '0')} POIN
			</p>
		</div>

		<div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:grid-flow-row-dense">
			{#each spmb.advantages as advantage, index (`${advantage.title}-${index}`)}
				{@const Icon = advantageIcons[index % advantageIcons.length]}
				{@const hasSubItems = advantage.items.length > 0}
				<article
					class="crop-marks group flex flex-col justify-between border border-line bg-bg p-6 shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md sm:p-8 {hasSubItems
						? 'md:col-span-2 lg:col-span-3'
						: ''}"
				>
					<div
						class={hasSubItems
							? 'grid gap-6 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-10'
							: 'flex h-full flex-col justify-between'}
					>
						<div>
							<div class="flex items-start justify-between gap-4">
								<span
									class="flex size-12 shrink-0 items-center justify-center border border-primary/20 bg-primary-50 text-primary transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white"
								>
									<Icon class="size-6" aria-hidden="true" />
								</span>
								<span
									class="border border-line bg-bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-primary"
								>
									{String(index + 1).padStart(2, '0')}
								</span>
							</div>

							<h3 class="mt-6 font-display text-xl font-bold text-ink sm:text-2xl">
								{advantage.title}
							</h3>
							<p class="mt-2.5 text-sm leading-6 text-ink-muted sm:text-base">
								{advantage.description}
							</p>
						</div>

						{#if hasSubItems}
							<div class="border-t border-line pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
								<p
									class="mb-3.5 font-mono text-[0.68rem] font-semibold tracking-widest text-primary uppercase"
								>
									Program Unggulan Tersedia
								</p>
								<ul class="grid gap-3 sm:grid-cols-3">
									{#each advantage.items as item, itemIndex (`${item}-${itemIndex}`)}
										{@const ItemIcon = programIcons[itemIndex % programIcons.length]}
										<li
											class="flex flex-col justify-between gap-3 border border-line bg-bg-subtle p-4 text-sm font-semibold text-ink transition-colors hover:border-primary/40"
										>
											<div class="flex items-center justify-between gap-2">
												<span
													class="flex size-8 shrink-0 items-center justify-center bg-primary text-white"
												>
													<ItemIcon class="size-4" aria-hidden="true" />
												</span>
												<span class="font-mono text-[0.65rem] text-ink-muted">
													0{itemIndex + 1}
												</span>
											</div>
											<span class="leading-snug">{item}</span>
										</li>
									{/each}
								</ul>
							</div>
						{/if}
					</div>
				</article>
			{/each}
		</div>
	</div>
</section>

<!-- REQUIREMENTS CHECKLIST & FAQ SECTION -->
<section class="mx-auto max-w-public px-4 py-14 sm:py-18" aria-labelledby="faq-title">
	<div class="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-12">
		<!-- LEFT COLUMN: PERSYARATAN PENDAFTARAN -->
		{#if spmb.requirements.length > 0}
			<div
				id="syarat-spmb"
				class="crop-marks scroll-mt-24 border border-line bg-bg-subtle p-6 sm:p-8"
			>
				<div class="flex items-center justify-between gap-3 border-b border-line pb-4">
					<div class="flex items-center gap-2.5">
						<span class="flex size-9 shrink-0 items-center justify-center bg-primary text-white">
							<ClipboardCheck class="size-4.5" aria-hidden="true" />
						</span>
						<p class="eyebrow">Checklist Berkas</p>
					</div>
					<span class="font-mono text-xs font-semibold text-ink-muted">
						{String(spmb.requirements.length).padStart(2, '0')} DOKUMEN
					</span>
				</div>

				<h2 class="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
					{spmb.requirementsQuestion || 'Apa saja persyaratan pendaftaran?'}
				</h2>
				<p class="mt-2 text-sm leading-6 text-ink-muted">
					Siapkan dokumen berikut untuk memperlancar proses verifikasi pendaftaran calon murid baru.
				</p>

				<ul class="mt-6 grid gap-2.5 sm:grid-cols-2">
					{#each spmb.requirements as requirement, reqIndex (`${requirement}-${reqIndex}`)}
						<li
							class="flex items-start gap-2.5 border border-line bg-bg p-3.5 text-sm font-medium text-ink shadow-2xs"
						>
							<CheckCircle2 class="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
							<span class="flex-1 leading-snug">{requirement}</span>
							<span class="font-mono text-[0.65rem] text-ink-muted">
								{String(reqIndex + 1).padStart(2, '0')}
							</span>
						</li>
					{/each}
				</ul>

				{#if spmb.primaryCtaText && spmb.primaryCtaUrl}
					<!-- eslint-disable svelte/no-navigation-without-resolve -- admin-defined URL -->
					<div class="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row">
						<a
							href={spmb.primaryCtaUrl}
							target={spmb.primaryCtaUrl.startsWith('http') ? '_blank' : undefined}
							rel={spmb.primaryCtaUrl.startsWith('http') ? 'noreferrer' : undefined}
							class="inline-flex flex-1 items-center justify-center gap-2 bg-primary px-5 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-primary-700"
						>
							<FileCheck2 class="size-4" aria-hidden="true" />
							{spmb.primaryCtaText}
						</a>
						{#if spmb.secondaryCtaText && spmb.secondaryCtaUrl}
							<a
								href={spmb.secondaryCtaUrl}
								target={spmb.secondaryCtaUrl.startsWith('http') ? '_blank' : undefined}
								rel={spmb.secondaryCtaUrl.startsWith('http') ? 'noreferrer' : undefined}
								class="inline-flex items-center justify-center gap-2 border border-line bg-bg px-4 py-3 font-display text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
							>
								{spmb.secondaryCtaText}
								<ArrowUpRight class="size-4" aria-hidden="true" />
							</a>
						{/if}
					</div>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{/if}
			</div>
		{/if}

		<!-- RIGHT COLUMN: PERTANYAAN UMUM (FAQ) -->
		<div id="faq-spmb" class="page-content prose max-w-none scroll-mt-24">
			<div class="not-prose mb-6 flex items-end justify-between gap-4 border-b border-line pb-4">
				<div>
					{#if spmb.faqEyebrow}
						<p class="eyebrow">{spmb.faqEyebrow}</p>
					{/if}
					<h2 id="faq-title" class="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
						{spmb.faqTitle}
					</h2>
				</div>
				<p class="hidden items-center gap-1.5 font-mono text-xs text-ink-muted sm:flex">
					<HelpCircle class="size-4 text-primary" aria-hidden="true" />
					{String(spmb.faqs.length).padStart(2, '0')} TOPIK
				</p>
			</div>

			<div class="not-prose space-y-3.5">
				{#each spmb.faqs as faq, index (`${faq.question}-${index}`)}
					<details
						class="group border border-line bg-bg transition-all open:border-primary/40 open:shadow-sm"
						open={index === 0}
					>
						<summary
							class="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-base font-bold text-ink transition-colors hover:bg-bg-subtle sm:px-6 sm:py-5 sm:text-lg"
						>
							<span class="flex items-start gap-3.5">
								<span
									class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center border border-line bg-bg-subtle font-mono text-xs font-semibold text-primary group-open:border-primary group-open:bg-primary group-open:text-white"
								>
									{String(index + 1).padStart(2, '0')}
								</span>
								<span>{faq.question}</span>
							</span>
							<ChevronDown
								class="size-5 shrink-0 text-primary transition-transform duration-200 group-open:rotate-180"
								aria-hidden="true"
							/>
						</summary>
						<div class="border-t border-line bg-bg-subtle/50 px-5 py-4 sm:px-6 sm:py-5">
							<div class="space-y-3 pl-9.5 text-sm leading-6 text-ink-muted sm:text-base">
								{#each faq.answer
									.split('\n')
									.filter((line) => line.trim() !== '') as paragraph, pIndex (`${index}-${pIndex}`)}
									<p>{paragraph}</p>
								{/each}
								{#if faq.linkText && faq.linkUrl}
									<!-- eslint-disable svelte/no-navigation-without-resolve -- admin-defined URL -->
									<div class="pt-2">
										<a
											class="inline-flex items-center gap-2 border border-primary/30 bg-bg px-4 py-2 font-display text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
											href={faq.linkUrl}
											target={faq.linkUrl.startsWith('http') ? '_blank' : undefined}
											rel={faq.linkUrl.startsWith('http') ? 'noreferrer' : undefined}
										>
											{faq.linkText}
											<ArrowRight class="size-3.5" aria-hidden="true" />
										</a>
									</div>
									<!-- eslint-enable svelte/no-navigation-without-resolve -->
								{/if}
							</div>
						</div>
					</details>
				{/each}
			</div>
		</div>
	</div>
</section>

<!-- CONTACT PANITIA SPMB SECTION -->
<section
	id="kontak-spmb"
	class="mx-auto max-w-public scroll-mt-24 px-4 pb-4"
	aria-labelledby="kontak-spmb-title"
>
	<div
		class="crop-marks relative overflow-hidden border border-line bg-bg-subtle p-6 sm:p-10 lg:p-12"
	>
		<div aria-hidden="true" class="blueprint-grid absolute inset-0 opacity-60"></div>
		<div class="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
			<div>
				{#if spmb.contactEyebrow}
					<p class="eyebrow">{spmb.contactEyebrow}</p>
				{/if}
				<h2
					id="kontak-spmb-title"
					class="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl lg:text-4xl"
				>
					{spmb.contactTitle}
				</h2>
				{#if spmb.contactDescription}
					<p class="mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">
						{spmb.contactDescription}
					</p>
				{/if}

				{#if socialLinks.length > 0}
					<div class="mt-6 flex flex-wrap items-center gap-2.5 border-t border-line pt-5">
						<span
							class="mr-2 font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase"
						>
							Media Sosial Resmi:
						</span>
						<!-- eslint-disable svelte/no-navigation-without-resolve -- external social URLs -->
						{#each socialLinks as item (item.key)}
							<a
								href={item.url}
								target="_blank"
								rel="noreferrer noopener"
								class="inline-flex items-center gap-2 border border-line bg-bg px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
							>
								<SocialIcon name={item.key} class="size-3.5" />
								<span>{item.name}</span>
							</a>
						{/each}
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					</div>
				{/if}
			</div>

			<div class="grid gap-3.5 sm:grid-cols-2">
				<!-- eslint-disable svelte/no-navigation-without-resolve -- admin-defined URL -->
				{#each spmb.contacts as contact, index (`${contact.name}-${index}`)}
					<a
						href={contact.whatsappUrl}
						target="_blank"
						rel="noreferrer"
						class="group flex items-center justify-between gap-4 border border-line bg-bg p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-success hover:shadow-md sm:p-5"
					>
						<div class="flex items-center gap-3.5">
							<span
								class="flex size-11 shrink-0 items-center justify-center bg-success text-white transition-transform group-hover:scale-105"
							>
								<MessageCircle class="size-5" aria-hidden="true" />
							</span>
							<div>
								<p
									class="font-mono text-[0.65rem] font-semibold tracking-widest text-success uppercase"
								>
									WhatsApp Panitia
								</p>
								<p
									class="mt-0.5 font-display text-base font-bold text-ink group-hover:text-success"
								>
									{contact.name}
								</p>
							</div>
						</div>
						<ArrowUpRight
							class="size-4.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-success"
							aria-hidden="true"
						/>
					</a>
				{/each}
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</div>
		</div>
	</div>
</section>
