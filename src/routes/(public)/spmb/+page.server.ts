import * as publicService from '$lib/server/services/public.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const spmb = await publicService.getSpmbPage();
	return { spmb };
};
