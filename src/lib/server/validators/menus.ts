import { z } from 'zod';
import { defaultNavbarConfig } from '$lib/utils/navigation';

const menuItemBase = {
	id: z
		.string()
		.uuid()
		.optional()
		.or(z.literal('').transform(() => undefined)),
	title: z.string().trim().min(1, 'Judul wajib diisi').max(120),
	url: z.string().trim().min(1, 'URL wajib diisi').max(300),
	visible: z.boolean().default(true)
};

/** Submenu item (one level deep, like a WordPress dropdown). */
export const menuChildSchema = z.object(menuItemBase);
export type MenuChildInput = z.infer<typeof menuChildSchema>;

/** Top-level menu item with optional dropdown children. */
export const menuNodeSchema = z.object({
	...menuItemBase,
	children: z.array(menuChildSchema).max(20).default([])
});
export type MenuNodeInput = z.infer<typeof menuNodeSchema>;

/** Style & animation settings for the public navigation bar. */
export const navbarConfigSchema = z.object({
	scrollBehavior: z
		.enum(['floating-compact', 'compact-full', 'full'])
		.default(defaultNavbarConfig.scrollBehavior),
	scrolledMaxWidth: z.enum(['4xl', '5xl', '6xl']).default(defaultNavbarConfig.scrolledMaxWidth),
	scrolledShape: z.enum(['rounded', 'pill', 'square']).default(defaultNavbarConfig.scrolledShape),
	hoverEffect: z.enum(['pill', 'underline', 'minimal']).default(defaultNavbarConfig.hoverEffect),
	activeIndicator: z.enum(['bar', 'pill', 'dot']).default(defaultNavbarConfig.activeIndicator),
	dropdownAnimation: z
		.enum(['slide', 'scale', 'fade', 'none'])
		.default(defaultNavbarConfig.dropdownAnimation),
	animationSpeed: z
		.enum(['fast', 'normal', 'slow', 'none'])
		.default(defaultNavbarConfig.animationSpeed),
	backdropBlur: z.boolean().default(defaultNavbarConfig.backdropBlur),
	showTopAccentBar: z.boolean().default(defaultNavbarConfig.showTopAccentBar)
});
export type NavbarConfigInput = z.infer<typeof navbarConfigSchema>;

/** Whole navigation tree + optional navbar style config, saved in one submit. */
export const saveMenuTreeSchema = z.object({
	items: z.array(menuNodeSchema).max(30).default([]),
	navbar: navbarConfigSchema.optional()
});
export type SaveMenuTreeInput = z.infer<typeof saveMenuTreeSchema>;
