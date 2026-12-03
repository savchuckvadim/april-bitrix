import { toCrmDate } from '@/modules/shared/lib/crm-date';
import {
    CheckPresentationFieldType,
    type CheckPresentationValue,
} from '../type/check-presentation-type';

/**
 * Как ответы отчёта о презентации ложатся в поля Битрикса. Данные и
 * преобразования отдельно от запросов.
 */

/**
 * Значение ответа в том виде, в каком его принимает пользовательское поле;
 * пусто — null (пустое не пишется, чтобы не стереть чужой ответ).
 *
 * Даты уходят через общий нормализатор портала (`DD.MM.YYYY`): раньше в CRM
 * улетало ровно то, что отдал `<input type=date>` (`YYYY-MM-DD`), мимо канона,
 * которым пишет весь остальной код.
 */
export const toPortalValue = (
    value: CheckPresentationValue | undefined,
    type?: CheckPresentationFieldType,
): string | null => {
    const text = (value ?? '').trim();
    if (!text) return null;
    // Неразбираемую дату не пишем сырой строкой: пусть поле останется как
    // было, чем ляжет мусор, который потом никто не прочитает.
    if (type === CheckPresentationFieldType.DATE) return toCrmDate(text);
    return text;
};

export interface PortalFieldWriteInput {
    /** Ответы отчёта: код поля → значение. */
    answers: Record<string, CheckPresentationValue>;
    /** Резолвер ключа поля у конкретной сущности; нет поля — null. */
    resolveKey: (code: string) => string | null;
    /** Тип пункта по коду — от него зависит формат значения (даты). */
    typeByCode?: Record<string, CheckPresentationFieldType>;
}

/**
 * Payload для `*.update`: только те ответы, под которые на портале ЕСТЬ поле.
 *
 * Полей может не быть вовсе (портал без установки), и писать наугад по
 * `UF_CRM_<КОД>` нельзя — это ровно та ошибка, из-за которой характеристики
 * контакта не читались.
 */
export const buildPortalFieldPayload = ({
    answers,
    resolveKey,
    typeByCode,
}: PortalFieldWriteInput): Record<string, string> => {
    const payload: Record<string, string> = {};

    for (const [code, value] of Object.entries(answers)) {
        const key = resolveKey(code);
        if (!key) continue;
        const portalValue = toPortalValue(value, typeByCode?.[code]);
        if (portalValue === null) continue;
        payload[key] = portalValue;
    }

    return payload;
};

/**
 * Есть ли вообще что записывать: хотя бы один ответ даёт значение для
 * портала.
 *
 * Нужно для честного итога записи. «Ни одна цель не приняла» — провал
 * только тогда, когда записывать БЫЛО что: пустой отчёт, который никуда не
 * поехал, — не провал, а отсутствие ответов. Правило годности значения
 * ровно одно с `buildPortalFieldPayload` (пустая строка и неразбираемая
 * дата ответом не считаются) — иначе итог расходился бы с тем, что реально
 * уходит в Битрикс.
 */
export const hasWritablePortalAnswers = (
    answers: Record<string, CheckPresentationValue>,
    typeByCode?: Record<string, CheckPresentationFieldType>,
): boolean =>
    Object.entries(answers).some(
        ([code, value]) => toPortalValue(value, typeByCode?.[code]) !== null,
    );

/**
 * Ответы отчёта с кодами ПОЛЕЙ.
 *
 * Перевод ТОЖДЕСТВЕННЫЙ: с переделки 01.09.2026 код вопроса и есть код
 * поля реестра. Функция оставлена намеренно: это единственная граница, где
 * коды формы превращаются в коды полей, и когда портальный каталог анкет
 * начнёт присылать свои коды, переводить их будет здесь.
 */
export const translateSurveyCodes = <T>(
    answers: Record<string, T>,
): Record<string, T> => ({ ...answers });
