import { FlowTransport as BitrixService } from '../ports/flow-transport.port';
import { FlowPortalSource as PortalModel } from '../ports/flow-portal.port';
import { EventReportContext } from '../services/context/event-report.context';
import { SalesBaseDealService } from '../services/deal/sales-base-deal.service';

// Пакетная адаптация бэковой спеки: у пакета обновление основной сделки
// кладётся прямо в пачку (deal.update), у бэка — в pendingUpdate; поле
// сделки ищется двумя методами порта вместо getDealFieldBitrixIdByCode.
vi.mock('../services/entity/event-report-entity-fields.model', () => ({
    EDealRole: { BASE: 'base' },
    EventReportEntityFieldsModel: vi.fn().mockImplementation(() => ({
        toFields: () => ({}),
    })),
}));

vi.mock('../services/deal/deal-target-stage.calculator', () => ({
    composeStageId: (category: string, stage: string) =>
        `C${category}:${stage}`,
    detectEventFromBaseStage: () => null,
    getSalesBaseTargetStageCode: () => 'WON',
}));

/**
 * Источники продажи в основной сделке (21.12.2026): при продаже коды
 * выбранных источников (`sale.sources`, в порядке каталога) пишутся в
 * `op_sale_source` через запятую — их читают «Финансы → Продажи». Не
 * выбраны — поле не трогаем; поля нет на портале — пропуск.
 */
const CATALOG = [
    { code: 'law_forum', title: 'Юрфорум', types: ['presentation', 'sale'] },
    { code: 'sale_src_xo', title: 'ХО', types: ['sale'] },
    { code: 'vip', title: 'VIP', types: [] },
];

const makeContext = (over: {
    isSuccessSale?: boolean;
    sources?: string[];
    tags?: string[];
}): EventReportContext =>
    ({
        isPostSale: false,
        isSuccessSale: over.isSuccessSale ?? true,
        isFail: false,
        isNoCall: false,
        ownerLinkFields: {},
        stageRuleSettings: {},
        workResponsibleId: 433,
        company: null,
        lead: null,
        ownerDeal: null,
        ownerDealContactIds: [],
        planContact: null,
        reportContact: null,
        currentBaseDeal: { ID: 110153, STAGE_ID: 'C31:NEW' },
        dto: { report: { tags: over.tags }, sale: { sources: over.sources } },
        kpiSigns: { tagCatalog: CATALOG, clientType: null },
    }) as unknown as EventReportContext;

const makeService = (fieldId = 'UF_CRM_OP_SALE_SOURCE') => {
    const update = vi.fn();
    const service = new SalesBaseDealService(
        { batch: { deal: { set: vi.fn(), update } } } as unknown as BitrixService,
        {
            getDealCategoryByCode: () => ({ bitrixId: 31, stages: [] }),
            getEntityFieldByCode: (entity: string, code: string) =>
                entity === 'deal' && code === 'op_sale_source' && fieldId
                    ? { code, bitrixId: fieldId, items: [] }
                    : undefined,
            getFieldBitrixId: (field: { bitrixId: string }) => field.bitrixId,
        } as unknown as PortalModel,
    );
    /** Поля обновления основной сделки из пачки. */
    const fields = (): Record<string, unknown> =>
        (update.mock.calls[0]?.[2] ?? {}) as Record<string, unknown>;
    return { service, fields };
};

describe('SalesBaseDealService: источники продажи', () => {
    it('продажа с источниками — коды через запятую в порядке каталога', () => {
        const { service, fields } = makeService();
        service.queue(
            makeContext({ sources: ['sale_src_xo', 'law_forum', 'vip'] }),
        );

        expect(fields()).toMatchObject({
            UF_CRM_OP_SALE_SOURCE: 'law_forum,sale_src_xo',
        });
    });

    it('источник берётся только из sale.sources, не из report.tags', () => {
        const { service, fields } = makeService();
        service.queue(makeContext({ tags: ['law_forum', 'sale_src_xo'] }));

        expect(fields().UF_CRM_OP_SALE_SOURCE).toBeUndefined();
    });

    it('источники не выбраны — поле сделки не трогаем', () => {
        const { service, fields } = makeService();
        service.queue(makeContext({ sources: [] }));

        expect(fields().UF_CRM_OP_SALE_SOURCE).toBeUndefined();
    });

    it('не продажа — источники не пишутся', () => {
        const { service, fields } = makeService();
        service.queue(
            makeContext({ isSuccessSale: false, sources: ['sale_src_xo'] }),
        );

        expect(fields().UF_CRM_OP_SALE_SOURCE).toBeUndefined();
    });

    it('поля на портале нет — пропуск без ошибки', () => {
        const { service, fields } = makeService('');
        service.queue(makeContext({ sources: ['sale_src_xo'] }));

        // vitest не принимает пустой путь в toHaveProperty — ключи напрямую
        expect(Object.keys(fields())).not.toContain('');
    });
});
