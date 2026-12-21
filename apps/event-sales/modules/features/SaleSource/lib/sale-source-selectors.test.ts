import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { EV_PLAN_PROP } from '@/modules/entities/EventPlan/type/event-plan-type';
import { DEPARTAMENT_STATE_PROP } from '@/modules/features/Departament/type/department-type';
import type { PresentationDoneRecord } from '@/modules/entities/EventSale/lib/presentation-records';
import {
    selectIsSaleSourceMissing,
    selectIsSaleSourceRequired,
    selectIsSaleSourceVisible,
    selectReportSaleSources,
    selectSaleSourceNeedsPreset,
    selectSaleSourceOptions,
    selectSaleSourcePlacement,
    selectSaleSourceScope,
} from './sale-source-selectors';

/**
 * Блок «Источник продажи»: виден только при продаже (не лид, не
 * постпродажа, не ТМЦ, в каталоге есть источники); обязателен по
 * настройке портала; предвыбор — по записям проведённых презентаций, пока
 * менеджер не тронул источник руками.
 */
const LAW_FORUM = {
    code: 'law_forum',
    title: 'Юрфорум',
    types: ['presentation', 'sale'],
};
const XO = { code: 'sale_src_xo', title: 'ХО', types: ['sale'] };
const VIP = { code: 'vip', title: 'VIP', types: [] };
const EVENT_KEY = 'new:700:50:';

interface StateOver {
    workStatus?: string;
    catalog?: unknown[];
    require?: boolean;
    from?: string;
    planCode?: string | null;
    taskType?: string | null;
    departmentMode?: 'sales' | 'tmc';
    overrides?: Record<string, boolean>;
    records?: PresentationDoneRecord[];
    recordsStatus?: 'idle' | 'loading' | 'ready' | 'error';
    presDealId?: number | null;
    placementDeal?: { ID: string; CATEGORY_ID: string };
}

const makeState = (over: StateOver = {}): RootState =>
    ({
        app: {
            config: {
                eventTags: JSON.stringify(over.catalog ?? [LAW_FORUM, XO, VIP]),
                requireSaleSource: over.require ?? false,
            },
            bitrix: {
                from: over.from ?? 'company',
                company: { ID: '700' },
                deal: over.placementDeal ?? { ID: '50', CATEGORY_ID: '1' },
                lead: null,
            },
        },
        portal: {
            portal: {
                bitrixDeal: {
                    categories: [{ code: 'sales_presentation', bitrixId: '9' }],
                },
            },
        },
        eventReport: {
            report: {
                [EV_REPORT_PROP.WORK_STATUS]: {
                    current: { code: over.workStatus ?? 'success' },
                },
            },
        },
        eventPlan: {
            [EV_PLAN_PROP.TYPE]: {
                items: [],
                current: over.planCode ? { code: over.planCode } : null,
            },
        },
        eventTask: {
            current: over.taskType
                ? { id: undefined, eventType: over.taskType, ufCrmTask: [] }
                : null,
        },
        department: {
            [DEPARTAMENT_STATE_PROP.MODE]: {
                current: { code: over.departmentMode ?? 'sales' },
            },
        },
        eventSale: {
            presDeals: {
                items: [{ ID: '77' }, { ID: '78' }],
                current:
                    over.presDealId != null ? { ID: String(over.presDealId) } : null,
            },
            presRecords: {
                items: over.records ?? [],
                status: over.recordsStatus ?? 'ready',
            },
        },
        saleSource: { eventKey: EVENT_KEY, overrides: over.overrides ?? {} },
    }) as unknown as RootState;

const checked = (state: RootState): string[] =>
    selectSaleSourceOptions(state)
        .filter(option => option.checked)
        .map(option => option.code);

describe('видимость блока', () => {
    it('продажа с источниками в каталоге — блок есть', () => {
        expect(selectIsSaleSourceVisible(makeState())).toBe(true);
        expect(
            selectSaleSourceOptions(makeState()).map(option => option.code),
        ).toEqual(['law_forum', 'sale_src_xo']);
    });

    it('не продажа, лид, нет источников — блока нет', () => {
        expect(selectIsSaleSourceVisible(makeState({ workStatus: 'inJob' }))).toBe(
            false,
        );
        expect(selectIsSaleSourceVisible(makeState({ from: 'lead' }))).toBe(
            false,
        );
        expect(selectIsSaleSourceVisible(makeState({ catalog: [VIP] }))).toBe(
            false,
        );
    });

    it('постпродажа (план или дело «Поставка») и ТМЦ — блока нет', () => {
        expect(
            selectIsSaleSourceVisible(makeState({ planCode: 'supply' })),
        ).toBe(false);
        expect(
            selectIsSaleSourceVisible(makeState({ taskType: 'supply' })),
        ).toBe(false);
        expect(
            selectIsSaleSourceVisible(makeState({ departmentMode: 'tmc' })),
        ).toBe(false);
    });

    it('блок скрыт — отмеченное руками не уходит', () => {
        expect(
            selectReportSaleSources(
                makeState({
                    workStatus: 'fail',
                    overrides: { sale_src_xo: true },
                }),
            ),
        ).toEqual([]);
    });

    it('источников больше пяти — отдельным рядом, иначе в пульте', () => {
        const many = Array.from({ length: 6 }, (_, index) => ({
            code: `src_${index}`,
            title: `Источник ${index}`,
            types: ['sale'],
        }));
        expect(selectSaleSourcePlacement(makeState())).toBe('pult');
        expect(selectSaleSourcePlacement(makeState({ catalog: many }))).toBe(
            'row',
        );
    });
});

describe('обязательность', () => {
    it('настройка включена, ничего не отмечено — не хватает источника', () => {
        const state = makeState({ require: true });
        expect(selectIsSaleSourceRequired(state)).toBe(true);
        expect(selectIsSaleSourceMissing(state)).toBe(true);
    });

    it('отмечен хотя бы один — хватает', () => {
        expect(
            selectIsSaleSourceMissing(
                makeState({ require: true, overrides: { sale_src_xo: true } }),
            ),
        ).toBe(false);
    });

    it('постпродажа и выключенная настройка — не обязателен', () => {
        expect(
            selectIsSaleSourceMissing(
                makeState({ require: true, planCode: 'supply' }),
            ),
        ).toBe(false);
        expect(selectIsSaleSourceMissing(makeState({ require: false }))).toBe(
            false,
        );
    });
});

describe('предвыбор по проведённым презентациям', () => {
    const records: PresentationDoneRecord[] = [
        { id: 1, bindings: ['CO_700', 'D_50', 'D_77'], tags: ['law_forum'] },
    ];

    it('источник с презентации отмечен и уходит в отчёт', () => {
        const state = makeState({ records });
        expect(checked(state)).toEqual(['law_forum']);
        expect(selectReportSaleSources(state)).toEqual(['law_forum']);
    });

    it('ручная отметка сильнее предвыбора', () => {
        expect(
            checked(makeState({ records, overrides: { law_forum: false } })),
        ).toEqual([]);
    });

    it('чтение упало или ещё идёт — без предвыбора и без падения', () => {
        expect(checked(makeState({ records, recordsStatus: 'error' }))).toEqual(
            [],
        );
        expect(
            checked(makeState({ records, recordsStatus: 'loading' })),
        ).toEqual([]);
    });

    it('выбрана другая сделка презентации без записей — уровень основной', () => {
        expect(checked(makeState({ records, presDealId: 78 }))).toEqual([
            'law_forum',
        ]);
    });

    it('читать записи — только если есть источник с двумя ролями', () => {
        expect(selectSaleSourceNeedsPreset(makeState())).toBe(true);
        expect(
            selectSaleSourceNeedsPreset(makeState({ catalog: [XO, VIP] })),
        ).toBe(false);
    });
});

describe('к чему относится продажа', () => {
    it('сделка встройки — основная; сделка воронки презентаций — нет', () => {
        expect(selectSaleSourceScope(makeState({ presDealId: 77 }))).toEqual({
            presDealId: 77,
            baseDealIds: [50],
        });
        expect(
            selectSaleSourceScope(
                makeState({ placementDeal: { ID: '77', CATEGORY_ID: '9' } }),
            ).baseDealIds,
        ).toEqual([]);
    });
});
