/**
 * Тексты разговора из нескольких записей на странице звонка: по-русски, без
 * кодов и технических слов.
 */
import { pluralRu } from '@/modules/entities/ai-analytics/lib/ai-readiness.data';

/** После «из» — родительный: из 2 записей, из 21 записи. */
const RECORD_FORMS = ['записи', 'записей', 'записей'] as const;

export const CALL_CONVERSATION_TEXT = {
    /** Пояснение в шапке. */
    note: (count: number) =>
        `Разговор из ${count} ${pluralRu(count, RECORD_FORMS)}: связь прерывалась, менеджер перезванивал.`,
    /** Вторая строка пояснения: пришли по ссылке на раннюю запись. */
    opened: (order: number) =>
        `Вы открыли ссылку на запись ${order}. Показан разбор всего разговора.`,
    /** Разделитель расшифровки: «Запись 2 · перезвон через 5 мин · записи нет». */
    divider: {
        record: (order: number) => `Запись ${order}`,
        redial: (minutes: number) => `перезвон через ${minutes} мин`,
        redialSoon: 'перезвон меньше чем через минуту',
        noAudio: 'записи нет',
        separator: ' · ',
    },
    /** Над ползунком плеера: какая запись звучит. */
    player: (order: number, count: number) => `Запись ${order} из ${count}`,
} as const;
