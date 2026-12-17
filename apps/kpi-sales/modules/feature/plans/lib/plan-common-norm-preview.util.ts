import type { PlanCommonNormPreview } from '../model/plans-by-day.types';
import type { PlansByDayScope } from './api/plans-by-day-helper';
import type { RequestSequence } from './plan-calendar-load.util';
import { isCommonNormDay } from './plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from './plan-norms-now.texts';
import { plansErrorText } from './plans-error.util';

/** Состояние предпросмотра «что сделает общая норма». */
export type PlanCommonNormPreviewStatus = 'idle' | 'loading' | 'ready' | 'error';

export type PlanCommonNormPreviewFetch = (
    scope: PlansByDayScope,
    code: string,
    validFrom: string,
) => Promise<PlanCommonNormPreview>;

export interface PlanCommonNormPreviewSink {
    setPreview: (preview: PlanCommonNormPreview | null) => void;
    setStatus: (status: PlanCommonNormPreviewStatus) => void;
    /** Отказ сервера словами (403, 409, 400 — его текст по-русски). */
    setError: (error: string | null) => void;
}

/**
 * Предпросмотр общей нормы с даты: дата неполная, «всегда» и раньше (с
 * неё общая никого не заменит — форма пишет почему) или нет сессии — без
 * запроса (пусто); ответ на прежнюю дату (сменили, пока он шёл) не
 * пишется — пишется только последний начатый; отказ — текстом сервера.
 */
export const loadCommonNormPreview = async (
    request: {
        scope: PlansByDayScope | null;
        code: string;
        validFrom: string;
    },
    fetch: PlanCommonNormPreviewFetch,
    sequence: RequestSequence,
    sink: PlanCommonNormPreviewSink,
): Promise<void> => {
    const id = sequence.start();
    const { scope, code, validFrom } = request;
    sink.setError(null);
    if (!scope || !isCommonNormDay(validFrom)) {
        sink.setPreview(null);
        sink.setStatus('idle');
        return;
    }
    sink.setStatus('loading');
    try {
        const preview = await fetch(scope, code, validFrom);
        if (!sequence.isCurrent(id)) return;
        sink.setPreview(preview);
        sink.setStatus('ready');
    } catch (reason) {
        if (!sequence.isCurrent(id)) return;
        sink.setPreview(null);
        sink.setError(
            plansErrorText(reason, PLAN_COMMON_NORM_TEXT.previewFailed),
        );
        sink.setStatus('error');
    }
};
