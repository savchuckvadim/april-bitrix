import { describe, expect, it } from 'vitest';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import type { CrmContact } from '@workspace/crm-contacts';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import type { PBXField } from '../../../portal';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { catalog, compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { COMPLECT_MODE, type ComplectVariantRecordDto } from '../../../complect-variant/model/dto';
import { createSet } from '../../../row-set';
import { recordOf, snapshotRowsOf, variantItems } from '../../../offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariants } from '../../../offer-document/lib/__fixtures__/variants-state';
import { withSpecification } from '../__fixtures__/supply-specification';
import { withSupplyProcess } from '../__fixtures__/supply-process';
import {
    buildInitSupplyRequest,
    buildSupplyReportGenerateRequest,
    selectSupplyManagerId,
} from '../build-supply-report-request';
import { supplyReportBlocker } from '../supply-report-checks';

/** Режим «Все варианты»: незакрытых два и больше — в заявку и в блокер идут все. */
const together = (records: ComplectVariantRecordDto[], openVariantSmartId: number | null = null) =>
    withSpecification(
        rootStateWithVariants(records, variantItems, undefined, {
            mode: COMPLECT_MODE.multi_contract,
            openVariantSmartId,
        }),
    );

/** Режим «Только открытый вариант»: участник один, открытый вариант. */
const oneByOne = (records: ComplectVariantRecordDto[], openVariantSmartId: number | null) =>
    withSpecification(
        rootStateWithVariants(records, variantItems, undefined, { mode: COMPLECT_MODE.compare, openVariantSmartId }),
    );

/** Формат отчёта: Word по умолчанию, PDF по выбору менеджера уходит в запрос сборки. */
describe('отчёт о поставке: формат в запросе generate-document', () => {
    const main = garantRowOf('general_main', 'main', 'buh', compositionOf('buh', { infoblocks: ['rus', 'reg'], regions: ['stv'] }));
    const stateWith = (format?: 'docx' | 'pdf') => {
        const state = rootStateWith(syncedGeneral([main]));
        return format ? { ...state, supplyReport: { ...state.supplyReport, format } } : state;
    };

    it('по умолчанию Word', () => {
        expect(buildSupplyReportGenerateRequest(stateWith())?.format).toBe('docx');
    });

    it('выбранный PDF уходит в запрос', () => {
        expect(buildSupplyReportGenerateRequest(stateWith('pdf'))?.format).toBe('pdf');
        expect(buildSupplyReportGenerateRequest(stateWith('docx'))?.format).toBe('docx');
    });

    it('формат не уходит в заявку init-supply: он нужен только сборке отчёта', () => {
        const request = buildInitSupplyRequest(withSupplyProcess(stateWith('pdf')), 'https://file', []);
        expect(request).not.toBeNull();
        expect(request).not.toHaveProperty('format');
    });
});

/** Отчёт о поставке по общему набору: регионы и группы инфоблоков — по наполнению всех комплектов. */
describe('отчёт о поставке: наполнение общего набора', () => {
    const main = garantRowOf('general_main', 'main', 'buh', compositionOf('buh', { infoblocks: ['rus', 'reg'], regions: ['stv'] }));
    const additional = garantRowOf(
        'general_additional',
        'additional',
        'ur',
        compositionOf('ur', { infoblocks: ['rus', 'la', 'reg'], regions: ['spb'] }),
    );

    it('регионы главной и дополнительной строк, инфоблоки без повторов', () => {
        const request = buildSupplyReportGenerateRequest(rootStateWith(syncedGeneral([main, additional])));
        expect(request?.regions.inComplect.map(region => region.name)).toEqual(['stv', 'spb']);
        const codes = request?.complect.flatMap(group => group.value.map(item => item.code)) ?? [];
        expect(codes.filter(code => code === 'rus')).toHaveLength(1);
        expect(codes).toContain('la');
    });

    it('регион клиента несёт полное название законодательства, не название региона', () => {
        const request = buildSupplyReportGenerateRequest(rootStateWith(syncedGeneral([main])));
        expect(request?.region).toMatchObject({ name: 'stv', title: catalog.regions.byCode['stv']!.title });
        expect(request?.region.infoblock).toBe(catalog.regions.byCode['stv']!.infoblock);
    });

    it('регионы без веса уходят в noWidth, регион клиента считает вес', () => {
        const row = garantRowOf(
            'general_main',
            'main',
            'buh',
            compositionOf('buh', { infoblocks: ['rus', 'reg'], regions: ['stv'], regionsUnweighted: ['spb'] }),
        );
        const request = buildSupplyReportGenerateRequest(rootStateWith(syncedGeneral([row])));
        expect(request?.regions.inComplect.map(region => region.name)).toEqual(['stv']);
        expect(request?.regions.noWidth.map(region => region.name)).toEqual(['spb']);
    });
});

describe('отчёт о поставке: участники-варианты', () => {
    it('участник один, и он открыт — variants из одного элемента', () => {
        const state = together([recordOf(1, 102, 'buh')], 102);
        const request = buildInitSupplyRequest(state, 'https://file', []);
        expect(request?.variants?.map(variant => variant.variantSmartId)).toEqual([102]);
    });

    it('только открытый вариант: в заявку идёт открытый вариант, остальные нет', () => {
        const state = oneByOne([recordOf(1, 102, 'buh'), recordOf(2, 104, 'ur')], 104);
        const request = buildInitSupplyRequest(state, 'https://file', []);
        expect(request?.variants?.map(variant => variant.variantSmartId)).toEqual([104]);
    });

    it('только открытый вариант, открытого нет: поле variants не отправляется', () => {
        const state = oneByOne([recordOf(1, 102, 'buh'), recordOf(2, 104, 'ur')], null);
        const request = buildInitSupplyRequest(state, 'https://file', []);
        expect(request).not.toBeNull();
        expect(request?.variants).toBeUndefined();
    });

    it('только открытый вариант: нечитаемый слепок неоткрытого варианта отчёт не блокирует', () => {
        const state = oneByOne([recordOf(1, 102, 'buh'), recordOf(2, 104, 'ur', '{broken')], 102);
        expect(supplyReportBlocker(state)).toBeNull();
    });

    it('несколько участников — все уходят в variants', () => {
        const state = together([recordOf(1, 102, 'buh'), recordOf(2, 104, 'ur')]);
        const request = buildInitSupplyRequest(state, 'https://file', []);
        expect(request?.variants?.map(variant => variant.variantSmartId)).toEqual([102, 104]);
    });

    it('вариантов нет — поле variants не отправляется', () => {
        const state = together([]);
        const request = buildInitSupplyRequest(state, 'https://file', []);
        expect(request).not.toBeNull();
        expect(request?.variants).toBeUndefined();
    });

    it('нечитаемый слепок участника блокирует отчёт и называет вариант', () => {
        const state = together([recordOf(1, 102, 'buh', '{broken'), recordOf(2, 104, 'ur')], 104);
        expect(supplyReportBlocker(state)).toBe(
            'Вариант «Юристу» нельзя включить в документ: слепок не читается. ' +
                'Откройте вариант и сохраните его заново или отклоните его',
        );
        expect(buildSupplyReportGenerateRequest(state)).toBeNull();
    });

    it('участник без главной строки блокирует отчёт', () => {
        const empty = snapshotRowsOf(createSet('general', 'general'));
        const state = together([recordOf(1, 102, 'buh', empty), recordOf(2, 104, 'ur')], 104);
        const blocker = supplyReportBlocker(state);
        expect(blocker).toContain('Вариант «Юристу» нельзя включить в документ');
        expect(blocker).toContain('нет главной строки комплекта');
    });

    it('без заявки (галка выключена, это умолчание) отчёт всё равно печатает варианты: нечитаемый его блокирует', () => {
        const state = together([recordOf(1, 102, 'buh', '{broken'), recordOf(2, 104, 'ur')], 104);
        expect(state.supplyReport.needProcess).toBe(false);
        expect(supplyReportBlocker(state)).toContain('Вариант «Юристу» нельзя включить в документ');
    });

    it('читаемые участники не блокируют отчёт', () => {
        const state = together([recordOf(1, 102, 'buh'), recordOf(2, 104, 'ur')]);
        expect(supplyReportBlocker(state)).toBeNull();
    });
});

/** Контакты сделки и компании: в отчёт с признаками, в заявку RPA только ID. */
describe('отчёт о поставке: контакты сделки и компании', () => {
    const lprField = {
        bitrixCamelId: 'ORK_LPR',
        bitrixId: 'ORK_LPR',
        code: 'ork_is_lpr',
        entity_id: 1,
        id: 1,
        name: 'ОРК Принятие решений',
        parent_type: 'contact',
        title: 'ОРК Принятие решений',
        type: 'enumeration',
        items: [{ bitrixId: 103, bitrixfield_id: 1, code: 'lpr', id: 1, name: 'ЛПР', title: 'ЛПР' }],
    };
    const contact = (id: number, origin: CrmContact['origin'], traits: CrmContact['traits'] = {}): CrmContact => ({
        id,
        lastName: `Фам${id}`,
        name: 'Имя',
        secondName: '',
        post: 'Директор',
        comments: '',
        phones: [{ id: `p${id}`, value: `+7900000000${id}`, type: 'WORK' }],
        emails: [],
        traits,
        origin,
    });
    /** Состояние с контактами в слайсе и признаками в слепке портала. */
    const withContacts = <T extends ReturnType<typeof rootStateWith>>(
        base: T,
        items: CrmContact[],
        status: 'ready' | 'loading' = 'ready',
    ): T => ({
        ...base,
        crmContact: { ...base.crmContact, items, status },
        portal: {
            ...base.portal,
            current: { ...base.portal.current, contact: { bitrixfields: [lprField] } } as never,
        },
    });

    const main = garantRowOf('general_main', 'main', 'buh', compositionOf('buh', { infoblocks: ['rus', 'reg'], regions: ['stv'] }));

    it('в отчёт идут контакты и сделки, и компании; признаки в форме field/current', () => {
        const state = withContacts(rootStateWith(syncedGeneral([main])), [
            contact(1, 'deal', { ork_is_lpr: 'lpr' }),
            contact(2, 'company'),
        ]);
        const request = buildSupplyReportGenerateRequest(state);
        expect(request?.bxContacts).toEqual([
            {
                contact: { NAME: 'Фам1 Имя', POST: 'Директор', COMMENTS: '', PHONE: [{ VALUE: '+79000000001' }] },
                fields: [
                    {
                        field: { code: 'ork_is_lpr', title: 'ОРК Принятие решений' },
                        current: { code: 'lpr', title: 'ЛПР' },
                    },
                ],
            },
            {
                contact: { NAME: 'Фам2 Имя', POST: 'Директор', COMMENTS: '', PHONE: [{ VALUE: '+79000000002' }] },
                fields: [],
            },
        ]);
    });

    it('у клиента нет контактов: bxContacts пуст, отчёт не блокируется', () => {
        const state = withContacts(rootStateWith(syncedGeneral([main])), []);
        expect(buildSupplyReportGenerateRequest(state)?.bxContacts).toEqual([]);
    });

    it('в заявку RPA уходят ID всех контактов', () => {
        const state = withContacts(together([recordOf(1, 102, 'buh')]), [contact(7, 'deal'), contact(8, 'company')]);
        expect(buildInitSupplyRequest(state, 'https://file', [])?.bxContacts).toEqual([{ ID: '7' }, { ID: '8' }]);
    });

    it('пока контакты загружаются, отчёт не формируется', () => {
        const state = withContacts(rootStateWith(syncedGeneral([main])), [], 'loading');
        expect(supplyReportBlocker(state)).toBe('Контакты ещё загружаются');
        expect(buildSupplyReportGenerateRequest(state)).toBeNull();
    });
});

/**
 * Строка «Менеджер» отчёта — поле компании «Менеджер ОП» (manager_op), в нём ID
 * сотрудника. Имя, прочитанное при формировании, заменяет ID в печати; без
 * имени печатается значение поля, как раньше. Заявка RPA всегда получает ID.
 */
describe('отчёт о поставке: «Менеджер ОП» именем', () => {
    const main = garantRowOf('general_main', 'main', 'buh', compositionOf('buh'));
    const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
    const managerField = { code: 'manager_op', bitrixId: 'MANAGER_OP', type: 'employee', items: [] } as unknown as PBXField;

    /** Компания с «Менеджером ОП» = сотрудник 7, сделка с ответственным 12. */
    const stateOf = (): RootState => {
        const base = rootStateWith(syncedGeneral([main]));
        const portal = base.portal.current!;
        const company = { ...base.app.bitrix.company, UF_CRM_MANAGER_OP: '7' } as RootState['app']['bitrix']['company'];
        const deal = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
        return {
            ...base,
            portal: {
                ...base.portal,
                current: { ...portal, company: { ...portal.company!, bitrixfields: [...portal.company!.bitrixfields, managerField] } },
            },
            app: appReducer(
                base.app,
                appActions.setAppData({ domain: base.app.domain, user, deal, company, dealId: base.app.dealId }),
            ),
        };
    };

    /** Значение поля компании в payload по коду: форма поля бэку свободная. */
    const managerOf = (items: unknown): unknown =>
        (items as Record<string, { current?: unknown } | undefined> | undefined)?.['manager_op']?.current;

    it('ID «Менеджера ОП» берётся из поля компании', () => {
        expect(selectSupplyManagerId(stateOf())).toBe(7);
    });

    it('имя прочитано — в печать идёт имя «Менеджера ОП», ответственный сделки не подставляется', () => {
        const request = buildSupplyReportGenerateRequest(stateOf(), 'Сергей Менеджеров');
        expect(managerOf(request?.bxCompanyItems)).toBe('Сергей Менеджеров');
    });

    it('имени нет — печатается значение поля, как раньше', () => {
        expect(managerOf(buildSupplyReportGenerateRequest(stateOf())?.bxCompanyItems)).toBe('7');
    });

    it('заявка RPA получает значение компании (ID сотрудника)', () => {
        const request = buildInitSupplyRequest(withSupplyProcess(stateOf()), 'https://file', []);
        expect(managerOf(request?.bxCompanyItems)).toBe('7');
    });
});
