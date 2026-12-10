import { hasPartnerCode } from '@/modules/entities/RelatedCrm/lib/lead-request';
import { isLeadMarkComplete, type LeadMark } from './lead-marks-view';

/**
 * Чьи пометки обязательны при продаже/отказе/«не ЦА» — по настройкам
 * портала. Заявки (с «Кодом партнёра») и обычные лиды настраиваются
 * раздельно: на gsirk обычных лидов много и их не разбирают (10.12.2026).
 */
export interface LeadMarksRequirement {
    requests: boolean;
    leads: boolean;
}

export interface LeadMarksSnapshot {
    byId: Record<number, LeadMark>;
    /** id, которые уже запрашивали (см. LeadMarksState.checkedIds). */
    checkedIds: readonly number[];
}

/**
 * Лиды дела, чьи пометки обязательны.
 *
 * Пометка загружена — решает тип: заявка или лид. Не загружена — тип
 * неизвестен, лид в списке, пока хоть что-то обязательно (окно само
 * догрузит пометки). Запрашивали, а Битрикс не вернул (удалён, нет прав) —
 * отметить его нельзя, такой лид не обязателен: иначе окно говорит «лидов
 * нет» и всё равно не пускает.
 */
export const pickRequiredLeadIds = (
    leadIds: readonly number[],
    snapshot: LeadMarksSnapshot,
    requirement: LeadMarksRequirement,
): number[] => {
    if (!requirement.requests && !requirement.leads) return [];

    return leadIds.filter(id => {
        const mark = snapshot.byId[id];
        if (!mark) return !snapshot.checkedIds.includes(id);
        return hasPartnerCode(mark.regNumber)
            ? requirement.requests
            : requirement.leads;
    });
};

/** Есть обязательный лид без пометок (или ещё не загруженный). */
export const hasIncompleteRequired = (
    requiredIds: readonly number[],
    byId: Record<number, LeadMark>,
): boolean =>
    requiredIds.some(id => {
        const mark = byId[id];
        return !mark || !isLeadMarkComplete(mark);
    });
