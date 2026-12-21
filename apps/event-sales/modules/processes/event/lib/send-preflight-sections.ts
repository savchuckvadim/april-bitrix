import type {
    PreflightItem,
    PreflightItemKind,
    PreflightSection,
} from './send-preflight';

/**
 * Разделы окна «Осталось заполнить» по порядку и их заголовки (03.12.2026,
 * предложение владельца: «обязательные поля планирования | чек-лист,
 * незаполненные поля | продолжение»). Разделы — колонками рядом, слева
 * направо в этом порядке; кнопки отправки — под колонками во всю ширину,
 * вне прокрутки.
 */
export const PREFLIGHT_SECTIONS: readonly {
    id: PreflightSection;
    title: string;
}[] = [
    { id: 'planning', title: 'Планирование' },
    { id: 'report', title: 'Отчёт и чек-лист' },
    { id: 'beforeSend', title: 'Ещё перед отправкой' },
];

/**
 * Порядок пунктов внутри разделов. Пункты окна приходят в порядке ошибок
 * валидации, а он задан не для человека (комментарий там первым) — поэтому
 * порядок показа задаётся здесь, явно.
 */
export const PREFLIGHT_ORDER: readonly PreflightItemKind[] = [
    'planType',
    'planName',
    'planDeadline',
    'postFailDate',
    'notCaType',
    'presentationReport',
    'planChecklist',
    'comment',
    'leadMarks',
    'companyColor',
    'clientType',
    'saleSource',
    'blocked',
];

/** Раздел окна с его пунктами. */
export interface PreflightSectionView {
    id: PreflightSection;
    title: string;
    items: PreflightItem[];
}

const orderOf = (kind: PreflightItemKind): number => {
    const index = PREFLIGHT_ORDER.indexOf(kind);
    return index < 0 ? PREFLIGHT_ORDER.length : index;
};

/**
 * Пункты окна → разделы: раздел каждого пункта берётся из реестра
 * (`PREFLIGHT_ITEMS[kind].section`), порядок разделов — `PREFLIGHT_SECTIONS`,
 * порядок внутри раздела — `PREFLIGHT_ORDER`. Пустой раздел не рисуется.
 */
export const groupPreflightItems = (
    items: readonly PreflightItem[],
): PreflightSectionView[] =>
    PREFLIGHT_SECTIONS.map(section => ({
        ...section,
        items: items
            .filter(item => item.section === section.id)
            .sort((a, b) => orderOf(a.kind) - orderOf(b.kind)),
    })).filter(section => section.items.length > 0);

/**
 * Ширина окна по числу колонок (04.12.2026: разделы — колонками рядом, «в
 * ширину, как договаривались»). Одна колонка — узкое окно, как было; две —
 * `lg`, три — `xl` (реестр размеров `GlassDialog`).
 */
export const PREFLIGHT_DIALOG_SIZE = { 1: 'sm', 2: 'lg', 3: 'xl' } as const;

/** Колонок в окне: по одной на непустой раздел. */
export type PreflightColumns = keyof typeof PREFLIGHT_DIALOG_SIZE;

/**
 * Пункты со множеством своих полей (отчёт о презентации — пять-шесть
 * вопросов): разделу с таким пунктом нужна двойная ширина, иначе поля
 * встают одной длинной «колбасой» (владелец 08.12.2026).
 */
export const PREFLIGHT_WIDE_KINDS: readonly PreflightItemKind[] = [
    'presentationReport',
];

const isWideSection = (section: PreflightSectionView): boolean =>
    section.items.some(item => PREFLIGHT_WIDE_KINDS.includes(item.kind));

export interface PreflightDialogLayout {
    columns: PreflightColumns;
    size: (typeof PREFLIGHT_DIALOG_SIZE)[PreflightColumns];
    /** Раздел на две колонки сетки; null — все разделы по одной. */
    wideSection: PreflightSection | null;
}

const toColumns = (filled: number): PreflightColumns => {
    if (filled >= 3) return 3;
    if (filled === 2) return 2;
    return 1;
};

/**
 * Сколько колонок в окне и какой ширины окно — по числу НЕПУСТЫХ разделов.
 * Разделов нет (окно только открылось, снимок ещё не собран) — одна колонка
 * и узкое окно, как у одного раздела.
 */
export const preflightDialogLayout = (
    sections: readonly PreflightSectionView[],
): PreflightDialogLayout => {
    const filled = sections.filter(section => section.items.length > 0);
    const wide = filled.find(isWideSection) ?? null;
    // Широкому разделу — лишняя колонка, пока колонок хватает (до трёх).
    const columns = toColumns(filled.length + (wide ? 1 : 0));
    return {
        columns,
        size: PREFLIGHT_DIALOG_SIZE[columns],
        wideSection: wide && columns > filled.length ? wide.id : null,
    };
};
