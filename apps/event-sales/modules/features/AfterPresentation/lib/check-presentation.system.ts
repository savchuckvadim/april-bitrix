/**
 * Пункт «С какой системой работает» (поле `op_5k_competitor`, его читают
 * AI-разбор и отчёт) — с 10.12.2026 в форме это строка «Сколько платят»:
 * конкурентов и сроки менеджер отмечает рядом, в «Конкурентах», а в поле
 * пишет только то, чего там нет.
 *
 * В CRM при этом уходит ОДНА собранная строка — так её читают и разбор, и
 * сводка «Хвоста»:
 *
 *     Консультант, Техэксперт · оплачено до 31.12.2026 · договор до 07.01.2027 · платят: 15 000 в месяц
 *
 * Пустые части пропускаются. Ввод менеджера хранится в форме отдельно, а
 * собранная строка живёт только в отправляемом снимке (`committed`), —
 * поэтому повторное открытие и повторная отправка ничего не дублируют.
 * Собранная строка, пришедшая обратно в форму (ручная правка поля мимо
 * формы), разбирается: в поле ввода встаёт только «платят: …».
 */
export const SYSTEM_VALUE_PARTS = {
    separator: ' · ',
    paidTill: 'оплачено до ',
    contractTill: 'договор до ',
    paid: 'платят: ',
} as const;

/** Из чего собирается строка поля. Даты — уже человекочитаемые (`ДД.ММ.ГГГГ`). */
export interface SystemValueInput {
    concurents: readonly string[];
    paidTill: string;
    contractTill: string;
    /** Что ввёл менеджер в «Сколько платят». */
    paid: string;
}

/** Строка поля «С какой системой работает»; пустые части пропускаются. */
export const composeSystemValue = (input: SystemValueInput): string => {
    const { separator, paidTill, contractTill, paid } = SYSTEM_VALUE_PARTS;
    const concurents = input.concurents
        .map(name => name.trim())
        .filter(Boolean)
        .join(', ');
    const parts = [
        concurents,
        input.paidTill.trim() && `${paidTill}${input.paidTill.trim()}`,
        input.contractTill.trim() &&
            `${contractTill}${input.contractTill.trim()}`,
        input.paid.trim() && `${paid}${input.paid.trim()}`,
    ];
    return parts.filter(Boolean).join(separator);
};

/**
 * Ввод «Сколько платят» из значения поля.
 *
 * - собранная формой строка (есть «платят: …» или сроки) — только то, что
 *   после «платят: »; без него — пусто: конкуренты и сроки и так видны
 *   рядом и при отправке допишутся заново;
 * - значение равно одним именам конкурентов (собрано без сроков и без
 *   ввода) — пусто, по той же причине;
 * - иное (ответ прежней формы, свободный текст) — как есть: слова
 *   менеджера не теряются.
 */
export const extractPaidInput = (
    value: string | undefined,
    concurents: readonly string[] = [],
): string => {
    const text = (value ?? '').trim();
    if (!text) return '';
    const { separator, paidTill, contractTill, paid } = SYSTEM_VALUE_PARTS;

    // Часть ищется с начала строки или после разделителя: «платят: » может
    // встретиться и внутри ввода — берём первое вхождение-часть, хвост целиком.
    const partAt = (prefix: string): number => {
        if (text.startsWith(prefix)) return 0;
        const index = text.indexOf(`${separator}${prefix}`);
        return index < 0 ? -1 : index + separator.length;
    };
    const paidAt = partAt(paid);
    if (paidAt >= 0) return text.slice(paidAt + paid.length).trim();
    if (partAt(paidTill) >= 0 || partAt(contractTill) >= 0) return '';
    if (concurents.length && text === concurents.join(', ')) return '';
    return text;
};
