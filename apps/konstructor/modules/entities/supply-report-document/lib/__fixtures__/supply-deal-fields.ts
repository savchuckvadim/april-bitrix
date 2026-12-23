import type { PBXField, PBXFieldItem } from '@workspace/pbx';
import type { SupplyFormItem, SupplyFormSelectItem } from '../../model/dto';

/**
 * Блок «Поставка» и поля сделки april-garant с теми же кодами (слепок портала
 * `front/portal/parts`, 23.12.2026): форма бэка и куда её поля ложатся.
 */

const enumItem = (code: string, name: string, bitrixId: number): PBXFieldItem => ({
    id: bitrixId,
    bitrixfield_id: 0,
    code,
    name,
    title: name,
    bitrixId,
});

const dealField = (code: string, type: string, items: PBXFieldItem[] = []): PBXField => ({
    id: 0,
    code,
    name: code,
    title: code,
    type,
    bitrixId: code.toUpperCase(),
    bitrixCamelId: '',
    entity_id: 1,
    parent_type: 'rpa_supply',
    items,
});

/** Поля сделки april-garant: даты, списки «Да / Нет», номера, результаты, файлы. */
export const GARANT_SUPPLY_DEAL_FIELDS: PBXField[] = [
    dealField('sale_date', 'datetime'),
    dealField('client_call_date', 'datetime'),
    dealField('is_contract_done', 'enumeration', [enumItem('yes', 'Да', 10694), enumItem('no', 'Нет', 10696)]),
    dealField('contract_number', 'string'),
    dealField('contract_result', 'enumeration', [
        enumItem('in_progress', 'На подписи у клиента', 10698),
        enumItem('done', 'Подписан', 10700),
        enumItem('edo', 'ЭДОм', 10702),
        enumItem('scan', 'Скан', 10704),
    ]),
    dealField('is_invoice_done', 'enumeration', [enumItem('yes', 'Да', 10706), enumItem('no', 'Нет', 10708)]),
    dealField('invoice_number', 'string'),
    dealField('invoice_result', 'enumeration', [enumItem('done', 'Оплачен', 10710), enumItem('in_work', 'На оплате', 10712)]),
    dealField('situation_comments', 'string'),
    dealField('current_contract', 'file'),
    dealField('current_invoice', 'file'),
];

export const option = (code: string, name: string, id = 0): SupplyFormSelectItem => ({ id, code, name, title: name });

export const YES = option('yes', 'Да', 0);
export const NO = option('no', 'Нет', 1);

export const formItem = (code: string, over: Partial<SupplyFormItem> = {}): SupplyFormItem =>
    ({
        type: 'string',
        name: code,
        value: '',
        isRequired: false,
        code,
        group: 'supply',
        isActive: true,
        isDisable: false,
        order: 0,
        includes: ['org', 'org_state', 'ip', 'fiz'],
        supplies: ['internet', 'proxima'],
        contractType: ['service', 'lic', 'abon', 'key'],
        ...over,
    }) as SupplyFormItem;

/** Видимая часть формы бэка: умолчания как в `supply-report-form.ts`. */
export const supplyFormItems = (): SupplyFormItem[] => [
    formItem('sale_date', { type: 'date', isRequired: true, order: 0 }),
    formItem('client_call_date', { type: 'date', isRequired: true, order: 2 }),
    formItem('is_contract_done', {
        type: 'select',
        isRequired: true,
        component: 'contract',
        order: 6,
        items: [YES, NO],
        value: { ...NO },
    }),
    formItem('contract_number', { component: 'contract', isActive: false, order: 7 }),
    formItem('contract_result', {
        type: 'select',
        component: 'contract',
        isActive: false,
        order: 8,
        items: [option('in_progress', 'На подписи у клиента'), option('done', 'Подписан', 1), option('edo', 'ЭДОм', 2)],
        value: { ...option('in_progress', 'На подписи у клиента') },
    }),
    formItem('current_contract', { type: 'file', component: 'contract', isActive: false, order: 7 }),
    formItem('is_invoice_done', {
        type: 'select',
        isRequired: true,
        component: 'invoice',
        order: 9,
        items: [YES, NO],
        value: { ...NO },
    }),
    formItem('invoice_number', { component: 'invoice', isActive: false, order: 10 }),
    formItem('invoice_result', {
        type: 'select',
        component: 'invoice',
        isActive: false,
        order: 11,
        items: [option('done', 'Оплачен'), option('in_progress', 'На оплате', 1)],
        value: { ...option('done', 'Оплачен') },
    }),
    formItem('current_invoice', { type: 'file', component: 'invoice', isActive: false, order: 10 }),
    formItem('situation_comments', { type: 'text', isRequired: true, order: 14 }),
];

export const SUPPLY_SCOPE = { clientType: 'org', contractType: 'service', supplyType: 'internet' } as const;
