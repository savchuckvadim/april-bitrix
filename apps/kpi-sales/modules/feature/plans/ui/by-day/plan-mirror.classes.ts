import type { PlanMirrorRunResult } from '../../lib/plan-mirror.util';

/** Цвет итога кнопки «Записать планы в поля сейчас». */
export const PLAN_MIRROR_TONE_CLASS: Readonly<
    Record<PlanMirrorRunResult['tone'], string>
> = {
    success: 'text-success',
    warning: 'text-warning',
    error: 'text-destructive',
};
