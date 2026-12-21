import { describe, expect, it } from 'vitest';
import { pickPresetRecords, presetSaleSources } from './sale-source-preset';

/**
 * Предвыбор источника по проведённым презентациям: сужение по привязкам —
 * выбранная «Сделка презентации» → основная сделка → вся компания; в
 * источники попадают только источники каталога, в его порядке.
 */
const LAW_FORUM = {
    code: 'law_forum',
    title: 'Юрфорум',
    types: ['presentation', 'sale'],
};
const SEMINAR = {
    code: 'seminar',
    title: 'Семинар',
    types: ['presentation', 'sale'],
};
const XO = { code: 'sale_src_xo', title: 'ХО', types: ['sale'] };
const SOURCES = [LAW_FORUM, SEMINAR, XO];

/** Презентация по основной 50 и сделке презентации 77 — «Юрфорум». */
const ON_PRES_77 = {
    id: 1,
    bindings: ['CO_700', 'D_50', 'D_77'],
    tags: ['law_forum', 'vip'],
};
/** Другая презентация той же основной (сделка презентации 78) — «Семинар». */
const ON_PRES_78 = { id: 2, bindings: ['CO_700', 'D_50', 'D_78'], tags: ['seminar'] };
/** Давняя презентация компании по другой основной (60). */
const OLD = { id: 3, bindings: ['CO_700', 'D_60', 'D_79'], tags: ['law_forum'] };
const RECORDS = [ON_PRES_77, ON_PRES_78, OLD];

describe('pickPresetRecords — сужение по привязкам', () => {
    it('выбрана сделка презентации — только её записи', () => {
        expect(
            pickPresetRecords(RECORDS, { presDealId: 78, baseDealIds: [50] }),
        ).toEqual([ON_PRES_78]);
    });

    it('сделка презентации не выбрана — записи основной сделки', () => {
        expect(
            pickPresetRecords(RECORDS, { presDealId: null, baseDealIds: [50] }),
        ).toEqual([ON_PRES_77, ON_PRES_78]);
    });

    it('у выбранной сделки записей нет — уровень выше (основная)', () => {
        expect(
            pickPresetRecords(RECORDS, { presDealId: 99, baseDealIds: [60] }),
        ).toEqual([OLD]);
    });

    it('основная неизвестна или без записей — вся компания', () => {
        expect(
            pickPresetRecords(RECORDS, { presDealId: null, baseDealIds: [] }),
        ).toEqual(RECORDS);
        expect(
            pickPresetRecords(RECORDS, { presDealId: null, baseDealIds: [5] }),
        ).toEqual(RECORDS);
    });
});

describe('presetSaleSources — источники с презентаций', () => {
    it('только источники каталога, в порядке каталога; обычные признаки — мимо', () => {
        expect(presetSaleSources(SOURCES, [ON_PRES_78, ON_PRES_77])).toEqual([
            'law_forum',
            'seminar',
        ]);
    });

    it('записей нет — предвыбора нет', () => {
        expect(presetSaleSources(SOURCES, [])).toEqual([]);
    });
});
