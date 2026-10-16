import { error, fail } from '@sveltejs/kit';
import { message, superValidate } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';
import type { Role } from '$lib/rbac';
import { isAppError } from '$lib/server/errors';
import * as settingsService from '$lib/server/services/settings.service';
import { spmbSchema } from '$lib/server/validators/spmb';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth();
	const role = session!.user.role as Role;
	const current = await settingsService.getSpmb(role);

	return {
		form: await superValidate(current, zod4(spmbSchema))
	};
};

export const actions: Actions = {
	default: async (event) => {
		const session = await event.locals.auth();
		const role = session!.user.role as Role;
		const form = await superValidate(event.request, zod4(spmbSchema));

		if (!form.valid) return fail(400, { form });

		try {
			await settingsService.saveSpmb(role, form.data);
		} catch (err) {
			if (isAppError(err)) return fail(err.status, { form, message: err.message });
			throw error(500, 'Gagal menyimpan halaman SPMB');
		}

		return message(form, 'Halaman SPMB berhasil diperbarui');
	}
};
