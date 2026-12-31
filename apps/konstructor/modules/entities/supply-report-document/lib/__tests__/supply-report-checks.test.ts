import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import type { SupplyReportFieldsConfig } from '../../../app-settings';
import { SUPPLY_REPORT_DEAL_FIELDS } from '../../../contract-document';
import { rootStateWith, withClientType } from '../../../document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import type { SupplyFormItem } from '../../model/dto';
import { selectSupplyCompanyFields } from '../../model/report-fields.selectors';
import type { SupplyFormStatus } from '../../model/types';
import { buildSupplyReportGenerateRequest } from '../build-supply-report-request';
import { selectSupplyReadiness } from '../select-supply-readiness';
import { supplyReportBlocker, supplyReportValidationErrors } from '../supply-report-checks';

const main = garantRowOf('general_main', 'main', 'buh', compositionOf('buh'));

const item = (code: string, name: string, value = ''): SupplyFormItem =>
    ({
        type: 'string',
        code,
        name,
        value,
        isRequired: true,
        isActive: true,
        isDisable: false,
        order: 0,
        group: 'supply',
    }) as unknown as SupplyFormItem;

const SALE_DATE = item('sale_date', 'Дата продажи', '2026-12-31');
const EMPTY_SITUATION = item('situation_comments', 'Описание ситуации');
const SITUATION = item('situation_comments', 'Описание ситуации', 'Клиент переходит с другой системы');

/** Все поля «Сделки и поставки» заполнены. */
const DEAL_VALUES = Object.fromEntries(SUPPLY_REPORT_DEAL_FIELDS.map(field => [field.code, '2027-01-01']));

const stateOf = (
    config: Partial<SupplyReportFieldsConfig>,
    items: SupplyFormItem[] = [SALE_DATE, EMPTY_SITUATION],
    over: { dealFields?: Record<string, string>; formStatus?: SupplyFormStatus } = {},
): RootState => {
    const base = rootStateWith(syncedGeneral([main]));
    const { config: settings } = base.appSettings;
    return {
        ...base,
        appSettings: {
            ...base.appSettings,
            config: { ...settings, supplyReport: { ...settings.supplyReport, ...config } },
        },
        contractDocument: { ...base.contractDocument, dealFields: over.dealFields ?? DEAL_VALUES },
        supplyReport: { ...base.supplyReport, items, formStatus: over.formStatus ?? 'ready' },
    };
};

describe('пустые обязательные поля отчёта: строгость портала', () => {
    it('предупреждать: отчёт формируется, пустое поле названо', () => {
        const state = stateOf({ requiredMode: 'warn' });
        expect(supplyReportBlocker(state)).toBeNull();
        expect(supplyReportValidationErrors(state)).toContain('Описание ситуации');
        expect(buildSupplyReportGenerateRequest(state)).not.toBeNull();
    });

    it('не пропускать: отчёт закрыт, пока поля сделки и формы пусты', () => {
        const state = stateOf({ requiredMode: 'block' }, undefined, {
            dealFields: { ...DEAL_VALUES, supply_date: ' ' },
        });
        expect(supplyReportBlocker(state)).toBe('Заполните обязательные поля: Дата поставки; Описание ситуации');
        expect(buildSupplyReportGenerateRequest(state)).toBeNull();
    });

    it('не пропускать: всё заполнено — реквизиты клиента отчёт не закрывают', () => {
        const state = stateOf({ requiredMode: 'block' }, [SALE_DATE, SITUATION]);
        expect(supplyReportValidationErrors(state)).toEqual(['Реквизиты клиента не выбраны']);
        expect(supplyReportBlocker(state)).toBeNull();
    });

    it('не пропускать: форма ещё читается или не загрузилась — заполненность неизвестна', () => {
        const blockerOf = (formStatus: SupplyFormStatus) =>
            supplyReportBlocker(stateOf({ requiredMode: 'block' }, [], { formStatus }));
        expect(blockerOf('loading')).toBe('Форма «Поставка» ещё загружается');
        expect(blockerOf('error')).toBe('Форма «Поставка» не загрузилась: откройте отчёт ещё раз');
    });

    it('не пропускать: слепок портала не загрузился — форму ждать бесполезно', () => {
        const state = stateOf({ requiredMode: 'block' }, [], { formStatus: 'idle' });
        const failed: RootState = { ...state, portal: { ...state.portal, current: null, status: 'failed' } };
        expect(supplyReportBlocker(failed)).toBe('Настройки портала не загрузились: обновите конструктор');
    });

    it('номера договора и счёта названы раздельно: поле у обоих — «Дата и номер»', () => {
        const items = [item('contract_number', 'Дата и номер'), item('invoice_number', 'Дата и номер')];
        expect(supplyReportBlocker(stateOf({ requiredMode: 'block' }, items))).toBe(
            'Заполните обязательные поля: Дата и номер договора; Дата и номер счёта',
        );
    });
});

describe('скрытые порталом поля отчёта', () => {
    const config = {
        requiredMode: 'block' as const,
        hiddenFields: ['situation_comments', 'supply_date'],
    };
    const state = stateOf(config, undefined, { dealFields: { ...DEAL_VALUES, supply_date: '' } });

    it('их не требуют', () => {
        expect(supplyReportBlocker(state)).toBeNull();
        expect(supplyReportValidationErrors(state)).toEqual(['Реквизиты клиента не выбраны']);
    });

    it('в отчёт поле формы уходит, как раньше', () => {
        const codes = buildSupplyReportGenerateRequest(state)?.supplyReport?.map(field => field.code);
        expect(codes).toEqual(['sale_date', 'situation_comments']);
    });
});

describe('поля компании в отчёте', () => {
    const config = { requiredMode: 'block' as const, companyFields: ['op_client_type'] };

    it('включённое пустое поле закрывает отчёт и видно в списке готовности', () => {
        const state = withClientType(stateOf(config, [SALE_DATE, SITUATION]), null);
        expect(supplyReportBlocker(state)).toBe('Заполните обязательные поля: Особенности оплаты клиентом счетов');
        expect(selectSupplyReadiness(state).find(row => row.id === 'company')).toMatchObject({
            label: 'Клиент',
            isDone: false,
            text: 'заполнено 0 из 1',
        });
    });

    it('поле заполнено — отчёт открыт', () => {
        const state = stateOf(config, [SALE_DATE, SITUATION]);
        expect(supplyReportBlocker(state)).toBeNull();
        expect(selectSupplyReadiness(state).find(row => row.id === 'company')?.isDone).toBe(true);
    });

    it('в компании значение, которого нет в слепке портала, — поле заполнено', () => {
        const state = withClientType(stateOf(config, [SALE_DATE, SITUATION]), null);
        const company = { ID: '1', UF_CRM_OP_CLIENT_TYPE: '28233' } as unknown as RootState['app']['bitrix']['company'];
        const known: RootState = { ...state, app: { ...state.app, bitrix: { ...state.app.bitrix, company } } };
        expect(selectSupplyCompanyFields(known)).toMatchObject([{ value: null, isUnknownValue: true }]);
        expect(supplyReportBlocker(known)).toBeNull();
        expect(selectSupplyReadiness(known).find(row => row.id === 'company')?.isDone).toBe(true);
    });

    it('портал полей не включал — строки «Клиент» нет', () => {
        expect(selectSupplyReadiness(stateOf({})).some(row => row.id === 'company')).toBe(false);
    });
});
