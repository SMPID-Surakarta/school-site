/**
 * Shared navigation helpers — safe for client and server imports.
 * Default items are used as fallback on the public site when the `menus`
 * table is empty, and as prefill/suggestions in the admin menu builder.
 */

export type NavLink = { title: string; url: string };
export type NavItem = NavLink & { children: NavLink[] };

/** Default navigation (every public navigation link is editable in the admin). */
export const DEFAULT_NAV_ITEMS: NavItem[] = [
	{ title: 'Beranda', url: '/', children: [] },
	{ title: 'Berita', url: '/berita', children: [] },
	{ title: 'Guru & Tendik', url: '/guru', children: [] },
	{ title: 'Prestasi', url: '/prestasi', children: [] },
	{ title: 'Galeri', url: '/galeri', children: [] },
	{ title: 'Agenda', url: '/agenda', children: [] },
	{ title: 'Unduhan', url: '/unduhan', children: [] },
	{ title: 'FAQ', url: '/faq', children: [] },
	{ title: 'Kontak', url: '/kontak', children: [] },
	{ title: 'SPMB', url: '/spmb', children: [] },
	{ title: 'Cari', url: '/search', children: [] }
];

/** Built-in routes offered as quick links in the admin menu builder. */
export const STANDARD_LINKS: NavLink[] = DEFAULT_NAV_ITEMS.map(({ title, url }) => ({
	title,
	url
}));

export type NavbarConfig = {
	scrollBehavior: 'floating-compact' | 'compact-full' | 'full';
	scrolledMaxWidth: '4xl' | '5xl' | '6xl';
	scrolledShape: 'rounded' | 'pill' | 'square';
	hoverEffect: 'pill' | 'underline' | 'minimal';
	activeIndicator: 'bar' | 'pill' | 'dot';
	dropdownAnimation: 'slide' | 'scale' | 'fade' | 'none';
	animationSpeed: 'fast' | 'normal' | 'slow' | 'none';
	backdropBlur: boolean;
	showTopAccentBar: boolean;
};

export const defaultNavbarConfig: NavbarConfig = {
	scrollBehavior: 'floating-compact',
	scrolledMaxWidth: '5xl',
	scrolledShape: 'rounded',
	hoverEffect: 'pill',
	activeIndicator: 'bar',
	dropdownAnimation: 'slide',
	animationSpeed: 'normal',
	backdropBlur: true,
	showTopAccentBar: true
};

export function resolveNavbarConfig(input?: Partial<NavbarConfig> | null): NavbarConfig {
	return {
		scrollBehavior:
			input?.scrollBehavior === 'compact-full' || input?.scrollBehavior === 'full'
				? input.scrollBehavior
				: defaultNavbarConfig.scrollBehavior,
		scrolledMaxWidth:
			input?.scrolledMaxWidth === '4xl' || input?.scrolledMaxWidth === '6xl'
				? input.scrolledMaxWidth
				: defaultNavbarConfig.scrolledMaxWidth,
		scrolledShape:
			input?.scrolledShape === 'pill' || input?.scrolledShape === 'square'
				? input.scrolledShape
				: defaultNavbarConfig.scrolledShape,
		hoverEffect:
			input?.hoverEffect === 'underline' || input?.hoverEffect === 'minimal'
				? input.hoverEffect
				: defaultNavbarConfig.hoverEffect,
		activeIndicator:
			input?.activeIndicator === 'pill' || input?.activeIndicator === 'dot'
				? input.activeIndicator
				: defaultNavbarConfig.activeIndicator,
		dropdownAnimation:
			input?.dropdownAnimation === 'scale' ||
			input?.dropdownAnimation === 'fade' ||
			input?.dropdownAnimation === 'none'
				? input.dropdownAnimation
				: defaultNavbarConfig.dropdownAnimation,
		animationSpeed:
			input?.animationSpeed === 'fast' ||
			input?.animationSpeed === 'slow' ||
			input?.animationSpeed === 'none'
				? input.animationSpeed
				: defaultNavbarConfig.animationSpeed,
		backdropBlur:
			typeof input?.backdropBlur === 'boolean'
				? input.backdropBlur
				: defaultNavbarConfig.backdropBlur,
		showTopAccentBar:
			typeof input?.showTopAccentBar === 'boolean'
				? input.showTopAccentBar
				: defaultNavbarConfig.showTopAccentBar
	};
}
