import { format, isSameDay } from 'date-fns';
import { staleDataAsOf } from '@/modules/shared/lib/data-as-of/data-as-of.util';
import type { ReportProvisional } from '@/modules/entities/report/model/types/report/report-provisional.type';

/** Подпись предварительных цифр: текст и тон (обычная или предупреждение). */
export interface ReportProvisionalNoteView {
    tone: 'muted' | 'warning';
    text: string;
}

/** Тексты подписи — по-русски, без кодов (решение владельца 22.12). */
export const REPORT_PROVISIONAL_NOTE_TEXT = {
    refreshing: (at: string) => `Данные на ${at} — обновляем…`,
    failed: (at: string) => `Не удалось обновить, показаны данные на ${at}`,
} as const;

/** Время подписи; данные не сегодняшние (после простоя) — с датой. */
const asOfLabel = (asOf: Date, generatedAt: string | null): string =>
    generatedAt && !isSameDay(asOf, new Date(generatedAt))
        ? format(asOf, 'dd.MM HH:mm')
        : format(asOf, 'HH:mm');

/** Что нужно подписи: предварительные цифры событий и обстоятельства показа. */
export interface ReportProvisionalNoteInput {
    provisional: ReportProvisional | null;
    /** Итог не пришёл: запрос событий упал (отметка ошибки слайса). */
    isFailed: boolean;
    /** Вкладке (или странице сотрудника) нужны события. */
    needsEvents: boolean;
    /** Запрос нового периода после стрелок ещё не ушёл — данные прежние. */
    isPeriodRequestScheduled: boolean;
}

/**
 * Подпись «Данные на ЧЧ:ММ — обновляем…» у предварительных цифр событий —
 * видна всем, пока итог не пришёл. Правило показа — как у «Данные на…»
 * дайджеста (staleDataAsOf): только если данные отстают от записи цифр
 * больше чем на 2 минуты. Цифры свежие и не хватает только колонок,
 * которые ещё считаются, — подписи времени нет: эти колонки сами пишут «…».
 * Итог не удался — честно: «Не удалось обновить, показаны данные на …».
 *
 * «Только сегодня» дайджеста сюда не переносится: сервер даёт
 * предварительные цифры и закрытого периода (дочитка ловит правки прошлых
 * записей), а они подписываются везде, где цифры не окончательные.
 */
export const resolveReportProvisionalNote = ({
    provisional,
    isFailed,
    needsEvents,
    isPeriodRequestScheduled,
}: ReportProvisionalNoteInput): ReportProvisionalNoteView | null => {
    if (!provisional || !needsEvents || isPeriodRequestScheduled) return null;
    const asOf = staleDataAsOf(provisional.dataAsOf, provisional.generatedAt);
    if (!asOf) return null;
    const at = asOfLabel(asOf, provisional.generatedAt);
    return isFailed
        ? { tone: 'warning', text: REPORT_PROVISIONAL_NOTE_TEXT.failed(at) }
        : { tone: 'muted', text: REPORT_PROVISIONAL_NOTE_TEXT.refreshing(at) };
};
