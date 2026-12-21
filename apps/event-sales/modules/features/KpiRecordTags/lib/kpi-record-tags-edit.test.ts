import { describe, expect, it } from 'vitest';
import {
    canEditRecordTags,
    initialChecked,
    isPartialSave,
    saveBlockReason,
    savedHistoryTags,
    sourceToggleBlock,
    splitOptions,
    toSaveRequest,
    toggleChecked,
} from './kpi-record-tags-edit';
import type {
    KpiRecordTagsOptions,
    KpiRecordTagsSaveResult,
} from './kpi-record-tags.types';

/**
 * Правила окна «Изменить признаки» (контракт бэка 21.12.2026, правки
 * ревью): последний источник продажи не снимается, когда сервер говорит
 * «обязателен»; продажа без источника сохраняется и без него; повтор
 * после частичной записи — тем же запросом.
 */
const view = (over: Partial<KpiRecordTagsOptions> = {}): KpiRecordTagsOptions => ({
    editable: true,
    reason: null,
    role: 'self',
    editableUntil: null,
    kpiElementId: 900,
    historyElementId: 901,
    isSaleFinal: true,
    saleSourceRequired: false,
    options: [
        { code: 'vip', title: 'VIP', checked: true, group: null },
        { code: 'law_forum', title: 'Юрфорум', checked: true, group: 'sale_source' },
        { code: 'sale_src_xo', title: 'ХО', checked: false, group: 'sale_source' },
    ],
    autoTags: [{ code: 'taken_to_work', title: 'Взят в работу' }],
    keptTags: [],
    ...over,
});

const TARGET = {
    domain: 'alfacentr.bitrix24.ru',
    requesterUserId: '447',
    list: 'history' as const,
    elementId: 901,
};

describe('варианты окна', () => {
    it('признаки и источники — раздельно; не «Продажа» — источников нет', () => {
        expect(splitOptions(view()).sources.map(option => option.code)).toEqual([
            'law_forum',
            'sale_src_xo',
        ]);
        expect(splitOptions(view()).signs.map(option => option.code)).toEqual([
            'vip',
        ]);
        expect(splitOptions(view({ isSaleFinal: false })).sources).toEqual([]);
    });

    it('отмеченные при открытии — expectedTags', () => {
        expect(initialChecked(view())).toEqual(['vip', 'law_forum']);
    });
});

describe('последний источник продажи', () => {
    const required = view({ saleSourceRequired: true });

    it('обязателен — последний отмеченный не снимается', () => {
        expect(sourceToggleBlock(required, ['vip', 'law_forum'], 'law_forum')).toBe(
            'lastRequired',
        );
        expect(toggleChecked(required, ['vip', 'law_forum'], 'law_forum')).toEqual([
            'vip',
            'law_forum',
        ]);
    });

    it('обязателен, но источников два — один снять можно', () => {
        expect(
            toggleChecked(
                required,
                ['law_forum', 'sale_src_xo'],
                'law_forum',
            ),
        ).toEqual(['sale_src_xo']);
    });

    it('не обязателен — снимается и последний; признаки — всегда', () => {
        expect(toggleChecked(view(), ['vip', 'law_forum'], 'law_forum')).toEqual([
            'vip',
        ]);
        expect(toggleChecked(required, ['vip', 'law_forum'], 'vip')).toEqual([
            'law_forum',
        ]);
    });

    it('отметить можно несколько, порядок — вариантов', () => {
        expect(toggleChecked(view(), ['law_forum'], 'sale_src_xo')).toEqual([
            'law_forum',
            'sale_src_xo',
        ]);
    });

    it('продажа без источника (saleSourceRequired=false) сохраняется без него', () => {
        expect(
            saveBlockReason({
                view: view(),
                checked: ['vip'],
                isImpersonation: false,
            }),
        ).toBeNull();
    });
});

describe('можно ли сохранить', () => {
    it('правка закрыта сервером — только посмотреть', () => {
        expect(
            saveBlockReason({
                view: view({ editable: false, reason: 'Срок прошёл' }),
                checked: [],
                isImpersonation: false,
            }),
        ).toBe('readOnly');
    });

    it('«Работать как» — сохранять нельзя', () => {
        expect(
            saveBlockReason({
                view: view(),
                checked: ['vip'],
                isImpersonation: true,
            }),
        ).toBe('impersonation');
    });
});

describe('сохранение', () => {
    const result = (
        rows: KpiRecordTagsSaveResult['rows'],
    ): KpiRecordTagsSaveResult => ({
        kpiElementId: 900,
        historyElementId: 901,
        uniqElementIds: [],
        tags: ['vip', 'sale_src_xo'],
        rows,
        storeUpdated: 1,
        saleSourceDealId: null,
        notice: null,
    });

    it('тело — все отмеченные и отметки при открытии', () => {
        expect(toSaveRequest(TARGET, ['vip'], ['vip', 'law_forum'])).toEqual({
            ...TARGET,
            tags: ['vip'],
            expectedTags: ['vip', 'law_forum'],
        });
    });

    it('строка не записана или не прочиталась — частичная запись', () => {
        expect(
            isPartialSave(
                result([
                    { list: 'kpi', elementId: 900, written: true, error: null },
                    { list: 'history', elementId: null, written: false, error: 'x' },
                ]),
            ),
        ).toBe(true);
        expect(
            isPartialSave(
                result([{ list: 'kpi', elementId: 900, written: true, error: null }]),
            ),
        ).toBe(false);
    });

    it('замок потерян ПОСЛЕ записи KPI (ответ 200) — частичная запись, повтор тем же запросом', () => {
        const lockLost = result([
            { list: 'kpi', elementId: 900, written: true, error: null },
            {
                list: 'history',
                elementId: 901,
                written: false,
                error: 'Строку сейчас пишут — сохранение остановлено, повторите через минуту.',
            },
        ]);
        expect(isPartialSave(lockLost)).toBe(true);
        expect(savedHistoryTags(lockLost, 901)).toBeNull();
    });

    it('все строки записаны, но сервер просит «сохраните ещё раз» — тоже повтор', () => {
        const dealNotSynced = {
            ...result([{ list: 'kpi', elementId: 900, written: true, error: null }]),
            notice: 'Источник продажи в сделке не обновлён — сохраните ещё раз.',
        };
        expect(isPartialSave(dealNotSynced)).toBe(true);
        const info = {
            ...dealNotSynced,
            notice: 'В отчёте за ноябрь 2026 изменение будет видно после «Пересчитать».',
        };
        expect(isPartialSave(info)).toBe(false);
    });

    it('строка истории записана — её признаки обновляются; нет — не трогаем', () => {
        const ok = result([
            { list: 'history', elementId: 901, written: true, error: null },
        ]);
        expect(savedHistoryTags(ok, 901)).toEqual(['vip', 'sale_src_xo']);
        const failed = result([
            { list: 'history', elementId: 901, written: false, error: 'x' },
        ]);
        expect(savedHistoryTags(failed, 901)).toBeNull();
    });
});

describe('кнопка у строки', () => {
    const done = { id: 7, eventAction: { code: 'done' } };

    it('состоявшееся событие и признаки на портале — кнопка есть', () => {
        expect(canEditRecordTags(done, 3)).toBe(true);
    });

    it('план или каталог пуст — кнопки нет', () => {
        expect(canEditRecordTags({ id: 7, eventAction: { code: 'plan' } }, 3)).toBe(
            false,
        );
        expect(canEditRecordTags(done, 0)).toBe(false);
    });
});
