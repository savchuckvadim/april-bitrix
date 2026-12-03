import type { RootState } from '@/modules/app/model/store';

/**
 * Ключ события, к которому относятся ответы отчёта о презентации: дело
 * (новое событие — `new`) и клиент встройки. Сменился ключ — ответы
 * прошлого события в форму не переезжают (`bindToEvent`).
 */
export const presentationReportEventKey = (state: RootState): string => {
    const { company, deal, lead } = state.app.bitrix;
    return [
        state.eventTask.current?.id ?? 'new',
        company?.ID ?? '',
        deal?.ID ?? '',
        lead?.ID ?? '',
    ].join(':');
};
