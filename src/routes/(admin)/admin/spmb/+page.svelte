<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		Award,
		CircleHelp,
		ExternalLink,
		LayoutTemplate,
		MessageCircle,
		Plus,
		Save,
		Sparkles,
		Trash2
	} from '@lucide/svelte';
	import { superForm } from 'sveltekit-superforms';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, enhance, submitting, message } = superForm(data.form, {
		dataType: 'json',
		resetForm: false
	});

	const sections = [
		{ id: 'hero', label: 'Hero & Tombol', icon: LayoutTemplate },
		{ id: 'promo', label: 'Promo Gelombang', icon: Sparkles },
		{ id: 'advantages', label: 'Keunggulan', icon: Award },
		{ id: 'faq', label: 'FAQ & Syarat', icon: CircleHelp },
		{ id: 'contacts', label: 'Kontak Panitia', icon: MessageCircle }
	] as const;

	type SectionId = (typeof sections)[number]['id'];
	let activeSection = $state<SectionId>('hero');

	function addAdvantage() {
		if ($form.advantages.length >= 8) return;
		$form.advantages = [
			...$form.advantages,
			{ title: 'Keunggulan baru', description: 'Deskripsi keunggulan sekolah.', items: [] }
		];
	}

	function removeAdvantage(index: number) {
		if ($form.advantages.length <= 1) return;
		$form.advantages = $form.advantages.filter((_, itemIndex) => itemIndex !== index);
	}

	function addAdvantageSubItem(advIndex: number) {
		const current = $form.advantages[advIndex];
		if (!current || current.items.length >= 6) return;
		$form.advantages = $form.advantages.map((adv, idx) =>
			idx === advIndex ? { ...adv, items: [...adv.items, 'Program baru'] } : adv
		);
	}

	function removeAdvantageSubItem(advIndex: number, itemIndex: number) {
		$form.advantages = $form.advantages.map((adv, idx) =>
			idx === advIndex
				? { ...adv, items: adv.items.filter((_, subIdx) => subIdx !== itemIndex) }
				: adv
		);
	}

	function addRequirement() {
		if ($form.requirements.length >= 20) return;
		$form.requirements = [...$form.requirements, 'Persyaratan baru'];
	}

	function removeRequirement(index: number) {
		if ($form.requirements.length <= 1) return;
		$form.requirements = $form.requirements.filter((_, itemIndex) => itemIndex !== index);
	}

	function addFaq() {
		if ($form.faqs.length >= 15) return;
		$form.faqs = [
			...$form.faqs,
			{
				question: 'Pertanyaan baru?',
				answer: 'Jawaban pertanyaan.',
				linkText: '',
				linkUrl: ''
			}
		];
	}

	function removeFaq(index: number) {
		if ($form.faqs.length <= 1) return;
		$form.faqs = $form.faqs.filter((_, itemIndex) => itemIndex !== index);
	}

	function addContact() {
		if ($form.contacts.length >= 6) return;
		$form.contacts = [
			...$form.contacts,
			{ name: 'Panitia SPMB', whatsappUrl: 'https://wa.me/628' }
		];
	}

	function removeContact(index: number) {
		if ($form.contacts.length <= 1) return;
		$form.contacts = $form.contacts.filter((_, itemIndex) => itemIndex !== index);
	}
</script>

<svelte:head><title>Halaman SPMB — Admin</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6 px-4 py-10">
	<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="mb-1 font-mono text-xs font-semibold text-primary uppercase">Konten Situs</p>
			<h1 class="h2">Halaman SPMB</h1>
			<p class="mt-1 text-sm text-ink-muted">
				Atur konten halaman pendaftaran murid baru (/spmb): promo gelombang, keunggulan, syarat,
				FAQ, dan kontak panitia.
			</p>
		</div>
		<a class="btn preset-tonal" href={resolve('/spmb')} target="_blank" rel="noreferrer">
			Lihat halaman SPMB <ExternalLink class="size-4" />
		</a>
	</header>

	<form method="POST" use:enhance class="space-y-6">
		{#if $message}
			<aside class="card preset-tonal-success p-3 text-sm">{$message}</aside>
		{/if}

		<div class="card overflow-x-auto">
			<div
				class="flex min-w-max border-b border-line bg-bg"
				role="tablist"
				aria-label="Bagian halaman SPMB"
				aria-orientation="horizontal"
			>
				{#each sections as section (section.id)}
					{@const Icon = section.icon}
					<button
						type="button"
						role="tab"
						aria-selected={activeSection === section.id}
						aria-controls={`panel-${section.id}`}
						class="flex min-h-12 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors hover:bg-bg-subtle focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary {activeSection ===
						section.id
							? 'border-primary bg-bg-subtle text-primary'
							: 'border-transparent text-ink-muted'}"
						onclick={() => (activeSection = section.id)}
					>
						<Icon class="size-4 shrink-0" />
						<span>{section.label}</span>
					</button>
				{/each}
			</div>
		</div>

		{#if activeSection === 'hero'}
			<div class="card grid gap-4 p-6 sm:grid-cols-2" role="tabpanel" id="panel-hero">
				<div class="sm:col-span-2">
					<h2 class="h4">Hero & Tombol Pendaftaran</h2>
					<p class="mt-1 text-sm text-ink-muted">
						Atur judul utama, tahun ajaran, dan tautan tombol pendaftaran maupun seleksi beasiswa.
					</p>
				</div>
				<label class="label sm:col-span-2">
					<span>Label Atas (Tahun Ajaran)</span>
					<input
						class="input"
						name="eyebrow"
						bind:value={$form.eyebrow}
						placeholder="SPMB Tahun Ajaran 2026/2027"
					/>
				</label>
				<label class="label sm:col-span-2">
					<span>Judul Utama</span>
					<input
						class="input"
						name="title"
						bind:value={$form.title}
						placeholder="SPMB SMP Islam Diponegoro Surakarta"
					/>
					{#if $errors.title}<span class="text-sm text-error-500">{$errors.title}</span>{/if}
				</label>
				<label class="label sm:col-span-2">
					<span>Subjudul</span>
					<input
						class="input"
						name="subtitle"
						bind:value={$form.subtitle}
						placeholder="Langkah tepat memilih sekolah hebat."
					/>
				</label>
				<label class="label sm:col-span-2">
					<span>Deskripsi Singkat</span>
					<textarea
						class="textarea"
						rows="3"
						name="description"
						bind:value={$form.description}
						placeholder="Temukan lingkungan belajar Islami, program unggulan..."></textarea>
				</label>
				<label class="label">
					<span>Teks Tombol Utama</span>
					<input
						class="input"
						name="primaryCtaText"
						bind:value={$form.primaryCtaText}
						placeholder="Daftar sekarang"
					/>
				</label>
				<label class="label">
					<span>URL Tombol Utama</span>
					<input
						class="input"
						name="primaryCtaUrl"
						bind:value={$form.primaryCtaUrl}
						placeholder="https://ppdb.ypid.or.id/"
					/>
					{#if $errors.primaryCtaUrl}<span class="text-sm text-error-500"
							>{$errors.primaryCtaUrl}</span
						>{/if}
				</label>
				<label class="label">
					<span>Teks Tombol Kedua</span>
					<input
						class="input"
						name="secondaryCtaText"
						bind:value={$form.secondaryCtaText}
						placeholder="Seleksi beasiswa"
					/>
				</label>
				<label class="label">
					<span>URL Tombol Kedua</span>
					<input
						class="input"
						name="secondaryCtaUrl"
						bind:value={$form.secondaryCtaUrl}
						placeholder="https://forms.gle/..."
					/>
					{#if $errors.secondaryCtaUrl}<span class="text-sm text-error-500"
							>{$errors.secondaryCtaUrl}</span
						>{/if}
				</label>
			</div>
		{/if}

		{#if activeSection === 'promo'}
			<div class="card grid gap-4 p-6 sm:grid-cols-2" role="tabpanel" id="panel-promo">
				<label class="flex items-center gap-3 sm:col-span-2">
					<input class="checkbox" type="checkbox" name="showPromo" bind:checked={$form.showPromo} />
					<span class="font-display font-bold">Tampilkan kartu promo gelombang</span>
				</label>
				<label class="label">
					<span>Label Gelombang</span>
					<input
						class="input"
						name="promoBadge"
						bind:value={$form.promoBadge}
						placeholder="Gelombang istimewa"
					/>
				</label>
				<label class="label">
					<span>Judul Promo / Potongan</span>
					<input
						class="input"
						name="promoTitle"
						bind:value={$form.promoTitle}
						placeholder="Potongan Rp2 juta"
					/>
				</label>
				<label class="label sm:col-span-2">
					<span>Deskripsi Promo</span>
					<textarea
						class="textarea"
						rows="2"
						name="promoDescription"
						bind:value={$form.promoDescription}></textarea>
				</label>
				<label class="label">
					<span>Label Periode</span>
					<input
						class="input"
						name="promoPeriodLabel"
						bind:value={$form.promoPeriodLabel}
						placeholder="Periode pendaftaran"
					/>
				</label>
				<label class="label">
					<span>Rentang Waktu Pendaftaran</span>
					<input
						class="input"
						name="promoPeriod"
						bind:value={$form.promoPeriod}
						placeholder="1 Agustus – 31 Desember 2026"
					/>
				</label>
			</div>
		{/if}

		{#if activeSection === 'advantages'}
			<div class="card space-y-5 p-6" role="tabpanel" id="panel-advantages">
				<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
					<div>
						<h2 class="h4">Alasan Memilih Sekolah</h2>
						<p class="mt-1 text-sm text-ink-muted">
							Kartu keunggulan dan daftar program kelas unggulan.
						</p>
					</div>
					<button
						type="button"
						class="btn preset-tonal-primary"
						onclick={addAdvantage}
						disabled={$form.advantages.length >= 8}
					>
						<Plus class="size-4" /> Tambah keunggulan
					</button>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<label class="label">
						<span>Label Atas Bagian</span>
						<input class="input" bind:value={$form.advantagesEyebrow} />
					</label>
					<label class="label">
						<span>Judul Bagian</span>
						<input class="input" bind:value={$form.advantagesTitle} />
					</label>
				</div>

				<div class="grid gap-4 lg:grid-cols-2">
					{#each $form.advantages as advantage, index (index)}
						<fieldset class="space-y-4 border border-line p-4">
							<legend class="px-2 font-mono text-xs font-semibold text-primary uppercase">
								Keunggulan {index + 1}
							</legend>
							<label class="label">
								<span>Judul</span>
								<input class="input" bind:value={advantage.title} />
							</label>
							<label class="label">
								<span>Deskripsi</span>
								<textarea class="textarea" rows="3" bind:value={advantage.description}></textarea>
							</label>

							<div class="space-y-2 border-t border-line pt-3">
								<div class="flex items-center justify-between">
									<span class="text-xs font-semibold text-ink-muted">
										Sub-poin / Program Kelas (opsional)
									</span>
									<button
										type="button"
										class="btn preset-tonal text-xs"
										onclick={() => addAdvantageSubItem(index)}
										disabled={advantage.items.length >= 6}
									>
										<Plus class="size-3.5" /> Tambah poin
									</button>
								</div>
								{#each advantage.items as _, itemIndex (itemIndex)}
									<div class="flex items-center gap-2">
										<input
											class="input text-sm"
											bind:value={advantage.items[itemIndex]}
											placeholder="Nama program kelas"
										/>
										<button
											type="button"
											class="btn preset-tonal-error px-2.5"
											aria-label="Hapus poin"
											onclick={() => removeAdvantageSubItem(index, itemIndex)}
										>
											<Trash2 class="size-4" />
										</button>
									</div>
								{/each}
							</div>

							<div class="flex justify-end">
								<button
									type="button"
									class="btn preset-tonal-error"
									onclick={() => removeAdvantage(index)}
									disabled={$form.advantages.length <= 1}
								>
									<Trash2 class="size-4" /> Hapus kartu
								</button>
							</div>
						</fieldset>
					{/each}
				</div>
			</div>
		{/if}

		{#if activeSection === 'faq'}
			<div class="space-y-6" role="tabpanel" id="panel-faq">
				<div class="card space-y-4 p-6">
					<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
						<div>
							<h2 class="h4">Persyaratan Pendaftaran</h2>
							<p class="mt-1 text-sm text-ink-muted">
								Ditampilkan sebagai daftar berkas persyaratan pada bagian tanya jawab.
							</p>
						</div>
						<button
							type="button"
							class="btn preset-tonal-primary"
							onclick={addRequirement}
							disabled={$form.requirements.length >= 20}
						>
							<Plus class="size-4" /> Tambah syarat
						</button>
					</div>

					<label class="label">
						<span>Judul Pertanyaan Persyaratan</span>
						<input class="input" bind:value={$form.requirementsQuestion} />
					</label>

					<div class="grid gap-2 sm:grid-cols-2">
						{#each $form.requirements as _, index (index)}
							<div class="flex items-center gap-2">
								<input class="input" bind:value={$form.requirements[index]} />
								<button
									type="button"
									class="btn preset-tonal-error px-2.5"
									aria-label="Hapus syarat"
									onclick={() => removeRequirement(index)}
									disabled={$form.requirements.length <= 1}
								>
									<Trash2 class="size-4" />
								</button>
							</div>
						{/each}
					</div>
				</div>

				<div class="card space-y-4 p-6">
					<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
						<div>
							<h2 class="h4">Pertanyaan Umum (FAQ)</h2>
							<p class="mt-1 text-sm text-ink-muted">
								Pisahkan baris baru pada jawaban untuk membuat paragraf terpisah.
							</p>
						</div>
						<button
							type="button"
							class="btn preset-tonal-primary"
							onclick={addFaq}
							disabled={$form.faqs.length >= 15}
						>
							<Plus class="size-4" /> Tambah FAQ
						</button>
					</div>

					<div class="grid gap-4 sm:grid-cols-2">
						<label class="label">
							<span>Label Atas FAQ</span>
							<input class="input" bind:value={$form.faqEyebrow} />
						</label>
						<label class="label">
							<span>Judul Bagian FAQ</span>
							<input class="input" bind:value={$form.faqTitle} />
						</label>
					</div>

					<div class="space-y-4">
						{#each $form.faqs as faq, index (index)}
							<fieldset class="grid gap-3 border border-line p-4 sm:grid-cols-2">
								<legend class="px-2 font-mono text-xs font-semibold text-primary uppercase">
									FAQ {index + 1}
								</legend>
								<label class="label sm:col-span-2">
									<span>Pertanyaan</span>
									<input class="input" bind:value={faq.question} />
								</label>
								<label class="label sm:col-span-2">
									<span>Jawaban</span>
									<textarea class="textarea" rows="3" bind:value={faq.answer}></textarea>
								</label>
								<label class="label">
									<span>Teks Tautan (opsional)</span>
									<input class="input" bind:value={faq.linkText} placeholder="Buka laman..." />
								</label>
								<label class="label">
									<span>URL Tautan (opsional)</span>
									<input class="input" bind:value={faq.linkUrl} placeholder="https://..." />
								</label>
								<div class="flex justify-end sm:col-span-2">
									<button
										type="button"
										class="btn preset-tonal-error"
										onclick={() => removeFaq(index)}
										disabled={$form.faqs.length <= 1}
									>
										<Trash2 class="size-4" /> Hapus FAQ
									</button>
								</div>
							</fieldset>
						{/each}
					</div>
				</div>
			</div>
		{/if}

		{#if activeSection === 'contacts'}
			<div class="card space-y-5 p-6" role="tabpanel" id="panel-contacts">
				<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
					<div>
						<h2 class="h4">Kontak Panitia SPMB</h2>
						<p class="mt-1 text-sm text-ink-muted">
							Atur daftar Contact Person WhatsApp di halaman SPMB.
						</p>
					</div>
					<button
						type="button"
						class="btn preset-tonal-primary"
						onclick={addContact}
						disabled={$form.contacts.length >= 6}
					>
						<Plus class="size-4" /> Tambah kontak
					</button>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<label class="label">
						<span>Label Atas Kontak</span>
						<input class="input" bind:value={$form.contactEyebrow} />
					</label>
					<label class="label">
						<span>Judul Kontak</span>
						<input class="input" bind:value={$form.contactTitle} />
					</label>
					<label class="label sm:col-span-2">
						<span>Deskripsi Kontak</span>
						<textarea class="textarea" rows="2" bind:value={$form.contactDescription}></textarea>
					</label>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					{#each $form.contacts as contact, index (index)}
						<fieldset class="space-y-3 border border-line p-4">
							<legend class="px-2 font-mono text-xs font-semibold text-primary uppercase">
								Kontak {index + 1}
							</legend>
							<label class="label">
								<span>Nama CP</span>
								<input class="input" bind:value={contact.name} placeholder="Bu Solikah" />
							</label>
							<label class="label">
								<span>URL WhatsApp</span>
								<input
									class="input"
									bind:value={contact.whatsappUrl}
									placeholder="https://wa.me/6282136168120"
								/>
							</label>
							<div class="flex justify-end">
								<button
									type="button"
									class="btn preset-tonal-error"
									onclick={() => removeContact(index)}
									disabled={$form.contacts.length <= 1}
								>
									<Trash2 class="size-4" /> Hapus
								</button>
							</div>
						</fieldset>
					{/each}
				</div>
			</div>
		{/if}

		<div class="flex justify-end">
			<button type="submit" class="btn preset-filled-primary-500" disabled={$submitting}>
				<Save class="size-4" />
				{$submitting ? 'Menyimpan…' : 'Simpan Halaman SPMB'}
			</button>
		</div>
	</form>
</section>
