import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import type { ComplectVariantRecordDto } from '../../../complect-variant/model/dto';
import {
    comparisonRowOf,
    compositionOf,
    syncedAlternative,
} from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { findMainRow, type RowSet } from '../../../row-set';
import { recordOf, variantItems } from '../__fixtures__/variant-records';
import { oneGarantGeneral, rootStateWithVariants } from '../__fixtures__/variants-state';
import { selectComparisonPair } from '../select-comparison-pair';

/** Что с чем сравнивает таблица КП: набор для сравнения сборки или второй вариант сделки. */

const OPEN = 101;
const SECOND = 102;
const REJECTED = 103;

const alternativeSet = (setId: string, withComposition = true): RowSet =>
    syncedAlternative(setId, [
        comparisonRowOf(`${setId}_row`, setId, 'ur', withComposition ? compositionOf('ur') : undefined),
    ]);

const withAlternative = (state: RootState, alternative: RowSet[]): RootState => ({
    ...state,
    rowSet: { ...state.rowSet, alternative },
});

const stateOf = (records: ComplectVariantRecordDto[], openVariantSmartId: number | null = OPEN): RootState =>
    rootStateWithVariants(records, variantItems, oneGarantGeneral(), { openVariantSmartId });

const twoVariants = () => [recordOf(1, OPEN, 'buh'), recordOf(2, SECOND, 'ur')];

/** Слепок варианта, у которого есть свой набор для сравнения */
const recordWithAlternative = (id: number, variantSmartId: number): ComplectVariantRecordDto => {
    const record = recordOf(id, variantSmartId, 'ur');
    const snapshot = JSON.parse(String(record.rows)) as Record<string, unknown>;
    const withSets = JSON.parse(
        JSON.stringify(snapshot).replace('"alternative":[]', `"alternative":[${JSON.stringify(alternativeSet('alt_v'))}]`),
    ) as Record<string, unknown>;
    return { ...record, rows: JSON.stringify(withSets) } as unknown as ComplectVariantRecordDto;
};

describe('selectComparisonPair: набор для сравнения сборки', () => {
    it('один набор для сравнения с наполнением — сравнивается с общим', () => {
        const alternative = alternativeSet('alt_1');
        const state = withAlternative(rootStateWithVariants([], variantItems), [alternative]);
        const pair = selectComparisonPair(state);
        expect(pair?.kind).toBe('set');
        expect(pair?.general).toBe(state.rowSet.general);
        expect(pair?.alternative).toBe(alternative);
    });

    it('наборов для сравнения два — неясно, что с чем сравнивать: пары нет', () => {
        const state = withAlternative(rootStateWithVariants([], variantItems), [
            alternativeSet('alt_1'),
            alternativeSet('alt_2'),
        ]);
        expect(selectComparisonPair(state)).toBeNull();
    });

    it('у набора нет наполнения — пары нет', () => {
        const state = withAlternative(rootStateWithVariants([], variantItems), [alternativeSet('alt_1', false)]);
        expect(selectComparisonPair(state)).toBeNull();
    });

    it('набор для сравнения есть и вариантов два — сравнивается набор открытой сборки', () => {
        const alternative = alternativeSet('alt_1');
        const pair = selectComparisonPair(withAlternative(stateOf(twoVariants()), [alternative]));
        expect(pair?.kind).toBe('set');
        expect(pair?.alternative).toBe(alternative);
    });

    it('ни наборов для сравнения, ни вариантов — пары нет', () => {
        expect(selectComparisonPair(rootStateWithVariants([], variantItems))).toBeNull();
    });
});

describe('selectComparisonPair: два варианта сделки', () => {
    it('второй вариант входит набором для сравнения: главной строки в нём нет', () => {
        const state = stateOf(twoVariants());
        const pair = selectComparisonPair(state);
        expect(pair?.kind).toBe('variant');
        expect(pair?.general).toBe(state.rowSet.general);
        expect(pair?.alternative.kind).toBe('alternative');
        expect(findMainRow(pair!.alternative)).toBeFalsy();
        expect(pair?.alternative.rows.map(row => row.refs.complectCode)).toContain('ur');
        expect(pair?.alternative.rows.every(row => row.setId === pair.alternative.id)).toBe(true);
    });

    it('открыт второй вариант — сравнивается с первым', () => {
        const pair = selectComparisonPair(stateOf(twoVariants(), SECOND));
        expect(pair?.kind).toBe('variant');
        expect(pair?.alternative.rows.map(row => row.refs.complectCode)).toContain('buh');
    });

    it('отклонённый вариант не считается: остаётся один — пары нет', () => {
        expect(selectComparisonPair(stateOf([recordOf(1, OPEN, 'buh'), recordOf(3, REJECTED, 'ur')]))).toBeNull();
    });

    it('третий незакрытый вариант — неясно, что с чем сравнивать: пары нет', () => {
        expect(selectComparisonPair(stateOf([...twoVariants(), recordOf(4, 104, 'ur')]))).toBeNull();
    });

    it('у второго варианта есть свои наборы для сравнения — пары нет', () => {
        const records = [recordOf(1, OPEN, 'buh'), recordWithAlternative(2, SECOND)];
        expect(selectComparisonPair(stateOf(records))).toBeNull();
    });

    it('слепок второго варианта не читается — пары нет', () => {
        expect(selectComparisonPair(stateOf([recordOf(1, OPEN, 'buh'), recordOf(2, SECOND, 'ur', '{broken')]))).toBeNull();
    });

    it('открытого варианта нет — пары нет', () => {
        expect(selectComparisonPair(stateOf(twoVariants(), null))).toBeNull();
    });

    it('стадии вариантов ещё грузятся — пары пока нет', () => {
        const state = stateOf(twoVariants());
        const loading: RootState = {
            ...state,
            complectVariant: { ...state.complectVariant, itemsStatus: 'loading' },
        };
        expect(selectComparisonPair(loading)).toBeNull();
    });

    it('правка строк открытой сборки слепок второго варианта заново не разбирает', () => {
        const state = stateOf(twoVariants());
        const before = selectComparisonPair(state);
        const edited: RootState = {
            ...state,
            rowSet: { ...state.rowSet, general: { ...state.rowSet.general, collapsed: true } },
        };
        const after = selectComparisonPair(edited);
        expect(after?.general).toBe(edited.rowSet.general);
        expect(after?.alternative).toBe(before?.alternative);
    });
});
