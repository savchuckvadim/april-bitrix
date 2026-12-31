import { describe, expect, it } from 'vitest';
import type { SupplyFormItem } from '../../model/dto';
import {
    groupSupplyItems,
    missingSupplyFields,
    selectItemToValue,
    visibleSupplyItems,
} from '../supply-form.util';
import {
    SUPPLY_NUMBER_PLACEHOLDER,
    defaultSupplyNumber,
    supplyFieldPlaceholder,
    supplyNumberDefaultPatch,
    type SupplyNumberSources,
} from '../supply-number-defaults.util';

const option = (code: string, name: string) => ({ id: 0, code, name, title: name });
const YES = option('yes', 'Да');
const NO = option('no', 'Нет');

const item = (code: string, over: Partial<SupplyFormItem> = {}): SupplyFormItem =>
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

const scope = { clientType: 'org', contractType: 'service', supplyType: 'internet' } as const;

/** Форма как её отдаёт бэк: триггеры активны, зависимые поля групп — нет (isActive=false). */
const formWith = (contract: 'yes' | 'no', invoice: 'yes' | 'no'): SupplyFormItem[] => [
    item('sale_date', { type: 'date', component: 'base_one', order: 0 }),
    item('in_ork', { type: 'select', isActive: false, order: 2, items: [YES, NO], value: selectItemToValue(NO) }),
    item('is_contract_done', {
        type: 'select',
        component: 'contract',
        order: 6,
        items: [YES, NO],
        value: selectItemToValue(contract === 'yes' ? YES : NO),
    }),
    item('contract_number', { component: 'contract', order: 7, isActive: false }),
    item('contract_result', {
        type: 'select',
        component: 'contract',
        order: 8,
        isActive: false,
        items: [option('in_progress', 'На подписи у клиента'), option('done', 'Подписан')],
        value: selectItemToValue(option('in_progress', 'На подписи у клиента')),
    }),
    item('current_contract', { type: 'file', component: 'contract', order: 7, isActive: false, value: '' }),
    item('is_invoice_done', {
        type: 'select',
        component: 'invoice',
        order: 9,
        items: [YES, NO],
        value: selectItemToValue(invoice === 'yes' ? YES : NO),
    }),
    item('invoice_number', { component: 'invoice', order: 10, isActive: false }),
    item('invoice_result', {
        type: 'select',
        component: 'invoice',
        order: 11,
        isActive: false,
        items: [option('done', 'Оплачен'), option('in_progress', 'На оплате')],
        value: selectItemToValue(option('done', 'Оплачен')),
    }),
    item('current_invoice', { type: 'file', component: 'invoice', order: 10, isActive: false, value: '' }),
    item('situation_comments', { type: 'text', isRequired: true, order: 14 }),
];

const codes = (items: readonly SupplyFormItem[]) => items.map(entry => entry.code);

describe('форма поставки: зависимые поля открывает ответ «Да»', () => {
    it('«Нет» у обоих вопросов: видны только вопросы, зависимых полей нет', () => {
        expect(codes(visibleSupplyItems(formWith('no', 'no'), scope))).toEqual([
            'sale_date',
            'is_contract_done',
            'is_invoice_done',
            'situation_comments',
        ]);
    });

    it('«Да» у договора: открываются файл, дата и номер, результат договора, хотя бэк отдал их неактивными', () => {
        const visible = visibleSupplyItems(formWith('yes', 'no'), scope);
        expect(codes(visible)).toEqual([
            'sale_date',
            'is_contract_done',
            'contract_number',
            'current_contract',
            'contract_result',
            'is_invoice_done',
            'situation_comments',
        ]);
    });

    it('«Да» у счёта открывает поля счёта и не трогает договор', () => {
        const visible = codes(visibleSupplyItems(formWith('no', 'yes'), scope));
        expect(visible).toEqual(
            expect.arrayContaining(['invoice_number', 'invoice_result', 'current_invoice']),
        );
        expect(visible).not.toContain('contract_number');
    });

    it('неактивные поля без триггера остаются скрытыми', () => {
        expect(codes(visibleSupplyItems(formWith('yes', 'yes'), scope))).not.toContain('in_ork');
    });

    it('открытая группа подчиняется тем же фильтрам по типу клиента', () => {
        const form = formWith('yes', 'no').map(entry =>
            entry.code === 'contract_number' ? { ...entry, includes: ['fiz'] as SupplyFormItem['includes'] } : entry,
        );
        expect(codes(visibleSupplyItems(form, scope))).not.toContain('contract_number');
    });
});

describe('форма поставки: блоки экрана', () => {
    it('закрытая группа — вопрос без зависимых, одиночные поля остаются полями', () => {
        const blocks = groupSupplyItems(visibleSupplyItems(formWith('no', 'no'), scope));
        expect(blocks.map(block => (block.kind === 'group' ? `group:${block.trigger.code}` : block.item.code))).toEqual([
            'sale_date',
            'group:is_contract_done',
            'group:is_invoice_done',
            'situation_comments',
        ]);
        const contract = blocks.find(block => block.kind === 'group' && block.trigger.code === 'is_contract_done');
        expect(contract).toMatchObject({ dependents: [] });
    });

    it('«Да»: зависимые поля уходят под свой вопрос в порядке бэка и не повторяются в основном списке', () => {
        const blocks = groupSupplyItems(visibleSupplyItems(formWith('yes', 'yes'), scope));
        const contract = blocks.find(block => block.kind === 'group' && block.trigger.code === 'is_contract_done');
        expect(contract?.kind === 'group' && codes(contract.dependents)).toEqual([
            'contract_number',
            'current_contract',
            'contract_result',
        ]);
        const invoice = blocks.find(block => block.kind === 'group' && block.trigger.code === 'is_invoice_done');
        expect(invoice?.kind === 'group' && codes(invoice.dependents)).toEqual([
            'invoice_number',
            'current_invoice',
            'invoice_result',
        ]);
        expect(blocks).toHaveLength(4);
    });

    it('зависимое поле без видимого вопроса остаётся обычным полем', () => {
        const orphan = item('contract_number', { component: 'contract', order: 1 });
        expect(groupSupplyItems([orphan])).toEqual([{ kind: 'field', item: orphan }]);
    });

    it('обязательность зависимых полей берётся с бэка: необязательные не попадают в «не заполнено»', () => {
        const visible = visibleSupplyItems(formWith('yes', 'no'), scope);
        expect(missingSupplyFields(visible, {})).toEqual(['situation_comments']);
        const required = visible.map(entry => (entry.code === 'contract_number' ? { ...entry, isRequired: true } : entry));
        expect(missingSupplyFields(required, {})).toEqual(['contract_number договора', 'situation_comments']);
    });
});

describe('форма поставки: номер договора и счёта по умолчанию', () => {
    const none: SupplyNumberSources = { dealContractNumber: '', enteredContractNumber: '', dealInvoiceNumber: '' };

    it('номер договора из сделки подставляется при «Да»', () => {
        const patch = supplyNumberDefaultPatch(formWith('yes', 'no'), 'is_contract_done', {
            ...none,
            dealContractNumber: ' 245/Д ',
        });
        expect(patch).toEqual({ code: 'contract_number', value: '245/Д' });
    });

    it('в сделке номера нет: берётся номер, введённый на экране «Договор»', () => {
        expect(
            supplyNumberDefaultPatch(formWith('yes', 'no'), 'is_contract_done', { ...none, enteredContractNumber: '17' }),
        ).toEqual({ code: 'contract_number', value: '17' });
    });

    it('сделка важнее номера, набранного на экране «Договор»', () => {
        expect(
            defaultSupplyNumber('contract_number', { ...none, dealContractNumber: '5', enteredContractNumber: '17' }),
        ).toBe('5');
    });

    it('номер счёта берётся из поля сделки invoice_number', () => {
        expect(
            supplyNumberDefaultPatch(formWith('no', 'yes'), 'is_invoice_done', { ...none, dealInvoiceNumber: 'С-88' }),
        ).toEqual({ code: 'invoice_number', value: 'С-88' });
    });

    it('номер договора не подставляется в счёт и наоборот', () => {
        expect(defaultSupplyNumber('invoice_number', { ...none, dealContractNumber: '5', enteredContractNumber: '17' })).toBe('');
        expect(defaultSupplyNumber('contract_number', { ...none, dealInvoiceNumber: 'С-88' })).toBe('');
    });

    it('ответ «Нет»: подставлять нечего', () => {
        expect(
            supplyNumberDefaultPatch(formWith('no', 'no'), 'is_contract_done', { ...none, dealContractNumber: '5' }),
        ).toBeNull();
    });

    it('введённый менеджером номер не затирается', () => {
        const form = formWith('yes', 'no').map(entry =>
            entry.code === 'contract_number' ? { ...entry, value: 'от 01.12 № 9' } : entry,
        );
        expect(supplyNumberDefaultPatch(form, 'is_contract_done', { ...none, dealContractNumber: '5' })).toBeNull();
    });

    it('номера нигде нет: поле остаётся пустым', () => {
        expect(supplyNumberDefaultPatch(formWith('yes', 'no'), 'is_contract_done', none)).toBeNull();
    });

    it('другие поля формы подстановку не запускают', () => {
        expect(
            supplyNumberDefaultPatch(formWith('yes', 'yes'), 'situation_comments', { ...none, dealContractNumber: '5' }),
        ).toBeNull();
    });

    it('подсказка с примером есть только у полей «Дата и номер»', () => {
        expect(supplyFieldPlaceholder('contract_number')).toBe(SUPPLY_NUMBER_PLACEHOLDER);
        expect(supplyFieldPlaceholder('invoice_number')).toBe(SUPPLY_NUMBER_PLACEHOLDER);
        expect(supplyFieldPlaceholder('situation_comments')).toBeUndefined();
    });
});
