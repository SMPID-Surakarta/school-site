<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { ChevronDown, Menu, X } from '@lucide/svelte';
	import schoolLogo from '$lib/assets/school-logo.smk.png';
	import SocialIcon from '$lib/components/ui/SocialIcon.svelte';
	import { DEFAULT_NAV_ITEMS, resolveNavbarConfig } from '$lib/utils/navigation';
	import { defaultTheme, themeStyle } from '$lib/utils/theme';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();

	const social = $derived(data.settings?.socialMedia ?? {});
	const logoSrc = $derived(data.logoUrl || schoolLogo);
	const navConfig = $derived(resolveNavbarConfig(data.settings?.themeConfig?.navbar));
	const socialLinks = $derived(
		[
			{ key: 'instagram' as const, name: 'Instagram', url: social.instagram },
			{ key: 'youtube' as const, name: 'YouTube', url: social.youtube },
			{ key: 'facebook' as const, name: 'Facebook', url: social.facebook },
			{ key: 'tiktok' as const, name: 'TikTok', url: social.tiktok }
		].filter(
			(
				item
			): item is {
				key: 'instagram' | 'youtube' | 'facebook' | 'tiktok';
				name: string;
				url: string;
			} => Boolean(item.url)
		)
	);
	const mapsEmbed = $derived(data.settings?.googleMapsEmbed ?? '');
	const footerConfig = $derived(
		data.settings?.footerConfig ?? {
			showContactSection: true,
			showQuickLinksSection: true,
			showLocationSection: true,
			showSocialMedia: true,
			selectedMenuIds: []
		}
	);
	const year = new Date().getFullYear();

	let mobileOpen = $state(false);
	let mobileSubmenus = $state<Record<string, boolean>>({});
	let scrollY = $state(0);
	let viewportWidth = $state(0);
	let headerHeight = $state(80);
	let headerElement: HTMLElement;
	let menuButton: HTMLButtonElement;
	let scrolled = $state(false);

	$effect(() => {
		if (scrollY > 36 && !scrolled) {
			scrolled = true;
		} else if (scrollY < 12 && scrolled) {
			scrolled = false;
		}
	});

	afterNavigate(closeMobile);

	$effect(() => {
		if (viewportWidth >= 1024) closeMobile();
	});

	// Menu dikelola admin lewat /admin/menus; fallback ke menu bawaan saat kosong.
	const navItems = $derived(
		data.navigation.length
			? data.navigation
			: DEFAULT_NAV_ITEMS.map((item) => ({
					id: item.url,
					title: item.title,
					url: item.url,
					children: []
				}))
	);

	// Filter menu items untuk footer berdasarkan footer config
	const footerMenuItems = $derived.by(() => {
		if (!footerConfig.selectedMenuIds || footerConfig.selectedMenuIds.length === 0) {
			return navItems;
		}
		return navItems.filter((item) => footerConfig.selectedMenuIds.includes(item.id));
	});

	const copyrightText = $derived(footerConfig.copyrightText || `© ${year} · ${data.siteName}`);

	function isActive(href: string): boolean {
		return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	}

	function isCta(href: string): boolean {
		return href === '/spmb';
	}

	function isBranchActive(item: (typeof navItems)[number]): boolean {
		return isActive(item.url) || item.children.some((child) => isActive(child.url));
	}

	const durationClass = $derived(
		navConfig.animationSpeed === 'fast'
			? 'duration-150'
			: navConfig.animationSpeed === 'slow'
				? 'duration-500'
				: navConfig.animationSpeed === 'none'
					? 'duration-0'
					: 'duration-300'
	);

	const isFloatingScrolled = $derived(scrolled && navConfig.scrollBehavior === 'floating-compact');
	const isCompactScrolled = $derived(scrolled && navConfig.scrollBehavior !== 'full');

	// Ketika masuk ke mode floating, garis full-width langsung hilang terlebih dahulu
	// lalu ukuran bar menyusut dengan sedikit jeda; saat kembali ke atas, bar melebar dulu
	// baru garis muncul di akhir transisi agar garis tidak pernah terlihat "tertinggal".
	const morphDelayClass = $derived(
		navConfig.animationSpeed === 'none' ? 'delay-0' : isFloatingScrolled ? 'delay-75' : 'delay-0'
	);

	const lineReturnDelayClass = $derived(
		navConfig.animationSpeed === 'none'
			? 'delay-0'
			: navConfig.animationSpeed === 'fast'
				? 'delay-100'
				: navConfig.animationSpeed === 'slow'
					? 'delay-300'
					: 'delay-200'
	);

	const scrolledMaxWidthClass = $derived(
		navConfig.scrolledMaxWidth === '4xl'
			? 'max-w-4xl'
			: navConfig.scrolledMaxWidth === '6xl'
				? 'max-w-6xl'
				: 'max-w-5xl'
	);

	const scrolledShapeClass = $derived(
		navConfig.scrolledShape === 'pill'
			? 'rounded-full'
			: navConfig.scrolledShape === 'square'
				? 'rounded-none'
				: 'rounded-2xl'
	);

	const dropdownMotionClass = $derived(
		navConfig.dropdownAnimation === 'scale'
			? 'origin-top scale-95 opacity-0 group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:scale-100 group-hover:opacity-100'
			: navConfig.dropdownAnimation === 'fade'
				? 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
				: navConfig.dropdownAnimation === 'none'
					? 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
					: 'translate-y-1.5 opacity-0 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100'
	);

	function navLinkClass(active: boolean): string {
		const size = isCompactScrolled ? 'px-2.5 py-1.5 text-xs xl:text-sm' : 'px-3 py-2 text-sm';
		if (active) {
			if (navConfig.activeIndicator === 'pill') {
				return `rounded-lg ${size} bg-primary font-semibold text-white shadow-xs`;
			}
			if (navConfig.activeIndicator === 'dot') {
				return `rounded-lg ${size} bg-primary/6 font-semibold text-primary after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-accent`;
			}
			return `rounded-lg ${size} bg-primary/8 font-semibold text-primary after:absolute after:inset-x-2.5 after:bottom-1 after:h-0.5 after:rounded-full after:bg-accent`;
		}
		if (navConfig.hoverEffect === 'underline') {
			return `rounded-lg ${size} text-ink/85 hover:text-primary after:absolute after:inset-x-2.5 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary/60 after:transition-transform hover:after:scale-x-100`;
		}
		if (navConfig.hoverEffect === 'minimal') {
			return `rounded-lg ${size} text-ink/85 hover:text-primary`;
		}
		return `rounded-lg ${size} text-ink/85 hover:bg-bg-subtle hover:text-primary`;
	}

	function closeMobile() {
		mobileOpen = false;
		mobileSubmenus = {};
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !mobileOpen) return;
		closeMobile();
		menuButton?.focus();
	}

	function handleOutsideClick(event: MouseEvent) {
		if (mobileOpen && !event.composedPath().includes(headerElement)) {
			closeMobile();
		}
	}
</script>

<svelte:window
	bind:scrollY
	bind:innerWidth={viewportWidth}
	onkeydown={handleKeydown}
	onclick={handleOutsideClick}
/>

<div
	data-site-theme
	style={`${themeStyle(data.settings?.themeConfig ?? defaultTheme)}; --public-header-height: ${headerHeight}px`}
	class="flex min-h-screen flex-col bg-bg font-sans text-ink"
>
	<a
		href="#konten-utama"
		class="sr-only z-50 bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
	>
		Lewati ke konten utama
	</a>

	<header
		bind:this={headerElement}
		bind:clientHeight={headerHeight}
		data-scrolled={scrolled}
		data-scroll-behavior={navConfig.scrollBehavior}
		class="sticky top-0 z-40 shrink-0 transition-[padding] {durationClass} {morphDelayClass} {isFloatingScrolled
			? 'border-b border-transparent bg-transparent px-3 py-1.5 sm:px-6'
			: scrolled
				? `border-b border-primary/15 shadow-md transition-[padding,background-color,border-color,box-shadow] ${navConfig.backdropBlur ? 'bg-bg/92 backdrop-blur-md' : 'bg-bg'}`
				: `border-b border-line transition-[padding,background-color,border-color] ${lineReturnDelayClass} ${navConfig.backdropBlur ? 'bg-bg/95 backdrop-blur-xs' : 'bg-bg'}`}"
	>
		<!-- Top technical blueprint accent bar (visible when full-size at top) -->
		{#if navConfig.showTopAccentBar}
			<div
				aria-hidden="true"
				class="h-0.5 w-full bg-[linear-gradient(90deg,var(--color-primary)_0%,var(--color-primary)_75%,var(--color-accent)_75%,var(--color-accent)_100%)] {isFloatingScrolled
					? 'opacity-0 transition-none'
					: `opacity-100 transition-opacity duration-150 ${lineReturnDelayClass}`}"
			></div>
		{/if}

		<div
			data-navbar-inner
			class="mx-auto flex items-center justify-between gap-3 transition-[max-width,min-height,padding,border-radius,background-color,box-shadow,border-color] {durationClass} {morphDelayClass} {isFloatingScrolled
				? `min-h-13 ${scrolledMaxWidthClass} ${scrolledShapeClass} border border-primary/20 px-3.5 py-1.5 shadow-lg shadow-ink/10 ring-1 ring-white/60 sm:px-5 ${navConfig.backdropBlur ? 'bg-bg/92 backdrop-blur-md' : 'bg-bg'}`
				: isCompactScrolled
					? 'min-h-13 max-w-public border border-transparent px-4 py-1.5'
					: 'min-h-20 max-w-public border border-transparent px-4 py-3'}"
		>
			<a
				href={resolve('/')}
				aria-label={data.siteName}
				class="group flex min-w-0 items-center transition-[gap] {durationClass} focus-visible:rounded-lg {isCompactScrolled
					? 'gap-0'
					: 'gap-3'}"
			>
				<img
					src={logoSrc}
					alt="Logo {data.siteName}"
					class="shrink-0 object-contain transition-all {durationClass} group-hover:scale-105 {isCompactScrolled
						? 'size-9'
						: 'size-11 sm:size-13'}"
					width="250"
					height="250"
				/>
				<span
					aria-hidden={isCompactScrolled ? 'true' : undefined}
					class="min-w-0 overflow-hidden leading-tight transition-[max-width,opacity] {isCompactScrolled
						? 'max-w-0 opacity-0 duration-100'
						: `max-w-xs opacity-100 ${durationClass} ${lineReturnDelayClass}`}"
				>
					<span
						class="block truncate font-display text-sm font-bold text-ink group-hover:text-primary sm:text-base"
					>
						{data.siteName}
					</span>
					{#if data.settings?.tagline}
						<span class="hidden truncate text-xs text-ink-muted sm:block">
							{data.settings.tagline}
						</span>
					{/if}
				</span>
			</a>

			<nav
				aria-label="Navigasi utama"
				class="hidden items-center transition-[gap] {durationClass} lg:flex {isCompactScrolled
					? 'gap-1'
					: 'gap-1.5 xl:gap-2'}"
			>
				<!-- eslint-disable svelte/no-navigation-without-resolve -- URL menu dikelola admin -->
				{#each navItems as item (item.id)}
					{#if item.children.length}
						<div class="group relative">
							<a
								href={item.url}
								aria-current={isActive(item.url) ? 'page' : undefined}
								class="relative flex items-center gap-1.5 font-medium transition-all {durationClass} {isCta(
									item.url
								)
									? `ml-1.5 rounded-xl bg-accent font-display font-bold text-on-accent shadow-xs hover:bg-primary hover:text-white ${
											isCompactScrolled ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-2 text-sm'
										}`
									: navLinkClass(isBranchActive(item))}"
							>
								{#if isCta(item.url)}
									<span aria-hidden="true" class="size-1.5 rounded-full bg-current opacity-80"
									></span>
								{/if}
								<span>{item.title}</span>
								<ChevronDown
									aria-hidden="true"
									class="size-3.5 shrink-0 opacity-75 transition-transform {durationClass} group-focus-within:rotate-180 group-hover:rotate-180"
								/>
							</a>
							<div
								class="invisible absolute top-full left-0 z-20 pt-2 transition-all {navConfig.dropdownAnimation ===
								'none'
									? 'duration-0'
									: durationClass} group-focus-within:visible group-hover:visible {dropdownMotionClass}"
							>
								<div
									class="min-w-52 rounded-xl border border-line border-t-2 border-t-primary p-1.5 shadow-xl shadow-ink/10 {navConfig.backdropBlur
										? 'bg-bg/98 backdrop-blur-md'
										: 'bg-bg'}"
								>
									{#each item.children as child (child.id)}
										<a
											href={child.url}
											aria-current={isActive(child.url) ? 'page' : undefined}
											class="flex items-center justify-between rounded-lg px-3.5 py-2 text-sm transition-colors {isActive(
												child.url
											)
												? 'border-l-2 border-accent bg-primary/8 font-semibold text-primary'
												: 'text-ink hover:bg-bg-subtle hover:text-primary'}"
										>
											<span>{child.title}</span>
										</a>
									{/each}
								</div>
							</div>
						</div>
					{:else}
						<a
							href={item.url}
							aria-current={isActive(item.url) ? 'page' : undefined}
							class="relative inline-flex items-center gap-1.5 font-medium transition-all {durationClass} {isCta(
								item.url
							)
								? `ml-1.5 rounded-xl bg-accent font-display font-bold text-on-accent shadow-xs hover:bg-primary hover:text-white ${
										isCompactScrolled ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-2 text-sm'
									}`
								: navLinkClass(isActive(item.url))}"
						>
							{#if isCta(item.url)}
								<span aria-hidden="true" class="size-1.5 rounded-full bg-current opacity-80"></span>
							{/if}
							<span>{item.title}</span>
						</a>
					{/if}
				{/each}
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</nav>

			<div class="flex items-center gap-2 lg:hidden">
				<button
					bind:this={menuButton}
					type="button"
					class="flex shrink-0 items-center justify-center rounded-xl border border-line bg-bg-subtle/70 text-ink transition-all {durationClass} hover:border-primary/40 hover:bg-primary/5 hover:text-primary {isCompactScrolled
						? 'size-9'
						: 'size-10'}"
					aria-expanded={mobileOpen}
					aria-controls="menu-mobile"
					aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
					onclick={() => (mobileOpen ? closeMobile() : (mobileOpen = true))}
				>
					{#if mobileOpen}
						<X aria-hidden="true" class="size-5" />
					{:else}
						<Menu aria-hidden="true" class="size-5" />
					{/if}
				</button>
			</div>
		</div>

		{#if mobileOpen}
			<nav
				id="menu-mobile"
				aria-label="Navigasi utama (mobile)"
				class="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--public-header-height)-1rem)] overflow-y-auto overscroll-contain lg:hidden {isFloatingScrolled
					? 'px-3 pt-1 sm:px-6'
					: ''}"
			>
				<div
					class="mx-auto flex flex-col px-4 py-2.5 shadow-xl {navConfig.backdropBlur
						? 'bg-bg/98 backdrop-blur-md'
						: 'bg-bg'} {isFloatingScrolled
						? `${scrolledMaxWidthClass} rounded-2xl border border-primary/20`
						: 'max-w-public border-b border-line'}"
				>
					<!-- eslint-disable svelte/no-navigation-without-resolve -- URL menu dikelola admin -->
					{#each navItems as item (item.id)}
						{#if item.children.length}
							<div class="border-b border-line/70 last:border-b-0">
								<div class="flex items-center gap-1 py-1">
									<a
										href={item.url}
										aria-current={isActive(item.url) ? 'page' : undefined}
										class="flex-1 rounded-lg px-3 py-2.5 text-sm transition-colors {isCta(item.url)
											? 'my-1 bg-accent font-display font-bold text-on-accent'
											: isBranchActive(item)
												? 'bg-primary/8 font-semibold text-primary'
												: 'text-ink hover:bg-bg-subtle'}"
										onclick={closeMobile}
									>
										{item.title}
									</a>
									<button
										type="button"
										class="flex size-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-bg-subtle hover:text-primary"
										aria-expanded={mobileSubmenus[item.id] ?? false}
										aria-label="{mobileSubmenus[item.id] ? 'Tutup' : 'Buka'} submenu {item.title}"
										onclick={() => (mobileSubmenus[item.id] = !mobileSubmenus[item.id])}
									>
										<ChevronDown
											aria-hidden="true"
											class="size-4 transition-transform duration-200 {mobileSubmenus[item.id]
												? 'rotate-180 text-primary'
												: ''}"
										/>
									</button>
								</div>
								{#if mobileSubmenus[item.id]}
									<div class="mb-2 ml-3 flex flex-col gap-0.5 border-l-2 border-primary/20 pl-3">
										{#each item.children as child (child.id)}
											<a
												href={child.url}
												aria-current={isActive(child.url) ? 'page' : undefined}
												class="rounded-lg px-3 py-2 text-sm transition-colors {isActive(child.url)
													? 'bg-primary/8 font-semibold text-primary'
													: 'text-ink-muted hover:bg-bg-subtle hover:text-primary'}"
												onclick={closeMobile}
											>
												{child.title}
											</a>
										{/each}
									</div>
								{/if}
							</div>
						{:else}
							<div class="border-b border-line/70 py-1 last:border-b-0">
								<a
									href={item.url}
									aria-current={isActive(item.url) ? 'page' : undefined}
									class="block rounded-lg px-3 py-2.5 text-sm transition-colors {isCta(item.url)
										? 'my-1 bg-accent text-center font-display font-bold text-on-accent'
										: isActive(item.url)
											? 'bg-primary/8 font-semibold text-primary'
											: 'text-ink hover:bg-bg-subtle'}"
									onclick={closeMobile}
								>
									{item.title}
								</a>
							</div>
						{/if}
					{/each}
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</div>
			</nav>
		{/if}
	</header>

	<main
		id="konten-utama"
		tabindex="-1"
		class="flex-1 scroll-mt-[calc(var(--public-header-height)+1rem)]"
	>
		{@render children()}
	</main>

	<footer class="mt-16 border-t border-line bg-bg-subtle">
		<div class="mx-auto grid max-w-public gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
			{#if footerConfig.showContactSection}
				<div class="space-y-2">
					<p class="eyebrow">Kontak</p>
					<p class="font-display font-bold">{data.siteName}</p>
					{#if footerConfig.brandingText}
						<p class="text-sm text-ink-muted">{footerConfig.brandingText}</p>
					{/if}
					{#if data.settings?.address}<p class="text-sm text-ink-muted">
							{data.settings.address}
						</p>{/if}
					{#if data.settings?.phone}<p class="text-sm text-ink-muted">
							Telp: {data.settings.phone}
						</p>{/if}
					{#if data.settings?.email}<p class="text-sm text-ink-muted">
							Email: {data.settings.email}
						</p>{/if}

					{#if footerConfig.showSocialMedia && socialLinks.length > 0}
						<div class="flex flex-wrap items-center gap-2 pt-2">
							<!-- eslint-disable svelte/no-navigation-without-resolve -- external social URLs -->
							{#each socialLinks as item (item.key)}
								<a
									href={item.url}
									target="_blank"
									rel="noreferrer noopener"
									title="{item.name} {data.siteName}"
									aria-label="{item.name} {data.siteName}"
									class="inline-flex size-9 items-center justify-center border border-line bg-bg text-ink-muted transition-colors hover:border-primary hover:bg-primary-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
								>
									<SocialIcon name={item.key} class="size-4.5" />
									<span class="sr-only">{item.name}</span>
								</a>
							{/each}
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						</div>
					{/if}
				</div>
			{/if}

			{#if footerConfig.showQuickLinksSection}
				<div class="space-y-2">
					<p class="eyebrow">Tautan Cepat</p>
					<ul class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
						<!-- eslint-disable svelte/no-navigation-without-resolve -- URL menu dikelola admin -->
						{#each footerMenuItems as item (item.id)}
							<li><a href={item.url} class="text-ink-muted hover:text-primary">{item.title}</a></li>
						{/each}
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					</ul>
				</div>
			{/if}

			{#if footerConfig.showLocationSection && mapsEmbed.startsWith('http')}
				<div class="space-y-2">
					<p class="eyebrow">Lokasi</p>
					<iframe
						src={mapsEmbed}
						title="Peta lokasi {data.siteName}"
						loading="lazy"
						referrerpolicy="no-referrer-when-downgrade"
						class="h-44 w-full border border-line"
					></iframe>
				</div>
			{/if}
		</div>

		<div class="border-t border-line">
			<p
				class="mx-auto max-w-public px-4 py-4 text-center font-mono text-xs tracking-widest text-ink-muted uppercase"
			>
				{copyrightText}
			</p>
		</div>
	</footer>
</div>
