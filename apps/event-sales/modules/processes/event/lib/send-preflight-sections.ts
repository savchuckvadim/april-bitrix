import type {
    PreflightItem,
    PreflightItemKind,
    PreflightSection,
} from './send-preflight';

/**
 * Разделы окна «Осталось заполнить» по порядку и их заголовки (03.12.2026,
 * предложение владельца: «обязательные поля планирования | чек-лист,
 * незаполненные поля | продолжение»). Кнопки отправки — под разделами,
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
