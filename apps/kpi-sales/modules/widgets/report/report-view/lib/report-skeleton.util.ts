import type { RTableAction, RTableRow } from '@workspace/april-ui';
import {
    eventLabelKey,
    type IndicatorLabeler,
} from '@/modules/shared/lib/indicator-labels';
import {
    REPORT_SKELETON_CELL,
    REPORT_SKELETON_PLACEHOLDER_COLUMN,
} from './report-blocks.consts';

/** Сотрудник структуры отделов: id и имя. */
export interface SkeletonUser {
    ID?: string | number;
    NAME?: string;
    LAST_NAME?: string;
}

/** Колонка каркаса: показатель прошлого ответа (код и выводимое название). */
export interface SkeletonColumn {
    code?: string;
    name: string;
}

/** Показатель прошлого ответа: код и исходное название. */
export interface SkeletonAction {
    innerCode: string;
    name?: string;
}

/** Колонки каркаса из выбранных показателей — со своими названиями портала. */
export const skeletonColumnsOf = (
    actions: readonly SkeletonAction[],
    labelOf: IndicatorLabeler,
): SkeletonColumn[] =>
    actions.map(action => ({
        code: action.innerCode,
        name: labelOf(eventLabelKey(action.innerCode), action.name || 'Unknown'),
    }));

/** Имя в строке каркаса — как в отчёте сервера («Имя Фамилия»). */
export const skeletonUserName = (user: SkeletonUser): string =>
    [user.NAME, user.LAST_NAME]
        .map(part => part?.trim() ?? '')
        .filter(Boolean)
        .join(' ') || 'Менеджер';

/** Ячейка каркаса: прочерк вместо числа (value не показывается). */
const skeletonCell = (column: SkeletonColumn): RTableAction => ({
    name: column.name,
    ...(column.code === undefined ? {} : { code: column.code }),
    value: 0,
    display: REPORT_SKELETON_CELL,
});

/**
 * Каркас таблицы событий, пока цифр нет: сотрудники запроса (выбранные, а
 * без выбора — все видимые, как в самом запросе) с прочерками, а не нулями.
 * Колонки — показатели прошлого ответа (выбор действий переживает
 * перезапрос); на первом открытии их ещё нет — одна общая колонка.
 */
export const buildReportSkeletonRows = (
    users: readonly SkeletonUser[],
    columns: readonly SkeletonColumn[],
): RTableRow[] => {
    const shown = columns.length
        ? columns
        : [{ name: REPORT_SKELETON_PLACEHOLDER_COLUMN }];
    return users.map(user => ({
        id: Number(user.ID),
        name: skeletonUserName(user),
        actions: shown.map(skeletonCell),
    }));
};
