import { describe, expect, it } from 'vitest';
import { DEFAULT_KONSTRUCTOR_APP_CONFIG, type SupplyReportFieldsConfig } from '../../../app-settings';
import { SUPPLY_REPORT_DEAL_FIELDS } from '../../../contract-document';
import type { SupplyFormItem } from '../../model/dto';
import {
    buildSupplyCompanyFields,
    companyFieldsProgress,
    missingCompanyFields,
} from '../supply-company-fields.util';
import { configuredDealFields, configuredSupplyItems } from '../supply-report-fields.util';

const DEFAULTS = DEFAULT_KONSTRUCTOR_APP_CONFIG.supplyReport;
const configOf = (over: Partial<SupplyReportFieldsConfig>): SupplyReportFieldsConfig => ({ ...DEFAULTS, ...over });

const codesOf = (fields: readonly { code: string }[]) => fields.map(field => field.code);
const requiredCodesOf = (fields: readonly { code: string; required: boolean }[]) =>
    codesOf(fields.filter(field => field.required));

describe('поля «Сделка и поставка» по настройке портала', () => {
    it('настроек ещё нет ни у портала, ни у бэка: поля и звёздочки прежние', () => {
        expect(configuredDealFields(SUPPLY_REPORT_DEAL_FIELDS, DEFAULTS)).toEqual(SUPPLY_REPORT_DEAL_FIELDS);
    });

    it('скрытых полей на экране нет, порядок остальных прежний', () => {
        const fields = configuredDealFields(
            SUPPLY_REPORT_DEAL_FIELDS,
            configOf({ hiddenFields: ['contract_present_start', 'contract_present_end'] }),
        );
        expect(codesOf(fields)).toEqual(
            codesOf(SUPPLY_REPORT_DEAL_FIELDS).filter(code => !code.startsWith('contract_present')),
        );
    });

    it('обязательны ровно те поля, которые назвал портал; пустой список — ни одного', () => {
        const chosen = configOf({ requiredFields: ['contract_present_start', 'supply_date'] });
        expect(requiredCodesOf(configuredDealFields(SUPPLY_REPORT_DEAL_FIELDS, chosen)).sort()).toEqual([
            'contract_present_start',
            'supply_date',
        ]);
        expect(
            requiredCodesOf(configuredDealFields(SUPPLY_REPORT_DEAL_FIELDS, configOf({ requiredFields: [] }))),
        ).toEqual([]);
    });
});

describe('поля формы «Поставка» по настройке портала', () => {
    it('скрытые уходят с экрана, звёздочка остаётся той, что прислал бэк', () => {
        const items = [
            { code: 'sale_date', isRequired: true },
            { code: 'situation_comments', isRequired: true },
        ] as SupplyFormItem[];
        expect(configuredSupplyItems(items, configOf({ hiddenFields: ['situation_comments'] }))).toEqual([items[0]]);
        expect(configuredSupplyItems(items, configOf({ requiredFields: [] }))).toEqual(items);
    });
});

describe('поля компании в блоке «Клиент»', () => {
    const select = (code: string, items: { code: string; name: string; bitrixId: number }[]) => ({
        code,
        bitrixId: code.toUpperCase(),
        items,
    });
    const portalFields = [
        select('supply_information', [{ code: 'known', name: 'Работал раньше', bitrixId: 61 }]),
        select('op_client_type', [
            { code: 'commerc', name: 'Коммерческие', bitrixId: 31 },
            { code: 'state', name: 'Бюджетники', bitrixId: 32 },
        ]),
        select('op_category', [{ code: 'rich', name: 'Платит вовремя', bitrixId: 41 }]),
        // поле завели без вариантов: выбирать нечего
        select('op_concurents', []),
    ] as unknown as Parameters<typeof buildSupplyCompanyFields>[0];
    const company = { ID: 7, UF_CRM_OP_CLIENT_TYPE: '32', UF_CRM_OP_CATEGORY: '' };
    const all = ['supply_information', 'op_concurents', 'op_category', 'op_source_select', 'op_client_type'];

    it('по умолчанию полей нет', () => {
        expect(buildSupplyCompanyFields(portalFields, company, DEFAULTS)).toEqual([]);
    });

    it('видны включённые поля, которые есть на портале; порядок экрана, значение из компании', () => {
        const fields = buildSupplyCompanyFields(portalFields, company, configOf({ companyFields: all }));
        expect(codesOf(fields)).toEqual(['op_client_type', 'op_category', 'supply_information']);
        expect(fields[0]).toEqual({
            code: 'op_client_type',
            label: 'Особенности оплаты клиентом счетов',
            required: true,
            value: 'state',
            isUnknownValue: false,
            options: [
                { code: 'commerc', name: 'Коммерческие' },
                { code: 'state', name: 'Бюджетники' },
            ],
        });
        expect(fields[1]?.value).toBeNull();
    });

    it('компании нет — записать некуда, полей нет', () => {
        expect(buildSupplyCompanyFields(portalFields, null, configOf({ companyFields: all }))).toEqual([]);
    });

    it('незаполненные обязательные названы и посчитаны; портал снял звёздочку — поле не требуется', () => {
        const fields = buildSupplyCompanyFields(portalFields, company, configOf({ companyFields: all }));
        expect(missingCompanyFields(fields)).toEqual(['Финансы клиента', 'Что известно']);
        expect(companyFieldsProgress(fields)).toEqual({ filled: 1, total: 3 });

        const relaxed = buildSupplyCompanyFields(
            portalFields,
            company,
            configOf({ companyFields: all, requiredFields: ['op_category'] }),
        );
        expect(missingCompanyFields(relaxed)).toEqual(['Финансы клиента']);
        expect(companyFieldsProgress(relaxed)).toEqual({ filled: 0, total: 1 });
    });
});
