import type { Catalog } from '../../../catalog';
import {
    alertGroupOf,
    alertToneOf,
    closesNextSteps,
    validateComposition,
    type AlertGroup,
    type AlertLevels,
} from '../../../composition';
import type { KRow, RowSet } from '../../model/types';
import { garantRows } from './set-ops.util';
import { setTermMonths } from './set-term.util';
import type { RowSetContext } from './sync-set.util';

/** Нарушение состава товара, которому строгость предупреждений дала красный цвет. */
export interface BuildError {
    /** Ключ в списке: товар и код нарушения */
    id: string;
    rowKey: string;
    code: string;
    group: AlertGroup;
    message: string;
    /** Какой это товар, если не главный: «Набор 1» или название доп. товара */
    place: string | null;
    /** Главный товар правится на шаге «Комплект», остальные — на «Ценах» */
    isMainRow: boolean;
    /** Пока не исправлено, следующие шаги закрыты */
    closesSteps: boolean;
}

export interface BuildErrorsInput {
    general: RowSet;
    alternative: readonly RowSet[];
    context: RowSetContext;
    catalog: Catalog;
    levels: AlertLevels;
}

const NO_ERRORS: BuildError[] = [];

/** Товар набора для сравнения — по номеру набора; второй и следующий Гарант в нём — ещё и по названию. */
const placeOf = (row: KRow, set: RowSet, setIndex: number | null): string | null => {
    if (row.role === 'main') return null;
    if (setIndex === null) return `«${row.names.shortName}»`;
    const label = `Набор ${setIndex + 1}`;
    return garantRows(set).length > 1 ? `${label}, «${row.names.shortName}»` : label;
};

/**
 * Ошибки сборки: составы всех Гарантов общего набора и наборов для сравнения.
 * При строгости «предупреждения» в обеих группах красного нет, и обход не
 * нужен: список пуст.
 */
export const findBuildErrors = ({
    general,
    alternative,
    context,
    catalog,
    levels,
}: BuildErrorsInput): BuildError[] => {
    if (levels.filling === 'warnings' && levels.lt === 'warnings') return NO_ERRORS;

    const errorsOf = (set: RowSet, setIndex: number | null): BuildError[] => {
        const termMonths = setTermMonths(set, catalog);
        return garantRows(set).flatMap(row => {
            const { composition } = row;
            const complect = composition ? catalog.complects.byCode[composition.complectCode] : null;
            if (!composition || !complect) return [];
            const ctx = {
                complect,
                catalog,
                regionCode: context.regionCode,
                serviceDepartment: context.serviceDepartment,
                termMonths,
            };
            return validateComposition(composition, ctx)
                .filter(violation => alertToneOf(violation, levels) === 'error')
                .map(violation => ({
                    id: `${row.key}:${violation.code}`,
                    rowKey: row.key,
                    code: violation.code,
                    group: alertGroupOf(violation),
                    message: violation.message,
                    place: placeOf(row, set, setIndex),
                    isMainRow: row.role === 'main',
                    closesSteps: closesNextSteps(violation, levels, composition.mode),
                }));
        });
    };

    return [...errorsOf(general, null), ...alternative.flatMap((set, index) => errorsOf(set, index))];
};
