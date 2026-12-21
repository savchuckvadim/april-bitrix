import {
    KPI_RECORD_LIST,
    KPI_RECORD_TAG_OPTION_GROUP,
    type KpiRecordTagOption,
    type KpiRecordTagsOptions,
    type KpiRecordTagsSaveRequest,
    type KpiRecordTagsSaveResult,
    type KpiRecordTagsTarget,
} from './kpi-record-tags.types';

/**
 * Правила окна «Изменить признаки» — чистыми функциями: окно только
 * показывает. Правила источника продажи собраны здесь, в одном месте
 * ({@link sourceToggleBlock}, {@link saveBlockReason}): бэк их уже
 * уточнял, и меняться они должны в одной точке.
 */

/** Код действия «Состоялся» в «ОП История»: признаки правятся только у него. */
const DONE_ACTION_CODE = 'done';

/**
 * Кнопка «Изменить признаки» у строки: событие состоялось (план не
 * правится) и портал завёл признаки. Остальное (права, срок, копии
 * уникальных презентаций) решает сервер — окно покажет причину.
 */
export const canEditRecordTags = (
    record: { id: number; eventAction: { code: string } | null },
    catalogSize: number,
): boolean =>
    record.id > 0 &&
    catalogSize > 0 &&
    record.eventAction?.code === DONE_ACTION_CODE;

export const isSaleSourceOption = (option: KpiRecordTagOption): boolean =>
    option.group === KPI_RECORD_TAG_OPTION_GROUP.saleSource;

/** Варианты по видам: обычные признаки и источники продажи (у «Продажи»). */
export const splitOptions = (
    view: KpiRecordTagsOptions,
): { signs: KpiRecordTagOption[]; sources: KpiRecordTagOption[] } => ({
    signs: view.options.filter(option => !isSaleSourceOption(option)),
    sources: view.isSaleFinal ? view.options.filter(isSaleSourceOption) : [],
});

/** Отмеченные варианты на момент открытия — expectedTags сохранения. */
export const initialChecked = (view: KpiRecordTagsOptions): string[] =>
    view.options.filter(option => option.checked).map(option => option.code);

const checkedSources = (
    view: KpiRecordTagsOptions,
    checked: readonly string[],
): string[] => {
    const marked = new Set(checked);
    return splitOptions(view)
        .sources.filter(option => marked.has(option.code))
        .map(option => option.code);
};

/** Почему нельзя снять источник; null — можно. */
export type SourceToggleBlock = 'lastRequired' | null;

/**
 * Снять источник нельзя, если он ПОСЛЕДНИЙ отмеченный, а сервер говорит,
 * что у этой продажи источник обязателен (`saleSourceRequired`: настройка
 * включена и у записи источник уже есть). Продажа без источника —
 * `saleSourceRequired=false`, её можно сохранить и без него.
 */
export const sourceToggleBlock = (
    view: KpiRecordTagsOptions,
    checked: readonly string[],
    code: string,
): SourceToggleBlock => {
    if (!view.saleSourceRequired) return null;
    const sources = checkedSources(view, checked);
    return sources.length === 1 && sources[0] === code ? 'lastRequired' : null;
};

/** Переключить вариант: новый список отмеченных (порядок — вариантов). */
export const toggleChecked = (
    view: KpiRecordTagsOptions,
    checked: readonly string[],
    code: string,
): string[] => {
    const option = view.options.find(item => item.code === code);
    if (!option) return [...checked];
    const isChecked = checked.includes(code);
    if (isChecked && isSaleSourceOption(option)) {
        if (sourceToggleBlock(view, checked, code)) return [...checked];
    }
    const next = new Set(checked);
    if (isChecked) next.delete(code);
    else next.add(code);
    return view.options
        .filter(item => next.has(item.code))
        .map(item => item.code);
};

/** Почему сохранять нельзя; null — можно. */
export type SaveBlock = 'readOnly' | 'impersonation' | 'sourceRequired' | null;

export const saveBlockReason = (input: {
    view: KpiRecordTagsOptions;
    checked: readonly string[];
    isImpersonation: boolean;
}): SaveBlock => {
    if (!input.view.editable) return 'readOnly';
    if (input.isImpersonation) return 'impersonation';
    if (
        input.view.saleSourceRequired &&
        checkedSources(input.view, input.checked).length === 0
    ) {
        return 'sourceRequired';
    }
    return null;
};

/** Отметки поменялись относительно открытия. */
export const isChanged = (
    initial: readonly string[],
    checked: readonly string[],
): boolean =>
    initial.length !== checked.length ||
    initial.some(code => !checked.includes(code));

/** Тело сохранения: все отмеченные варианты и отметки при открытии. */
export const toSaveRequest = (
    target: KpiRecordTagsTarget,
    checked: readonly string[],
    expected: readonly string[],
): KpiRecordTagsSaveRequest => ({
    ...target,
    tags: [...checked],
    expectedTags: [...expected],
});

/**
 * Просьба сервера повторить сохранение в подсказке: «…сохраните ещё раз»
 * (не все строки записаны, источник в сделке не обновлён). Отдельного
 * флага в ответе нет — бэк просит повтор именно этими словами; чисто
 * справочные подсказки («после «Пересчитать»», «не удалось однозначно
 * определить сделку») повтора не просят.
 */
const RESAVE_REQUEST = /сохраните\s+ещ[её]\s+раз/i;

/**
 * Записалось не всё: строка не записана или не прочиталась, либо все
 * строки записаны, но сервер просит повторить (источник в сделке не
 * обновлён). Сервер принимает повтор ТОГО ЖЕ запроса без 409 — окно
 * предлагает «Сохранить ещё раз» тем же телом, без проверки «изменено».
 */
export const isPartialSave = (result: KpiRecordTagsSaveResult): boolean =>
    result.rows.some(row => !row.written) ||
    RESAVE_REQUEST.test(result.notice ?? '');

/** Признаки строки «ОП История» после сохранения; строка не записана — null. */
export const savedHistoryTags = (
    result: KpiRecordTagsSaveResult,
    historyElementId: number,
): string[] | null => {
    const row = result.rows.find(
        item =>
            item.list === KPI_RECORD_LIST.history &&
            item.elementId === historyElementId,
    );
    return row?.written ? result.tags : null;
};

/** «до 24.12 12:00» по времени браузера; не дата — null. */
export const formatEditableUntil = (iso: string | null): string | null => {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
};
