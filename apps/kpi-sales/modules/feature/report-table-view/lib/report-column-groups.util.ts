import type { RTableAction, RTableColumnGroup } from '@workspace/april-ui';
import type { ReportColumnGroup } from '../consts/report-columns.consts';
import { REPORT_COLUMN_GROUP_LABELS } from '../consts/report-table-view.texts';
import { reportColumnView } from './report-column-spec.util';

/**
 * Группы колонок двухуровневой шапки по кодам колонок (каталог
 * report-columns.consts): соседние колонки одной группы — под одной
 * подписью. Колонка плана стоит слева от своего факта и уходит в его
 * группу; подколонки — в группу своей базы; колонки вне групп — под
 * подписью группы не стоят. Группы нет ни у одной колонки — пусто
 * (шапка однострочная).
 */

/** Группа каждой колонки по порядку (план — по ближайшей колонке справа не-плану). */
export const reportColumnGroupKeys = (
    actions: readonly Pick<RTableAction, 'code'>[],
): (ReportColumnGroup | null)[] => {
    const views = actions.map(action => reportColumnView(action.code));
    return views.map((view, index) => {
        if (!view.isPlan) return view.group;
        const fact = views.slice(index + 1).find(next => !next.isPlan);
        return fact?.group ?? null;
    });
};

export const buildReportColumnGroups = (
    actions: readonly Pick<RTableAction, 'code'>[],
): RTableColumnGroup[] => {
    const keys = reportColumnGroupKeys(actions);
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
