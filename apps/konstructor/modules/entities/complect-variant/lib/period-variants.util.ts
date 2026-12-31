// прямым путём: баррель слепка тянет thunk'и
import { parseSnapshotV2 } from '../../snapshot/lib/v2/serialize';
import type { PeriodVariants } from '../../snapshot/model/types';
import type { ComplectVariantRecordDto } from '../model/dto';
import { buildOfRecord } from './record-build.util';
import { isSameBuild, type BuildLike } from './same-build.util';

/**
 * Варианты комплекта в двух периодах отдела сервиса. Запись варианта на сервере
 * одна, и в ней действующий комплект. Наборы следующего периода живут в сторе и
 * уходят со слепком этого периода; перезаключение кладёт их в варианты новой
 * сделки (бэк, supply/init-deal).
 */

/** Данные варианта встают на место его прежних, остальные не меняются. */
export const withVariantEntry = <T extends { variantSmartId: number }>(entries: readonly T[], entry: T): T[] =>
    entries.some(item => item.variantSmartId === entry.variantSmartId)
        ? entries.map(item => (item.variantSmartId === entry.variantSmartId ? entry : item))
        : [...entries, entry];

/** То же для нескольких вариантов сразу. */
export const withVariantEntries = <T extends { variantSmartId: number }>(entries: T[], own: readonly T[]): T[] =>
    own.reduce<T[]>((merged, entry) => withVariantEntry(merged, entry), entries);

/**
 * В записи варианта сборка следующего периода: вариант завели в нём, либо до
 * 31.12.2026 туда записало сохранение этого периода. Элемент периода назван в
 * самом слепке; у вариантов новой сделки там элемент прежней, и он не совпадёт.
 */
export const isNextPeriodVariant = (record: ComplectVariantRecordDto, nextPeriodSmartId: number | null): boolean =>
    nextPeriodSmartId !== null && parseSnapshotV2(record.rows)?.serviceSmartId === nextPeriodSmartId;

/**
 * Какой вариант открыт в следующем периоде, слепок которого собирал прежний
 * конструктор (`build`): вариантов тот слепок не помнит, а в запись открытого
 * варианта легла та же сборка. Такого нет — null.
 */
export const savedPeriodVariantId = (
    records: readonly ComplectVariantRecordDto[],
    build: BuildLike,
    nextPeriodSmartId: number | null,
): number | null =>
    records.find(record => {
        const saved = isNextPeriodVariant(record, nextPeriodSmartId) ? buildOfRecord(record) : null;
        return saved !== null && isSameBuild(saved, build);
    })?.variantSmartId ?? null;

/**
 * Записи вариантов глазами открытого периода. Следующий (`next` передан) видит
 * свои наборы, а где своего ещё нет — набор действующего комплекта, с него
 * период и начинается. После первого сохранения список вариантов у периода свой
 * (`isComplete`): заведённое потом в текущем в него не попадает. Текущий не видит
 * вариантов, у которых в записи сборка следующего.
 */
export const recordsOfPeriod = (
    records: ComplectVariantRecordDto[],
    next: Pick<PeriodVariants, 'builds' | 'isComplete'> | null,
    nextPeriodSmartId: number | null,
): ComplectVariantRecordDto[] => {
    if (next === null) {
        return nextPeriodSmartId === null
            ? records
            : records.filter(record => !isNextPeriodVariant(record, nextPeriodSmartId));
    }
    if (!next.builds.length && !next.isComplete) return records;
    const rowsById = new Map<number | null, string>(
        next.builds.map(({ variantSmartId, snapshot }) => [variantSmartId, JSON.stringify(snapshot)]),
    );
    const own = next.isComplete
        ? records.filter(
              record => rowsById.has(record.variantSmartId) || isNextPeriodVariant(record, nextPeriodSmartId),
          )
        : records;
    return own.map(record => {
        const rows = rowsById.get(record.variantSmartId);
        return rows ? { ...record, rows } : record;
    });
};
