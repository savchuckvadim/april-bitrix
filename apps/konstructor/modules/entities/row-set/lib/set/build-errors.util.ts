import type { Catalog } from '../../../catalog';
import {
    ACADEMY_TERM_MISMATCH_CODE,
    alertGroupOf,
    alertToneOf,
    closesNextSteps,
    isPaidLtViolation,
    validateComposition,
    validatePaidLt,
    type AlertGroup,
    type AlertLevels,
    type Composition,
    type CompositionCtx,
    type RuleViolation,
} from '../../../composition';
import type { KRow, RowSet } from '../../model/types';
import { garantRows } from './set-ops.util';
import { paidLtOwner, paidLtPacket } from './set-services.util';
import { setTermMonths } from './set-term.util';
import type { RowSetContext } from './sync-set.util';

/** Экран, где ошибку исправляют: «Комплект» или «Цены». */
export type BuildErrorPlace = 'complect' | 'prices';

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
    isMainRow: boolean;
    fixedOn: BuildErrorPlace;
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

/** Наполнение главного товара правят на «Комплекте»; академию под срок и все остальные товары — на «Ценах». */
const fixedOnOf = (row: KRow, code: string): BuildErrorPlace =>
    row.role === 'main' && code !== ACADEMY_TERM_MISMATCH_CODE ? 'complect' : 'prices';

/**
 * Нарушения одного товара. Платный Legal Tech продаётся одним пакетом на набор:
 * сервисы всех Гарантов складываются, поэтому проверяется общий пакет, а ошибка
 * стоит у товара, в чьём наполнении он лежит.
 */
const violationsOf = (row: KRow, composition: Composition, set: RowSet, ctx: CompositionCtx): RuleViolation[] => {
    const own = validateComposition(composition, ctx).filter(violation => !isPaidLtViolation(violation));
    const packet = paidLtOwner(set)?.key === row.key ? paidLtPacket(set, ctx) : null;
    return packet ? [...own, ...validatePaidLt(packet)] : own;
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
            return violationsOf(row, composition, set, ctx)
                .filter(violation => alertToneOf(violation, levels) === 'error')
                .map(violation => ({
                    id: `${row.key}:${violation.code}`,
                    rowKey: row.key,
                    code: violation.code,
                    group: alertGroupOf(violation),
                    message: violation.message,
                    place: placeOf(row, set, setIndex),
                    isMainRow: row.role === 'main',
                    fixedOn: fixedOnOf(row, violation.code),
                    closesSteps: closesNextSteps(violation, levels, composition.mode),
                }));
        });
    };

    return [...errorsOf(general, null), ...alternative.flatMap((set, index) => errorsOf(set, index))];
};
