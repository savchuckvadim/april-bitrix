import type { BuildParamsDraft } from '@/modules/entities/row-set';

/**
 * С чего начинается черновик шага «Параметры»: с черновика, переданного с
 * экспресс-счёта («К полной сборке», параметры не применились), иначе — с
 * текущей сборки.
 */
export const initialParamsDraft = (handed: BuildParamsDraft | null, fromBuild: BuildParamsDraft): BuildParamsDraft =>
    handed ?? fromBuild;
