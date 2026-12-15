import type { RTableAction, RTableColumnGroup } from '@workspace/april-ui';
import type { ReportColumnGroup } from '../consts/report-columns.consts';
import { REPORT_COLUMN_GROUP_LABELS } from '../consts/report-table-view.texts';
import {
    NO_CUSTOM_LABELS,
    type CustomLabelKeys,
} from './report-column-header.util';
import { reportColumnKey, reportColumnView } from './report-column-spec.util';

/**
 * Группы колонок двухуровневой шапки по кодам колонок (каталог
 * report-columns.consts): соседние колонки одной группы — под одной
 * подписью. Колонка плана стоит слева от своего факта и уходит в его
 * группу; подколонки — в группу своей базы; колонки вне групп — под
 * подписью группы не стоят. Если у колонки группы есть своё название
 * портала, подпись группы не выводится: наша подпись могла бы спорить с
 * названием портала. Группы нет ни у одной колонки — пусто (шапка
 * однострочная).
 */

type GroupedAction = Pick<RTableAction, 'code'>;

/** Группа каждой колонки по порядку (план — по ближайшей колонке справа не-плану). */
export const reportColumnGroupKeys = (
    actions: readonly GroupedAction[],
): (ReportColumnGroup | null)[] => {
    const views = actions.map(action => reportColumnView(action.code));
    return views.map((view, index) => {
        if (!view.isPlan) return view.group;
        const fact = views.slice(index + 1).find(next => !next.isPlan);
        return fact?.group ?? null;
    });
};

/** Группы, в которых есть колонка со своим названием портала. */
const groupsWithCustomLabels = (
    actions: readonly GroupedAction[],
    keys: readonly (ReportColumnGroup | null)[],
    customKeys: CustomLabelKeys,
): Set<ReportColumnGroup> => {
    const result = new Set<ReportColumnGroup>();
    actions.forEach((action, index) => {
        const group = keys[index];
        if (
            group &&
            action.code !== undefined &&
            customKeys.has(reportColumnKey(action.code))
        ) {
            result.add(group);
        }
    });
    return result;
};

export const buildReportColumnGroups = (
    actions: readonly GroupedAction[],
    customKeys: CustomLabelKeys = NO_CUSTOM_LABELS,
): RTableColumnGroup[] => {
    const grouped = reportColumnGroupKeys(actions);
    const suppressed = groupsWithCustomLabels(actions, grouped, customKeys);
    const keys = grouped.map(key => (key && suppressed.has(key) ? null : key));
    if (!keys.some(key => key !== null)) return [];
    const groups: RTableColumnGroup[] = [];
    keys.forEach((key, index) => {
        const last = groups[groups.length - 1];
        const label = key === null ? null : REPORT_COLUMN_GROUP_LABELS[key];
        if (last && last.label === label) {
            last.span += 1;
            return;
        }
        groups.push({ key: `${key ?? 'none'}-${index}`, label, span: 1 });
    });
    return groups;
};
