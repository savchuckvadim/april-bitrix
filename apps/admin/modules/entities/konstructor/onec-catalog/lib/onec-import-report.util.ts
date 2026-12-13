import type {
    OnecImportBadge,
    OnecImportReport,
    OnecImportSection,
    OnecImportStepState,
    OnecImportTotals,
} from '../model';
import { ONEC_ENTITY_LABELS } from './onec-catalog.consts';

/** В справочнике что-то поменяется: добавлено, изменено, удалено или вернулось. */
export const sectionHasChanges = (section: OnecImportSection): boolean =>
    section.created + section.updated + section.removed + section.restored > 0;

/** Счётчики отчёта, сложенные по всем справочникам. */
export const importTotals = (report: OnecImportReport): OnecImportTotals => {
    const totals = report.sections.reduce(
        (sum, section) => ({
            created: sum.created + section.created,
            updated: sum.updated + section.updated,
            removed: sum.removed + section.removed,
            restored: sum.restored + section.restored,
            unchanged: sum.unchanged + section.unchanged,
        }),
        { created: 0, updated: 0, removed: 0, restored: 0, unchanged: 0 },
    );
    return {
        ...totals,
        hasChanges:
            totals.created + totals.updated + totals.removed + totals.restored > 0,
    };
};

/**
 * Бейджи итогов: после проверки — «будет …», после записи — свершившееся.
 * Нулевые счётчики не показываются.
 */
export const totalsBadges = (
    totals: OnecImportTotals,
    applied: boolean,
): OnecImportBadge[] => {
    const badges: OnecImportBadge[] = [];
    if (totals.created > 0) {
        badges.push({
            key: 'created',
            label: `${applied ? 'добавлено' : 'будет добавлено'}: ${totals.created}`,
            tone: 'success',
        });
    }
    if (totals.updated > 0) {
        badges.push({
            key: 'updated',
            label: `${applied ? 'изменено' : 'будет изменено'}: ${totals.updated}`,
            tone: 'info',
        });
    }
    if (totals.removed > 0) {
        badges.push({
            key: 'removed',
            label: `${applied ? 'помечено удалёнными' : 'будет помечено удалёнными'}: ${totals.removed}`,
            tone: 'warning',
        });
    }
    if (totals.restored > 0) {
        badges.push({
            key: 'restored',
            label: `${applied ? 'вернулось' : 'вернётся'}: ${totals.restored}`,
            tone: 'info',
        });
    }
    if (totals.unchanged > 0) {
        badges.push({
            key: 'unchanged',
            label: `без изменений: ${totals.unchanged}`,
            tone: 'muted',
        });
    }
    if (!totals.hasChanges) {
        badges.push({ key: 'same', label: 'изменений нет', tone: 'muted' });
    }
    return badges;
};

/** Что делать дальше на шаге загрузки. */
export const importStepHint = (state: OnecImportStepState): string => {
    if (!state.hasFile) return 'Выберите JSON-файл выгрузки из 1С.';
    if (state.applied) return 'Сохранено. Для следующей выгрузки выберите новый файл.';
    if (!state.isChecked) {
        return 'Нажмите «Проверить»: отчёт покажет изменения по каждому справочнику, запись при этом не начнётся.';
    }
    if (!state.hasChanges) return 'Файл совпадает с загруженным, сохранять нечего.';
    return 'Проверка пройдена: «Сохранить» запишет изменения из отчёта.';
};

/** Подпись нашей сущности; незнакомый тип показываем как есть. */
export const entityLabel = (entityType: string): string =>
    ONEC_ENTITY_LABELS[entityType] ?? entityType;
