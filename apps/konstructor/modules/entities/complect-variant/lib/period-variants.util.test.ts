import { describe, expect, it } from 'vitest';
import type { PeriodVariantBuild } from '../../snapshot/model/types';
import type { ComplectVariantRecordDto } from '../model/dto';
import {
    isNextPeriodVariant,
    recordsOfPeriod,
    savedPeriodVariantId,
    withVariantEntries,
    withVariantEntry,
} from './period-variants.util';
import { buildOfRecord } from './record-build.util';

const SMART_ID = 77;

const rowsOf = (regionCode: string, serviceSmartId: number | null = null): string =>
    JSON.stringify({ schemaVersion: 2, regionCode, serviceSmartId, general: { rows: [] }, alternative: [] });

const recordOf = (variantSmartId: number, rows: string | null): ComplectVariantRecordDto =>
    ({ id: variantSmartId, variantSmartId, rows }) as ComplectVariantRecordDto;

const buildOf = (variantSmartId: number, regionCode: string): PeriodVariantBuild =>
    ({ variantSmartId, snapshot: JSON.parse(rowsOf(regionCode)), productRows: [] }) as PeriodVariantBuild;

const RUNNING = recordOf(5001, rowsOf('stv'));
const NEXT_PERIOD = recordOf(5002, rowsOf('msk', SMART_ID));

describe('withVariantEntry', () => {
    it('данные варианта встают на его место, новые добавляются в конец', () => {
        const entries = [
            { variantSmartId: 1, stage: 'a' },
            { variantSmartId: 2, stage: 'b' },
        ];

        expect(withVariantEntry(entries, { variantSmartId: 1, stage: 'c' })).toEqual([
            { variantSmartId: 1, stage: 'c' },
            { variantSmartId: 2, stage: 'b' },
        ]);
        expect(withVariantEntry(entries, { variantSmartId: 3, stage: 'c' })).toHaveLength(3);
        expect(entries[0]).toEqual({ variantSmartId: 1, stage: 'a' });
    });

    it('несколько сразу: порядок списка прежний', () => {
        const entries = [1, 2, 3].map(variantSmartId => ({ variantSmartId, stage: 'a' }));
        const own = [4, 2].map(variantSmartId => ({ variantSmartId, stage: 'b' }));

        expect(withVariantEntries(entries, own).map(entry => `${entry.variantSmartId}${entry.stage}`)).toEqual([
            '1a',
            '2b',
            '3a',
            '4b',
        ]);
        expect(withVariantEntries(entries, [])).toBe(entries);
    });
});

describe('isNextPeriodVariant', () => {
    it('в записи назван элемент следующего периода этой сделки', () => {
        expect(isNextPeriodVariant(NEXT_PERIOD, SMART_ID)).toBe(true);
    });

    it.each<[string, ComplectVariantRecordDto, number | null]>([
        ['запись действующего комплекта', RUNNING, SMART_ID],
        ['элемент прежней сделки: вариант приехал с перезаключением', NEXT_PERIOD, 78],
        ['следующего периода у сделки нет', NEXT_PERIOD, null],
        ['запись не читается', recordOf(5003, '{не json'), SMART_ID],
        ['записи пока нет', recordOf(5003, null), SMART_ID],
    ])('%s: вариант виден в текущем периоде', (_title, record, smartId) => {
        expect(isNextPeriodVariant(record, smartId)).toBe(false);
    });
});

describe('recordsOfPeriod', () => {
    const records = [RUNNING, NEXT_PERIOD];

    it('текущий период: вариантов следующего нет', () => {
        expect(recordsOfPeriod(records, null, SMART_ID)).toEqual([RUNNING]);
    });

    it('сделка без следующего периода: список прежний, без пересборки', () => {
        expect(recordsOfPeriod(records, null, null)).toBe(records);
    });

    it('следующий период: все варианты, у своих наборов свои данные', () => {
        const [first, second] = recordsOfPeriod(records, { builds: [buildOf(5001, 'spb')] }, SMART_ID);

        expect(JSON.parse(first!.rows!)).toMatchObject({ regionCode: 'spb' });
        expect(second).toBe(NEXT_PERIOD);
        // запись действующего комплекта цела
        expect(JSON.parse(RUNNING.rows!)).toMatchObject({ regionCode: 'stv' });
    });

    it('своих наборов у следующего периода ещё нет: он начинается с действующих', () => {
        expect(recordsOfPeriod(records, { builds: [] }, SMART_ID)).toBe(records);
    });

    it('у сохранённого периода список свой: из заведённых позже видны только его варианты', () => {
        const next = { builds: [buildOf(5001, 'spb')], isComplete: true };
        const seen = recordsOfPeriod([...records, recordOf(5003, rowsOf('kda'))], next, SMART_ID);

        expect(seen.map(record => record.variantSmartId)).toEqual([5001, 5002]);
    });
});

describe('savedPeriodVariantId', () => {
    const build = buildOfRecord(NEXT_PERIOD)!;

    it('открыт вариант, в записи которого сборка этого периода', () => {
        expect(savedPeriodVariantId([RUNNING, NEXT_PERIOD], build, SMART_ID)).toBe(5002);
    });

    it.each<[string, ComplectVariantRecordDto[], number | null]>([
        ['сборка та же, но вариант действующего комплекта', [recordOf(5001, rowsOf('msk'))], SMART_ID],
        ['сборка в записи другая', [recordOf(5002, rowsOf('spb', SMART_ID))], SMART_ID],
        ['элемента периода нет', [NEXT_PERIOD], null],
    ])('%s: открытый вариант неизвестен', (_title, records, smartId) => {
        expect(savedPeriodVariantId(records, build, smartId)).toBeNull();
    });
});
