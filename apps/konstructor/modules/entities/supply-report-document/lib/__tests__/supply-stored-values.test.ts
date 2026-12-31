import { describe, expect, it } from 'vitest';
import type { SupplyFormItem } from '../../model/dto';
import {
    GARANT_SUPPLY_DEAL_FIELDS,
    NO,
    SUPPLY_SCOPE,
    YES,
    option,
    supplyFormItems,
} from '../__fixtures__/supply-deal-fields';
import { supplyDealWrite } from '../supply-deal-value.util';
import { buildSupplyDraft, normalizeSupplyDraft } from '../supply-draft.util';
import { splitSupplyStores, supplyFieldStore } from '../supply-field-store.util';
import { selectItemToValue, visibleSupplyItems } from '../supply-form.util';
import { withSupplyNumberDefaults } from '../supply-number-defaults.util';
import { withReplacedSupplyDraft, withStoredSupplyValues } from '../supply-stored-values.util';

const valueOf = (items: readonly SupplyFormItem[], code: string) => items.find(item => item.code === code)?.value;
const itemOf = (items: readonly SupplyFormItem[], code: string) => items.find(item => item.code === code)!;
const withValues = (values: Record<string, SupplyFormItem['value']>) =>
    supplyFormItems().map(item => (item.code in values ? { ...item, value: values[item.code]! } : item));

/** Сделка 38342 april-garant после того, как менеджер заполнил блок «Поставка». */
const FILLED_DEAL = {
    ID: 38342,
    UF_CRM_SALE_DATE: '2026-12-22T03:00:00+03:00',
    UF_CRM_CLIENT_CALL_DATE: '2026-12-25T03:00:00+03:00',
    UF_CRM_IS_CONTRACT_DONE: '10694',
    UF_CRM_CONTRACT_NUMBER: '№ 245 от 01.12.2026',
    UF_CRM_CONTRACT_RESULT: 10700,
    UF_CRM_IS_INVOICE_DONE: '10706',
    UF_CRM_INVOICE_NUMBER: '1012-5922',
    UF_CRM_INVOICE_RESULT: '10712',
    UF_CRM_SITUATION_COMMENTS: 'Клиент ждёт звонка после 15:00',
};

describe('где хранится поле блока «Поставка»', () => {
    it('поле с полем сделки — в сделке, номер счёта и поля без поля сделки — в черновике', () => {
        const items = supplyFormItems();
        const store = (code: string) => supplyFieldStore(GARANT_SUPPLY_DEAL_FIELDS, itemOf(items, code));
        expect(store('sale_date')).toBe('deal');
        expect(store('is_contract_done')).toBe('deal');
        expect(store('contract_number')).toBe('deal');
        expect(store('situation_comments')).toBe('deal');
        // номер счёта пишет экран КП и берёт нумерация счетов: «№ 245 от …» в него не пишем
        expect(store('invoice_number')).toBe('draft');
        // договор и счёт лежат в файловых полях сделки; поля на портале нет — файл только в открытой форме
        expect(store('current_contract')).toBe('deal');
        expect(supplyFieldStore([], itemOf(items, 'current_contract'))).toBe('none');
        expect(supplyFieldStore([], itemOf(items, 'sale_date'))).toBe('draft');
    });

    it('тип поля сделки не подходит — черновик', () => {
        const textInDate = GARANT_SUPPLY_DEAL_FIELDS.map(field =>
            field.code === 'sale_date' ? { ...field, type: 'enumeration' } : field,
        );
        expect(supplyFieldStore(textInDate, itemOf(supplyFormItems(), 'sale_date'))).toBe('draft');
    });

    it('выбран вариант, которого на портале нет, — значение в черновике, без молчаливой потери', () => {
        const maybe = { ...itemOf(supplyFormItems(), 'is_contract_done'), value: selectItemToValue(option('maybe', 'Может быть')) };
        expect(supplyFieldStore(GARANT_SUPPLY_DEAL_FIELDS, maybe)).toBe('draft');
        expect(buildSupplyDraft([maybe], GARANT_SUPPLY_DEAL_FIELDS, ['is_contract_done'])).toEqual({
            is_contract_done: { code: 'maybe' },
        });
    });

    it('видимые поля делятся на сделку и черновик', () => {
        const visible = visibleSupplyItems(
            withValues({ is_invoice_done: selectItemToValue(YES) }),
            SUPPLY_SCOPE,
        );
        const stores = splitSupplyStores(visible, GARANT_SUPPLY_DEAL_FIELDS);
        expect(stores.draft.map(item => item.code)).toEqual(['invoice_number']);
        expect(stores.deal.map(item => item.code)).toEqual([
            'sale_date',
            'client_call_date',
            'is_contract_done',
            'is_invoice_done',
            'current_invoice',
            'invoice_result',
            'situation_comments',
        ]);
        expect(stores.none).toEqual([]);
    });
});

describe('открытие формы: сохранённое поверх умолчаний', () => {
    it('поля сделки читаются из сделки: даты, варианты по id, текст', () => {
        const items = withStoredSupplyValues(supplyFormItems(), {
            fields: GARANT_SUPPLY_DEAL_FIELDS,
            deal: FILLED_DEAL,
            draft: {},
        });
        expect(valueOf(items, 'sale_date')).toBe('2026-12-22');
        expect(valueOf(items, 'client_call_date')).toBe('2026-12-25');
        expect(valueOf(items, 'is_contract_done')).toMatchObject({ code: 'yes' });
        expect(valueOf(items, 'contract_number')).toBe('№ 245 от 01.12.2026');
        expect(valueOf(items, 'contract_result')).toMatchObject({ code: 'done' });
        expect(valueOf(items, 'is_invoice_done')).toMatchObject({ code: 'yes' });
        // на портале «На оплате» — in_work, в форме — in_progress
        expect(valueOf(items, 'invoice_result')).toMatchObject({ code: 'in_progress' });
        expect(valueOf(items, 'situation_comments')).toBe('Клиент ждёт звонка после 15:00');
        // номер счёта сделки в черновик не превращается: черновика нет — поле пусто
        expect(valueOf(items, 'invoice_number')).toBe('');
    });

    it('в сделке пусто — остаётся умолчание формы', () => {
        const items = withStoredSupplyValues(supplyFormItems(), {
            fields: GARANT_SUPPLY_DEAL_FIELDS,
            deal: { ID: 38342, UF_CRM_SALE_DATE: '', UF_CRM_IS_CONTRACT_DONE: false },
            draft: {},
        });
        expect(valueOf(items, 'sale_date')).toBe('');
        expect(valueOf(items, 'is_contract_done')).toMatchObject({ code: 'no' });
    });

    it('вариант сделки, которого нет в форме, стоит как есть; неизвестный порталу — пусто', () => {
        const items = withStoredSupplyValues(supplyFormItems(), {
            fields: GARANT_SUPPLY_DEAL_FIELDS,
            deal: { ID: 38342, UF_CRM_CONTRACT_RESULT: '10704', UF_CRM_INVOICE_RESULT: '99999' },
            draft: {},
        });
        // «Скан» есть на портале, в форме его нет: умолчание «На подписи у клиента» его не подменяет
        const contractResult = itemOf(items, 'contract_result');
        expect(contractResult.value).toMatchObject({ code: 'scan', name: 'Скан' });
        expect(contractResult.items?.map(entry => entry.code)).toEqual(['in_progress', 'done', 'edo', 'scan']);
        expect(supplyDealWrite(contractResult, GARANT_SUPPLY_DEAL_FIELDS, { UF_CRM_CONTRACT_RESULT: '10704' })).toBeNull();
        // id варианта порталу неизвестен: поле пустое, в отчёт не уходит «Оплачен» по умолчанию
        expect(valueOf(items, 'invoice_result')).toBeNull();
    });

    it('вариант без пары на портале, выбранный раньше, берётся из черновика', () => {
        const items = withStoredSupplyValues(
            supplyFormItems().map(item =>
                item.code === 'is_contract_done' ? { ...item, items: [...(item.items ?? []), option('maybe', 'Может быть', 2)] } : item,
            ),
            { fields: GARANT_SUPPLY_DEAL_FIELDS, deal: FILLED_DEAL, draft: { is_contract_done: { code: 'maybe' } } },
        );
        expect(valueOf(items, 'is_contract_done')).toMatchObject({ code: 'maybe' });
    });

    it('поля без поля сделки берутся из черновика; черновик полям сделки не мешает', () => {
        const items = withStoredSupplyValues(supplyFormItems(), {
            fields: [],
            deal: FILLED_DEAL,
            draft: {
                sale_date: '2026-12-20',
                is_invoice_done: { code: 'yes' },
                invoice_number: '№ 1012-5922 от 23.12.2026',
                situation_comments: 'Из черновика',
                contract_result: { code: 'нет такого' },
            },
        });
        expect(valueOf(items, 'sale_date')).toBe('2026-12-20');
        expect(valueOf(items, 'is_invoice_done')).toMatchObject({ code: 'yes' });
        expect(valueOf(items, 'invoice_number')).toBe('№ 1012-5922 от 23.12.2026');
        expect(valueOf(items, 'situation_comments')).toBe('Из черновика');
        expect(valueOf(items, 'contract_result')).toMatchObject({ code: 'in_progress' });
    });

    it('подстановка номера после сохранённого: пустое заполняет, сохранённое не трогает', () => {
        const sources = { dealContractNumber: '', enteredContractNumber: '17', dealInvoiceNumber: '1012-5922' };
        const stored = withStoredSupplyValues(supplyFormItems(), {
            fields: GARANT_SUPPLY_DEAL_FIELDS,
            deal: { ID: 38342, UF_CRM_IS_CONTRACT_DONE: '10694', UF_CRM_IS_INVOICE_DONE: '10706' },
            draft: { invoice_number: '№ 1012-5922 от 23.12.2026' },
        });
        const items = withSupplyNumberDefaults(stored, sources);
        expect(valueOf(items, 'contract_number')).toBe('17');
        expect(valueOf(items, 'invoice_number')).toBe('№ 1012-5922 от 23.12.2026');
    });

    it('«Нет» в сделке: номер не подставляется', () => {
        const items = withSupplyNumberDefaults(supplyFormItems(), {
            dealContractNumber: '245',
            enteredContractNumber: '',
            dealInvoiceNumber: '1012-5922',
        });
        expect(valueOf(items, 'contract_number')).toBe('');
        expect(valueOf(items, 'invoice_number')).toBe('');
    });

    it('черновик другого периода при открытой форме меняет только поля черновика', () => {
        const opened = withValues({ sale_date: '2026-12-22', invoice_number: '№ 1 из прошлого периода' });
        const source = { fields: GARANT_SUPPLY_DEAL_FIELDS, deal: { ID: 38342 } };
        const withNewDraft = withReplacedSupplyDraft(opened, supplyFormItems(), {
            ...source,
            draft: { sale_date: '2020-01-01', invoice_number: '№ 7' },
        });
        expect(valueOf(withNewDraft, 'sale_date')).toBe('2026-12-22');
        expect(valueOf(withNewDraft, 'invoice_number')).toBe('№ 7');
        // у нового периода черновика нет: чужой номер не остаётся, поле возвращается к форме бэка
        expect(valueOf(withReplacedSupplyDraft(opened, supplyFormItems(), { ...source, draft: {} }), 'invoice_number')).toBe('');
    });
});

describe('запись поля в сделку', () => {
    const item = (code: string, value: SupplyFormItem['value']) => ({ ...itemOf(supplyFormItems(), code), value });

    it('дата и текст — как на экране, вариант — id варианта на портале', () => {
        expect(supplyDealWrite(item('sale_date', '2026-12-23'), GARANT_SUPPLY_DEAL_FIELDS, { ID: 1 })).toEqual({
            value: '2026-12-23',
        });
        expect(
            supplyDealWrite(item('situation_comments', '  Звонить после 15:00\n'), GARANT_SUPPLY_DEAL_FIELDS, { ID: 1 }),
        ).toEqual({ value: 'Звонить после 15:00' });
        expect(supplyDealWrite(item('is_contract_done', selectItemToValue(YES)), GARANT_SUPPLY_DEAL_FIELDS, {})).toEqual({
            value: 10694,
        });
        expect(
            supplyDealWrite(
                item('invoice_result', selectItemToValue(option('in_progress', 'На оплате', 1))),
                GARANT_SUPPLY_DEAL_FIELDS,
                {},
            ),
        ).toEqual({ value: 10712 });
    });

    it('очищенное поле очищается и в сделке', () => {
        expect(
            supplyDealWrite(item('sale_date', ''), GARANT_SUPPLY_DEAL_FIELDS, { UF_CRM_SALE_DATE: '2026-12-22T03:00:00+03:00' }),
        ).toEqual({ value: '' });
    });

    it('в сделке уже то же значение — записи нет', () => {
        expect(supplyDealWrite(item('sale_date', '2026-12-22'), GARANT_SUPPLY_DEAL_FIELDS, FILLED_DEAL)).toBeNull();
        expect(supplyDealWrite(item('is_contract_done', selectItemToValue(YES)), GARANT_SUPPLY_DEAL_FIELDS, FILLED_DEAL)).toBeNull();
        expect(supplyDealWrite(item('situation_comments', 'Клиент ждёт звонка после 15:00'), GARANT_SUPPLY_DEAL_FIELDS, FILLED_DEAL)).toBeNull();
    });

    it('номер счёта, файл, поле без поля сделки и вариант без пары на портале не пишутся', () => {
        expect(supplyDealWrite(item('invoice_number', '№ 1'), GARANT_SUPPLY_DEAL_FIELDS, {})).toBeNull();
        expect(supplyDealWrite(item('current_contract', 'договор.pdf'), GARANT_SUPPLY_DEAL_FIELDS, {})).toBeNull();
        expect(supplyDealWrite(item('sale_date', '2026-12-23'), [], {})).toBeNull();
        expect(
            supplyDealWrite(item('is_contract_done', selectItemToValue(option('maybe', 'Может быть'))), GARANT_SUPPLY_DEAL_FIELDS, {}),
        ).toBeNull();
    });
});

describe('черновик блока', () => {
    const filled = () =>
        withValues({
            sale_date: '2026-12-23',
            is_invoice_done: selectItemToValue(YES),
            invoice_number: '№ 1012-5922 от 23.12.2026',
        });

    it('в черновик идут правленные менеджером поля без поля сделки; пустое не пишется, вариант — кодом', () => {
        const touched = ['sale_date', 'is_invoice_done', 'invoice_number', 'client_call_date'];
        expect(buildSupplyDraft(filled(), GARANT_SUPPLY_DEAL_FIELDS, touched)).toEqual({
            invoice_number: '№ 1012-5922 от 23.12.2026',
        });
        expect(buildSupplyDraft(filled(), [], touched)).toEqual({
            sale_date: '2026-12-23',
            is_invoice_done: { code: 'yes' },
            invoice_number: '№ 1012-5922 от 23.12.2026',
        });
    });

    it('нетронутые умолчания и подставленный номер — не выбор менеджера, в черновик не идут', () => {
        // «Нет» у договора, «Оплачен» у счёта и номер из сделки поставил экран
        expect(buildSupplyDraft(filled(), [], ['is_invoice_done'])).toEqual({ is_invoice_done: { code: 'yes' } });
        expect(buildSupplyDraft(filled(), GARANT_SUPPLY_DEAL_FIELDS, ['is_invoice_done'])).toEqual({});
    });

    it('поле скрытой группы значение не теряет', () => {
        const closed = filled().map(item =>
            item.code === 'is_invoice_done' ? { ...item, value: selectItemToValue(NO) } : item,
        );
        expect(visibleSupplyItems(closed, SUPPLY_SCOPE).map(item => item.code)).not.toContain('invoice_number');
        expect(buildSupplyDraft(closed, GARANT_SUPPLY_DEAL_FIELDS, ['invoice_number'])).toEqual({
            invoice_number: '№ 1012-5922 от 23.12.2026',
        });
    });

    it('черновик из слепка: берутся строки и варианты с кодом, остальное отбрасывается', () => {
        expect(
            normalizeSupplyDraft({
                sale_date: '2026-12-23',
                is_invoice_done: { code: 'yes', name: 'Да' },
                broken: { name: 'без кода' },
                number: 5,
                nothing: null,
            }),
        ).toEqual({ sale_date: '2026-12-23', is_invoice_done: { code: 'yes' } });
        expect(normalizeSupplyDraft(null)).toEqual({});
        expect(normalizeSupplyDraft(['sale_date'])).toEqual({});
    });
});
