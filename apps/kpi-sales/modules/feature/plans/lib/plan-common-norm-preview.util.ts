import type { PlanCommonNormPreview } from '../model/plans-by-day.types';
import type { PlansByDayScope } from './api/plans-by-day-helper';
import type { RequestSequence } from './plan-calendar-load.util';
import { isPlanDay } from './plan-limits.util';

/** Состояние предпросмотра «кого заменит». */
export type PlanCommonNormPreviewStatus = 'idle' | 'loading' | 'ready' | 'error';

export type PlanCommonNormPreviewFetch = (
    scope: PlansByDayScope,
    code: string,
    validFrom: string,
) => Promise<PlanCommonNormPreview>;

export interface PlanCommonNormPreviewSink {
    setPreview: (preview: PlanCommonNormPreview | null) => void;
    setStatus: (status: PlanCommonNormPreviewStatus) => void;
}

/**
 * Предпросмотр «кого заменит общая норма с даты»: дата неполная или нет
 * сессии — без запроса (пусто); ответ на прежнюю дату (сменили, пока он
 * шёл) не пишется — пишется только последний начатый.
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
    if (!scope || !isPlanDay(validFrom)) {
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
    } catch {
        if (!sequence.isCurrent(id)) return;
        sink.setPreview(null);
        sink.setStatus('error');
    }
};
